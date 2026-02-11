import React from 'react';

interface TableProps {
    headers: string[];
    data: any[];
    renderRow: (item: any, index: number) => React.ReactNode;
    className?: string;
    isEmpty?: boolean;
    emptyMessage?: string;
}

export const Table: React.FC<TableProps> = ({
    headers,
    data,
    renderRow,
    className = '',
    isEmpty,
    emptyMessage = "No records found in this view."
}) => {
    // Derived empty state: Either explicit `isEmpty` prop OR data length check
    const shouldShowEmpty = isEmpty !== undefined ? isEmpty : data.length === 0;

    return (
        <div className={`w-full overflow-hidden border-2 border-border rounded-lg bg-surface ${className}`}>
            <table className="w-full border-collapse text-left">
                <thead>
                    <tr className="bg-surface-elevated border-b-2 border-border">
                        {headers.map((header, i) => (
                            <th
                                key={i}
                                className="px-4 py-3 text-label font-black uppercase tracking-widest text-muted whitespace-nowrap first:pl-6"
                            >
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y-2 divide-border bg-surface text-base tabular-nums">
                    {!shouldShowEmpty ? (
                        data.map((item, index) => renderRow(item, index))
                    ) : (
                        <tr>
                            <td colSpan={headers.length} className="px-6 py-12 text-center text-muted italic">
                                {emptyMessage}
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};
