import { db } from '../db/index';
import type { Sale, SaleItem, Product } from '../core/types';
import { InventoryService } from './inventoryService';
import { AuditService } from './auditService';
import { v4 as uuidv4 } from 'uuid';
import { HydrationService } from '../state/hydration';

/**
 * PHASE 6: BILLING ENGINE
 * Handles Cart, Calculations, and Atomic Sale Commit.
 */

export interface CartItem {
    product: Product;
    quantity: number;
    discountPercent: number; // 0-100
}

export interface BillSummary {
    totalItems: number;
    totalQuantity: number;
    totalAmount: number;
    totalDiscount: number;
    totalTax: number;
    finalAmount: number;
}

export const BillingService = {

    // --- CALCULATIONS (DETERMINISTIC) ---

    calculateItemTotal(item: CartItem, mrp: number): { base: number, discount: number, tax: number, final: number } {
        // 1. Calculate Unit Price (Base)
        // Formula: MRP is inclusive of tax? Or exclusive? 
        // Medical shops usually print MRP (Inclusive). 
        // Let's assume MRP is INCLUSIVE of GST for simplicity in Phase 6, or calculate backwards.
        // If GST is 12%, Base = MRP / (1 + 0.12)

        const gstRate = item.product.gst_rate || 0;
        const qty = item.quantity;
        const discountRate = item.discountPercent || 0;

        // Total MRP for this line
        const lineMrp = mrp * qty;

        // Discount on MRP
        const discountAmount = Math.round((lineMrp * discountRate / 100) * 100) / 100;

        // Discounted Total (Inclusive of Tax)
        const discountedTotal = lineMrp - discountAmount;

        // Extract Tax
        // Price = Base * (1 + Rate)
        // Base = Price / (1 + Rate)
        const baseAmount = Math.round((discountedTotal / (1 + gstRate / 100)) * 100) / 100;
        const taxAmount = Math.round((discountedTotal - baseAmount) * 100) / 100;

        return {
            base: baseAmount,
            discount: discountAmount,
            tax: taxAmount,
            final: discountedTotal
        };
    },

    calculateBill(_cartItems: CartItem[]): BillSummary {
        let summary: BillSummary = {
            totalItems: 0,
            totalQuantity: 0,
            totalAmount: 0, // Sum of MRP
            totalDiscount: 0,
            totalTax: 0,
            finalAmount: 0 // Payable
        };

        return summary;
    },

    // --- ATOMIC TRANSACTION ---

    /**
     * THE COMMIT.
     * 1. Allocate Stock (FEFO) -> Fails if insufficient.
     * 2. Calculate Exact Amounts based on allocated batches.
     * 3. Create Sale & SaleItems.
     * 4. Deduct Inventory.
     * 5. Audit.
     */
    async finalizeSale(
        cartItems: CartItem[],
        customerId: string | undefined,
        userId: string,
        paymentMode: 'CASH' | 'UPI' | 'CARD' | 'DUE'
    ): Promise<Sale> {

        if (cartItems.length === 0) throw new Error('Cart is empty');

        // Use Array format for tables to avoid argument limit issues
        const tables = [db.sales, db.sale_items, db.inventory, db.batches, db.audit_logs, db.app_settings];

        const committedSale = await db.transaction('rw', tables, async () => {

            const now = new Date().toISOString();
            const saleId = uuidv4();
            const saleItemsToCreate: SaleItem[] = [];
            const inventoryAdjustments: { batchId: string, delta: number }[] = [];

            let grandTotalDiscount = 0;
            let grandTotalTax = 0;
            let grandTotalFinal = 0;

            // 1. Process Each Cart Item
            for (const item of cartItems) {

                // A. Allocate Stock (FEFO)
                // This ensures we sell E.g. 5 units from Batch A and 5 from Batch B
                // Each sub-unit has its own MRP/Expiry.
                let allocation;
                try {
                    allocation = await InventoryService.allocateStock(item.product.id, item.quantity);
                } catch (err: any) {
                    if (err.name === 'InsufficientStockError') {
                        // Enrich with Product Name from Cart context
                        // We recreate the error or attach the name?
                        // Let's attach name to the error object if possible, or throw a wrapper.
                        // Ideally we keep the same error type but add 'productName' property.
                        err.productName = item.product.name;
                        throw err;
                    }
                    throw err;
                }

                // B. Process Allocation & Calculate Costs
                for (const alloc of allocation) {
                    const batch = await db.batches.get(alloc.batchId);
                    if (!batch) throw new Error(`Batch ${alloc.batchId} missing during commit`);

                    // Calculate Line Item (Allocated Qty)
                    const math = this.calculateItemTotal({
                        product: item.product,
                        quantity: alloc.qty,
                        discountPercent: item.discountPercent
                    }, batch.mrp);

                    // C. Prepare Sale Item
                    saleItemsToCreate.push({
                        id: uuidv4(),
                        sale_id: saleId,
                        product_id: item.product.id,
                        batch_id: batch.id,
                        quantity: alloc.qty,
                        unit_price: math.final / alloc.qty, // Effective Unit Price
                        mrp: batch.mrp,
                        gst_rate: item.product.gst_rate,
                        discount_amount: math.discount,
                        tax_amount: math.tax,
                        total_amount: math.final,
                        created_at: now,
                        updated_at: now,
                        last_modified: Date.now()
                    });

                    // Accumulate Totals
                    grandTotalDiscount += math.discount;
                    grandTotalTax += math.tax;
                    grandTotalFinal += math.final;

                    // D. Prepare Inventory Deduction
                    inventoryAdjustments.push({ batchId: batch.id, delta: -alloc.qty });
                }
            }

            // 2. Create Sale Record
            const newSale: Sale = {
                id: saleId,
                invoice_number: await this.generateInvoiceNumber(),
                customer_id: customerId,
                user_id: userId,
                total_amount: grandTotalFinal + grandTotalDiscount, // Gross
                discount_amount: grandTotalDiscount,
                tax_amount: grandTotalTax,
                final_amount: grandTotalFinal, // Net Payable
                payment_mode: paymentMode,
                status: 'COMPLETED',
                created_at: now,
                updated_at: now,
                last_modified: Date.now()
            };

            // 3. EXECUTE WRITES (Atomic)

            // Save Sale
            await db.sales.add(newSale);
            await AuditService.log('sales', newSale.id, 'CREATE', null, newSale);

            // Save Items
            for (const msg of saleItemsToCreate) {
                await db.sale_items.add(msg);
            }

            // Deduct Inventory (Manual logic here because we are ALREADY in a transaction)
            // We cannot call InventoryService.adjustStock() because it starts a NEW transaction
            // and Dexie transactions cannot intersect if handled naively. 
            // We duplicate the atomic 'update' logic here for safety WITHIN the sale transaction.
            for (const adj of inventoryAdjustments) {
                const invItems = await db.inventory.where('batch_id').equals(adj.batchId).toArray();
                if (invItems.length === 0) throw new Error(`Inventory missing for batch ${adj.batchId}`);
                const targetInv = invItems[0];

                const newQty = targetInv.quantity + adj.delta;
                if (newQty < 0) throw new Error('Negative stock detected during commit'); // Double safety

                await db.inventory.update(targetInv.id, {
                    quantity: newQty,
                    updated_at: new Date().toISOString(),
                    last_modified: Date.now()
                });

                await AuditService.log('inventory', targetInv.id, 'UPDATE',
                    { qty: targetInv.quantity },
                    { qty: newQty, reason: `Sale ${newSale.invoice_number}` }
                );
            }

            return newSale;
        });

        // 4. Update Redux Mirror (Post-Commit)
        await HydrationService.hydrateSales();
        await HydrationService.hydrateInventory();

        return committedSale;
    },

    // --- HELPERS ---

    async generateInvoiceNumber(): Promise<string> {
        // Phase 6: Simple Offline Counter
        // user_id prefix + timestamp? Or just counter?
        // Let's use Year + Counter for simplicity and collision resistance (locally).
        // Better: UUID or DeviceID + Counter. 
        // Requirement: "Sequential per device or shop".

        // We count existing sales today?
        const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const count = await db.sales.count(); // Global count for now
        return `INV-${today}-${(count + 1).toString().padStart(4, '0')}`;
    }
};
