/**
 * TableRow — memoised per-row renderer for <Table> (plain and virtualised bodies).
 *
 * Receives only stable, pre-derived primitive/plain props (`isSelected` as a
 * boolean rather than the whole `selectedIds` Set, `customCls`/`title` as
 * already-computed strings rather than the `rowClassName`/`rowTitle`
 * functions themselves) so that when `Table`'s caller produces a genuinely
 * new `data` array reference (e.g. one row appended or excluded) but an
 * individual row's own object/derived values are unchanged, `React.memo`'s
 * default shallow prop comparison bails out and that row's `col.render()`
 * calls are skipped — turning a single-row mutation back into O(1) work
 * instead of O(rows).
 *
 * The optional `rowRef` / `dataIndex` / `rowKey` / `ariaRowIndex` props are only
 * supplied by the virtualised body; when undefined React omits the attributes, so the
 * non-virtual DOM is unchanged.
 */

import { Fragment, memo, type ReactNode } from "react";
import { TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";
import type { TableColumn, TableRowId } from "@/components/ui/Table";

/** Row cell lookup: rows are plain objects keyed by column `key`; `id` is the identity. */
export const cellOf = (row: object, key: string): unknown => (row as Record<string, unknown>)[key];
export const idOf = (row: object): TableRowId => (row as { id: TableRowId }).id;

export interface TableRowProps {
    row: object;
    ri: number;
    columns: TableColumn<object>[];
    selectable: boolean;
    isSelected: boolean;
    onSelect?(id: TableRowId, checked: boolean): void;
    cellPad: string;
    customCls: string;
    title?: string;
    striped: boolean;
    expanded: ReactNode;
    /** Ref callback for the main <tr> (virtualiser measurement). */
    rowRef?: (el: HTMLTableRowElement | null) => void;
    /** `data-index` — virtual row index. */
    dataIndex?: number;
    /** `data-row-key` — stable key used by the enter animation. */
    rowKey?: string;
    /** `aria-rowindex` — 1-based position including the header row. */
    ariaRowIndex?: number;
}

export const TableRow = memo(function TableRow({ row, ri, columns, selectable, isSelected, onSelect, cellPad, customCls, title, striped, expanded, rowRef, dataIndex, rowKey, ariaRowIndex }: TableRowProps) {
    return (
        <Fragment>
            <tr
                ref={rowRef}
                data-index={dataIndex}
                data-row-key={rowKey}
                aria-rowindex={ariaRowIndex}
                title={title}
                className={
                    customCls
                        ? `${TRANSITION_COLORS} ${customCls}`
                        : `${TRANSITION_COLORS}
                       ${striped && ri % 2 === 1 ? "bg-grey-50/50 dark:bg-white/3" : "bg-(--bg-surface) dark:bg-(--bg-surface-2)"}
                       ${isSelected ? "bg-orange-50 dark:bg-orange-400/5" : ""}
                       hover:bg-orange-50/60 dark:hover:bg-orange-400/5`
                }
            >
                {selectable && (
                    <td className={cellPad}>
                        <input type="checkbox" checked={isSelected} onChange={(e) => onSelect?.(idOf(row), e.target.checked)} className="w-4 h-4 cursor-pointer accent-orange-400" />
                    </td>
                )}
                {columns.map((col) => (
                    <td key={col.key} className={`${cellPad} text-black/75 dark:text-white/75`}>
                        {col.render ? col.render(row) : ((cellOf(row, col.key) as ReactNode) ?? "—")}
                    </td>
                ))}
            </tr>
            {expanded}
        </Fragment>
    );
});
