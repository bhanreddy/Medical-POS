import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

import { Table } from '../ui/Table';
import { useOperatorFlow } from '../../hooks/useOperatorFlow';
import { useProductSearch, type SearchResult } from '../../hooks/useProductSearch';
import { BillingSearchDropdown } from './BillingSearchDropdown';
import { db } from '../../db/index';
import { BillingService } from '../../services/billingService';
import { PrinterService } from '../../services/printerService';
import { useSelector } from 'react-redux';
import type { RootState } from '../../state/store';

/**
 * PHASE 12: INTELLIGENT BILLING FLOW
 * Prioritizes: Flow States, Mistake Prevention, Visual Priority
 */
export const BillingScreen: React.FC = () => {
    const [barcode, setBarcode] = useState('');
    const [cart, setCart] = useState<any[]>([]);
    const barcodeRef = useRef<HTMLInputElement>(null);
    const { state, setFlowState } = useOperatorFlow();

    const { user } = useSelector((state: RootState) => state.auth);

    // PHASE 14: ERROR UX
    const [stockError, setStockError] = useState<{ productName: string, available: number, requested: number, missing: number } | null>(null);

    // PHASE 13: SEARCH FALLBACK ENGINE
    const { results, isSearching } = useProductSearch(barcode);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const handlePayment = async () => {
        if (!isPaymentArmed) {
            setFlowState('PAYMENT_READY');
            return;
        }

        if (!user) {
            alert("No cashier logged in!");
            return;
        }

        try {
            // Map UI Cart to Service Cart
            const serviceCart = cart.map(item => ({
                product: { id: item.productId, gst_rate: 0, name: item.name } as any, // Partial mock mapping
                quantity: item.qty,
                discountPercent: 0
            }));

            // Finalize Sale
            const sale = await BillingService.finalizeSale(serviceCart, undefined, user.id, 'CASH');

            // Print Bill
            const items = await db.sale_items.where('sale_id').equals(sale.id).toArray();
            await PrinterService.printBill(sale, items);

            // Reset
            setCart([]);
            setFlowState('IDLE');
        } catch (err: any) {
            console.error("Payment Failed", err);

            if (err.name === 'InsufficientStockError') {
                setStockError({
                    productName: err.productName || 'Unknown Product',
                    available: err.available,
                    requested: err.requested,
                    missing: err.missing
                });
            } else {
                alert("Payment Failed: " + (err instanceof Error ? err.message : String(err)));
            }
        }
    };

    // Reset selection when results change
    useEffect(() => {
        setSelectedIndex(0);
    }, [results]);

    // AUTO-FOCUS ENGINE: Intelligent re-grab
    // Removed Aggressive Interval to prevent Search Flashing / Focus Stealing
    useEffect(() => {
        if (state !== 'PAYMENT_READY' && !barcode) {
            barcodeRef.current?.focus();
        }
    }, [state]);

    // KEYBOARD NAVIGATION FOR SEARCH
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (results.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(idx => Math.min(idx + 1, results.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(idx => Math.max(idx - 1, 0));
            } else if (e.key === 'Enter') {
                e.preventDefault(); // Stop form submit behavior
                const selected = results[selectedIndex];
                if (selected) confirmSelection(selected);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                setBarcode(''); // Clear search to return to Scan Ready
            }
        }
    };

    const confirmSelection = async (result: SearchResult) => {
        if (result.totalStock <= 0) return; // Prevention

        try {
            // FEFO LOGIC: Fetch the best batch details
            let batchToAdd = null;
            if (result.bestBatchId) {
                batchToAdd = await db.batches.get(result.bestBatchId);
            }

            if (!batchToAdd) {
                console.error("Batch not found for ID:", result.bestBatchId);
                return;
            }

            // USE SALES RATE (Selling Price) NOT MRP
            const unitPrice = batchToAdd.sales_rate || batchToAdd.mrp;

            const newItem = {
                id: Math.random().toString(), // Cart Item ID
                productId: result.product.id,
                batchId: batchToAdd.id,
                name: result.product.name,
                qty: 1,
                price: unitPrice,
                expiry: batchToAdd.expiry_date,
                total: unitPrice * 1
            };

            setCart(prev => [newItem, ...prev]);
            setBarcode(''); // Reset input
            if (state === 'IDLE') setFlowState('ACTIVE_BILLING');

        } catch (err) {
            console.error("Failed to add item from search", err);
        }
    };

    const handleBarcodeSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!barcode) return;

        // MOCK LOGIC: Simulate scanning
        // For real implementation, this should query DB by barcode
        const newItem = {
            id: Math.random().toString(),
            name: `MED-${barcode.toUpperCase()}`,
            qty: 1,
            price: 150.00,
            expiry: '2026-12-01',
            total: 150.00
        };

        setCart(prev => [newItem, ...prev]);
        setBarcode('');

        if (state === 'IDLE') setFlowState('ACTIVE_BILLING');
    };

    // UPDATE QUANTITY HANDLER
    const updateQuantity = (itemId: string, newQtyStr: string) => {
        const newQty = parseInt(newQtyStr) || 0;
        if (newQty < 1) return; // Prevent 0 or negative via text

        setCart(prev => prev.map(item => {
            if (item.id === itemId) {
                return {
                    ...item,
                    qty: newQty,
                    total: item.price * newQty
                };
            }
            return item;
        }));
    };

    const total = useMemo(() => cart.reduce((sum, item) => sum + item.total, 0), [cart]);

    // Derived states for high-visibility triggers
    const canPay = cart.length > 0;
    const isPaymentArmed = state === 'PAYMENT_READY';

    return (
        <div className="h-full flex flex-col gap-6 animate-slideIn select-none">
            {/* FOCUS HEADER: SCANNER LOCK */}
            <div className={`p-4 rounded-xl border-2 transition-all duration-300 flex items-center gap-8 shadow-2xl
                ${state === 'IDLE' ? 'bg-surface-elevated border-border' : 'bg-surface border-primary/20'}
            `}>
                <form onSubmit={handleBarcodeSubmit} className="flex-1 relative">
                    <Input
                        ref={barcodeRef}
                        label={state === 'IDLE' ? "SCAN / SEARCH TO BEGIN" : "CONTINUE SCANNING / SEARCHING"}
                        placeholder="Scan Barcode or Type Product Name..."
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="text-2xl py-6 font-black tracking-tight"
                        autoFocus
                        autoComplete="off"
                    />
                    {/* INLINE SEARCH DROPDOWN */}
                    <BillingSearchDropdown
                        results={results}
                        selectedIndex={selectedIndex}
                        onSelect={confirmSelection}
                        isSearching={isSearching}
                    />
                </form>

                <div className="text-right px-6 border-l-2 border-border">
                    <p className="text-label font-black uppercase tracking-widest text-muted mb-1">Sub-Total</p>
                    <p className={`text-6xl font-black tabular-nums tracking-tighter transition-colors
                        ${canPay ? 'text-foreground-strong' : 'text-muted'}
                    `}>
                        <span className="text-primary text-4xl mr-2">₹</span>
                        {total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                </div>
            </div>

            {/* CART VIEW: THE WORKSPACE */}
            <div className="flex-1 min-h-0 bg-surface border-2 border-border rounded-xl overflow-hidden flex flex-col shadow-inner">
                {cart.length > 0 ? (
                    <Table
                        headers={['ITEM_NAME', 'QTY', 'UNIT_PRICE', 'TOTAL_INR']}
                        data={cart}
                        renderRow={(item) => (
                            <tr key={item.id} className="border-b-2 border-border hover:bg-surface-elevated group cursor-default">
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-item-name font-black text-foreground-strong uppercase">{item.name}</span>
                                        <div className="text-[10px] font-bold text-muted uppercase tracking-widest flex gap-2">
                                            <span>Exp: {item.expiry}</span>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-center w-32">
                                    {/* EDITABLE QUANTITY INPUT */}
                                    <input
                                        type="number"
                                        min="1"
                                        value={item.qty}
                                        onChange={(e) => updateQuantity(item.id, e.target.value)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-16 h-10 text-center font-black text-lg bg-surface border-2 border-border rounded-md focus:border-primary outline-none tabular-nums"
                                    />
                                </td>
                                <td className="px-6 py-4 text-right text-muted tabular-nums">
                                    <div className="flex flex-col items-end">
                                        <span>₹{item.price.toFixed(2)}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right font-black text-foreground-strong tabular-nums">₹{item.total.toFixed(2)}</td>
                            </tr>
                        )}
                    />
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted gap-4 opacity-40">
                        <span className="text-8xl">📦</span>
                        <div className="text-center">
                            <p className="text-heading font-black uppercase tracking-tighter text-foreground-strong">Terminal Ready</p>
                            <p className="text-label font-bold text-muted uppercase tracking-widest mt-1">Ready for scan input or F2 sequence</p>
                        </div>
                    </div>
                )}
            </div>

            {/* ACTION BASE: THE ARMING SEQUENCE */}
            <div className="bg-surface-elevated border-2 border-border p-4 rounded-xl flex items-center justify-between shadow-xl">
                <div className="flex gap-2">
                    <ShortcutHint kbd="F2" label="SCAN" active={state !== 'PAYMENT_READY'} />
                    <ShortcutHint kbd="F6" label="DISC" />
                    <ShortcutHint kbd="F9" label="HOLD" />
                    <ShortcutHint kbd="DEL" label="VOID" />
                </div>

                <div className="flex gap-6 items-center">
                    <button
                        onClick={() => setCart([])}
                        className="text-muted hover:text-danger text-label font-black uppercase tracking-widest transition-colors"
                    >
                        [ESC] Cancel Bill
                    </button>

                    <Button
                        variant={isPaymentArmed ? "success" : "secondary"}
                        size="lg"
                        className={`h-16 px-12 transition-all duration-300 font-black
                            ${isPaymentArmed ? 'scale-105 shadow-xl' : 'opacity-80'}
                            ${!canPay ? 'pointer-events-none grayscale' : ''}
                        `}
                        onClick={handlePayment}
                    >
                        {isPaymentArmed ? "PRINT & CLOSE (ENTER)" : "SETTLE & GO (CTRL+ENTER)"}
                    </Button>
                </div>
            </div>
            {/* STOCK ERROR MODAL */}
            {stockError && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-surface w-full max-w-md p-6 rounded-2xl shadow-2xl border-2 border-danger animate-scaleIn">
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className="bg-danger/10 p-4 rounded-full">
                                <span className="text-4xl">⚠️</span>
                            </div>

                            <div>
                                <h3 className="text-xl font-black text-danger uppercase tracking-tight">Insufficient Stock</h3>
                                <p className="text-muted font-bold mt-1">We cannot fulfill the request for:</p>
                                <p className="text-lg font-black text-foreground-strong mt-1 uppercase border-b-2 border-danger/20 inline-block pb-1">
                                    {stockError.productName}
                                </p>
                            </div>

                            <div className="bg-surface-elevated w-full rounded-xl p-4 grid grid-cols-2 gap-4 border border-border">
                                <div className="text-center">
                                    <p className="text-xs font-bold text-muted uppercase tracking-widest">Available</p>
                                    <p className="text-2xl font-black text-success">{stockError.available}</p>
                                </div>
                                <div className="text-center border-l-2 border-border">
                                    <p className="text-xs font-bold text-muted uppercase tracking-widest">Required</p>
                                    <p className="text-2xl font-black text-foreground">{stockError.requested}</p>
                                </div>
                                <div className="col-span-2 border-t-2 border-border pt-3 mt-1">
                                    <p className="text-xs font-bold text-danger uppercase tracking-widest">Shortage</p>
                                    <p className="text-3xl font-black text-danger">-{stockError.missing}</p>
                                </div>
                            </div>

                            <Button
                                variant="danger"
                                className="w-full font-black uppercase tracking-widest mt-2"
                                onClick={() => setStockError(null)}
                            >
                                Acknowledge & Fix
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const ShortcutHint = ({ kbd, label, active = false }: any) => (
    <div className={`px-4 py-2 border-2 rounded-lg flex items-center gap-3 transition-colors
        ${active ? 'bg-primary/20 border-primary shadow-lg' : 'bg-surface border-border'}
    `}>
        <span className={`text-label font-black uppercase ${active ? 'text-primary' : 'text-muted'}`}>{kbd}</span>
        <div className="h-4 w-px bg-border" />
        <span className={`text-[10px] font-black uppercase tracking-widest ${active ? 'text-foreground-strong' : 'text-muted'}`}>{label}</span>
    </div>
);
