/**
 * Table — Data table with sort, pagination, selection, and empty state.
 *
 * Props:
 *   columns        — [{ key, label, sortable?, render?: (row) => ReactNode, width? }]
 *   data           — array of row objects (each needs a unique `id`)
 *   loading        — boolean
 *   loadingRows    — number of skeleton body rows to render while `loading`
 *                    (default 5). Pass the table's page size so the skeleton
 *                    occupies the SAME height as the first loaded page and the
 *                    layout doesn't jump when data arrives.
 *   selectable     — boolean
 *   selectedIds    — Set<id>
 *   onSelect       — (id, checked) => void
 *   onSelectAll    — (checked) => void
 *   sortKey        — string
 *   sortDir        — 'asc'|'desc'
 *   onSort         — (key) => void
 *   emptyText      — string
 *   stickyHeader   — boolean
 *   striped        — boolean
 *   compact        — boolean
 *   rowClassName   — (row) => string  — overrides default bg/hover classes for that row
 *   rowTitle       — (row) => string | undefined  — title attr on each <tr>
 *   expandRow      — (row) => ReactNode  — optional sub-row rendered after each data row
 *   wrapperClassName — string  — extra classes appended to the outer wrapper div
 *   scrollResetKey — string|number — when it changes, a virtualised table scrolls back to the top (pass `${page}:${pageSize}`)
 *   virtualizeThreshold — number — rows above this count render windowed (default 200); Infinity disables
 *
 * VIRTUALISATION
 *   With more than `virtualizeThreshold` rows (and no `expandRow`, not `loading`) only the rows near the
 *   viewport are mounted (see ./table/TableVirtualBody). The scroller becomes height-bounded (unless the
 *   caller passes its own `max-h-*`), the header turns sticky, column widths are locked, and the
 *   table exposes aria-rowcount / aria-rowindex. At or below the threshold the DOM is unchanged.
 *   A `loading` table with `loadingRows` above the threshold shows TABLE_SKELETON_MAX_ROWS skeleton rows.
 */

import { ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
import { useRef, type ReactNode } from "react";
import Skeleton from "@/components/ui/Skeleton";
import { idOf, TableRow } from "@/components/ui/table/TableRow";
import { hasBoundedHeight, shouldVirtualize, TABLE_SKELETON_MAX_ROWS, TABLE_VIRTUAL_MAX_H, TABLE_VIRTUAL_SCROLL_PT, TABLE_VIRTUALIZE_THRESHOLD } from "@/components/ui/table/tableVirtual";
import { TableVirtualBody } from "@/components/ui/table/TableVirtualBody";
import { useLockedColumnWidths } from "@/components/ui/table/useLockedColumnWidths";

export { TABLE_VIRTUALIZE_THRESHOLD };

export type TableRowId = string | number;

export interface TableColumn<T = Record<string, unknown>> {
    key: string;
    label?: ReactNode;
    sortable?: boolean;
    /** Method syntax: bivariant, so a column typed for a specific row shape fits `Table`'s row generic. */
    render?(row: T): ReactNode;
    /** Tailwind width class applied to the header cell. */
    width?: string;
}

export interface TableProps<T extends object = Record<string, unknown>> {
    columns?: TableColumn<T>[];
    /** Row objects; each needs a unique `id`. */
    data?: T[];
    loading?: boolean;
    /** Skeleton body rows shown while loading. */
    loadingRows?: number;
    selectable?: boolean;
    selectedIds?: ReadonlySet<TableRowId>;
    onSelect?(id: TableRowId, checked: boolean): void;
    onSelectAll?: (checked: boolean) => void;
    sortKey?: string;
    sortDir?: "asc" | "desc";
    onSort?: (key: string) => void;
    emptyText?: ReactNode;
    stickyHeader?: boolean;
    striped?: boolean;
    compact?: boolean;
    /** Overrides default bg/hover classes for that row. */
    rowClassName?: (row: T) => string | undefined;
    /** title attribute on each <tr>. */
    rowTitle?: (row: T) => string | undefined;
    /** Optional sub-row rendered after each data row. */
    expandRow?: (row: T) => ReactNode;
    /** Extra classes appended to the outer wrapper div. */
    wrapperClassName?: string;
    /** Rows above this count render windowed (default 200); `Infinity` disables. */
    virtualizeThreshold?: number;
    /** When this value changes, a virtualised table scrolls back to the top (e.g. `${page}:${pageSize}`). No-op when not virtualised. */
    scrollResetKey?: string | number;
}

export function Table<T extends object = Record<string, unknown>>({
    columns = [],
    data = [],
    loading = false,
    loadingRows = 5,
    selectable = false,
    selectedIds = new Set<TableRowId>(),
    onSelect,
    onSelectAll,
    sortKey,
    sortDir = "asc",
    onSort,
    emptyText = "No records found.",
    stickyHeader = false,
    striped = false,
    compact = false,
    rowClassName,
    rowTitle,
    expandRow,
    wrapperClassName = "",
    virtualizeThreshold = TABLE_VIRTUALIZE_THRESHOLD,
    scrollResetKey,
}: TableProps<T>) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const tableRef = useRef<HTMLTableElement>(null);
    const allSelected = data.length > 0 && data.every((r) => selectedIds.has(idOf(r)));
    const someSelected = data.some((r) => selectedIds.has(idOf(r)));
    const cellPad = compact ? "px-4 py-2" : "px-5 py-3.5";

    const virtual = shouldVirtualize(data.length, virtualizeThreshold, { loading, hasExpandRow: Boolean(expandRow) });
    const bigSkeleton = loading && loadingRows > virtualizeThreshold;
    const bounded = (virtual || bigSkeleton) && !hasBoundedHeight(wrapperClassName);
    const scrollPad = virtual ? (compact ? TABLE_VIRTUAL_SCROLL_PT.compact : TABLE_VIRTUAL_SCROLL_PT.regular) : "";
    const wrapperExtra = [wrapperClassName, bounded ? TABLE_VIRTUAL_MAX_H : "", scrollPad].filter(Boolean).join(" ");
    const columnSignature = columns.map((c) => c.key).join("|") + (selectable ? "|__sel" : "");
    useLockedColumnWidths(tableRef, virtual, columnSignature);

    return (
        <div ref={wrapperRef} data-table-scroller={virtual ? "" : undefined} className={`w-full overflow-x-auto border rounded-surface border-grey-200 dark:border-grey-700 font-aumovio${wrapperExtra ? ` ${wrapperExtra}` : ""}`}>
            <table ref={tableRef} aria-rowcount={virtual ? data.length + 1 : undefined} className="w-full text-sm">
                <thead
                    className={`${stickyHeader || virtual ? "sticky top-0 z-10" : ""}
          bg-grey-50 dark:bg-(--bg-surface-3) border-b border-grey-200 dark:border-grey-700`}
                >
                    <tr aria-rowindex={virtual ? 1 : undefined}>
                        {selectable && (
                            <th className={cellPad}>
                                <input
                                    type="checkbox"
                                    checked={allSelected}
                                    ref={(el) => {
                                        if (el) el.indeterminate = someSelected && !allSelected;
                                    }}
                                    onChange={(e) => onSelectAll?.(e.target.checked)}
                                    className="w-4 h-4 rounded cursor-pointer accent-orange-400"
                                />
                            </th>
                        )}
                        {columns.map((col) => (
                            <th
                                key={col.key}
                                className={`${cellPad} text-left font-aumovio-bold text-grey-500 dark:text-grey-400
                  uppercase tracking-wider text-xs whitespace-nowrap
                  ${col.sortable ? "cursor-pointer hover:text-(--accent-foreground) select-none" : ""}
                  ${col.width ?? ""}`}
                                onClick={() => col.sortable && onSort?.(col.key)}
                            >
                                <span className="flex items-center gap-1">
                                    {col.label}
                                    {col.sortable && (
                                        <span className="flex flex-col -space-y-1">
                                            <ChevronUpIcon className={`w-2.5 h-2.5 ${sortKey === col.key && sortDir === "asc" ? "text-(--accent-foreground)" : "text-grey-300 dark:text-grey-600"}`} />
                                            <ChevronDownIcon className={`w-2.5 h-2.5 ${sortKey === col.key && sortDir === "desc" ? "text-(--accent-foreground)" : "text-grey-300 dark:text-grey-600"}`} />
                                        </span>
                                    )}
                                </span>
                            </th>
                        ))}
                    </tr>
                </thead>
                {virtual ? (
                    <TableVirtualBody
                        rows={data}
                        columns={columns as TableColumn<object>[]}
                        scrollElementRef={wrapperRef}
                        compact={compact}
                        selectable={selectable}
                        selectedIds={selectedIds}
                        onSelect={onSelect}
                        cellPad={cellPad}
                        striped={striped}
                        rowClassName={rowClassName as ((row: object) => string | undefined) | undefined}
                        rowTitle={rowTitle as ((row: object) => string | undefined) | undefined}
                        scrollResetKey={scrollResetKey}
                    />
                ) : (
                    <tbody className="divide-y divide-grey-100 dark:divide-grey-800">
                        {loading ? (
                            Array.from({ length: bigSkeleton ? TABLE_SKELETON_MAX_ROWS : Math.max(1, loadingRows) }, (_, i) => (
                                <tr key={i} className="bg-(--bg-surface) dark:bg-(--bg-surface-2)">
                                    {selectable && (
                                        <td className={cellPad}>
                                            <Skeleton variant="rect" width="1rem" height="1rem" />
                                        </td>
                                    )}
                                    {columns.map((col) => (
                                        <td key={col.key} className={cellPad}>
                                            <Skeleton variant="rect" height="0.875rem" />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length + (selectable ? 1 : 0)} className="py-16 text-center text-grey-400 dark:text-grey-500">
                                    {emptyText}
                                </td>
                            </tr>
                        ) : (
                            data.map((row, ri) => <TableRow key={idOf(row) ?? ri} row={row} ri={ri} columns={columns as TableColumn<object>[]} selectable={selectable} isSelected={selectedIds.has(idOf(row))} onSelect={onSelect} cellPad={cellPad} customCls={rowClassName?.(row) ?? ""} title={rowTitle?.(row)} striped={striped} expanded={expandRow?.(row) ?? null} />)
                        )}
                    </tbody>
                )}
            </table>
        </div>
    );
}

export default Table;
