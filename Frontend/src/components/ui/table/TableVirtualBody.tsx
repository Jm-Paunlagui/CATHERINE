/**
 * TableVirtualBody — windowed <tbody> for <Table> (rows above the virtualise threshold).
 *
 * Only the rows in (or near) the scroller viewport are mounted; blank <tr> spacers keep the total
 * scroll height and each mounted row's absolute position. The focused row is pinned so keyboard
 * users never lose it. Rows are measured (dynamic height) and animate in the first time they appear.
 * Receives everything via props — no feature imports.
 *
 * Time per scroll tick O(visible rows); space O(visible rows + measured-size cache).
 */

import { defaultRangeExtractor, observeElementRect, useVirtualizer, type Range, type VirtualizerOptions } from "@tanstack/react-virtual";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FocusEvent, type ReactElement, type RefObject } from "react";
import type { TableColumn, TableRowId } from "@/components/ui/Table";
import { idOf, TableRow } from "@/components/ui/table/TableRow";
import { resolveKeyIndex, spacerHeights, TABLE_ROW_ESTIMATE_PX, TABLE_VIRTUAL_INITIAL_VIEWPORT_PX, TABLE_VIRTUAL_OVERSCAN, withPinnedIndex } from "@/components/ui/table/tableVirtual";
import { useRowEnterAnimation } from "@/components/ui/table/useRowEnterAnimation";

export interface TableVirtualBodyProps {
    rows: readonly object[];
    columns: TableColumn<object>[];
    scrollElementRef: RefObject<HTMLDivElement | null>;
    compact: boolean;
    selectable: boolean;
    selectedIds: ReadonlySet<TableRowId>;
    onSelect?(id: TableRowId, checked: boolean): void;
    cellPad: string;
    striped: boolean;
    rowClassName?: (row: object) => string | undefined;
    rowTitle?: (row: object) => string | undefined;
    /** When this value changes the scroller returns to the top (smooth unless prefers-reduced-motion). */
    scrollResetKey?: string | number;
}

/** Focused row, tracked by key (its index shifts when the data reorders) plus the index it had when focused. */
interface FocusedRow {
    key: string;
    index: number;
}

/** True when the user asked for reduced motion (false where matchMedia is unavailable, e.g. jsdom). */
function prefersReducedMotion(): boolean {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Nearest `tr[data-index]` ancestor as a {@link FocusedRow}, or null (spacers / outside rows). */
function focusedRowOf(target: EventTarget): FocusedRow | null {
    const tr = (target as Element).closest?.<HTMLTableRowElement>("tr[data-index]");
    if (!tr) return null;
    const index = Number(tr.getAttribute("data-index"));
    const key = tr.dataset.rowKey;
    return Number.isInteger(index) && key !== undefined ? { key, index } : null;
}

/** Spacer row: reserves vertical space for unmounted rows. */
function Spacer({ height, span }: { height: number; span: number }): ReactElement {
    return (
        <tr aria-hidden="true" data-virtual-spacer="" style={{ height }}>
            <td colSpan={span} className="p-0 border-0" />
        </tr>
    );
}

export function TableVirtualBody({ rows, columns, scrollElementRef, compact, selectable, selectedIds, onSelect, cellPad, striped, rowClassName, rowTitle, scrollResetKey }: TableVirtualBodyProps): ReactElement {
    const [focused, setFocused] = useState<FocusedRow | null>(null);
    const estimate = compact ? TABLE_ROW_ESTIMATE_PX.compact : TABLE_ROW_ESTIMATE_PX.regular;
    const { markEnter, notifyRect } = useRowEnterAnimation();
    const bodyRef = useRef<HTMLTableSectionElement>(null);

    // Manual memoisation below is deliberate and ONLY justified because React Compiler skips this component
    // (it calls useVirtualizer). TanStack's measurement memo depends on `options.getItemKey` identity, so an
    // inline fn would rebuild all n row measurements on every scroll tick (O(n)); keep it stable per `rows`.
    const getItemKey = useCallback((i: number): string => String(idOf(rows[i] as object) ?? i), [rows]);

    // The focused row's CURRENT index (it moves when data reorders); O(1) unless it moved, then one O(n) scan.
    const pinnedIndex = useMemo(() => (focused ? resolveKeyIndex(rows.length, getItemKey, focused.key, focused.index) : null), [focused, rows, getItemKey]);

    // Same reason: stable identity keeps getVirtualIndexes memoised between scroll ticks with no focus change.
    const rangeExtractor = useCallback((range: Range): number[] => withPinnedIndex(defaultRangeExtractor(range), pinnedIndex, rows.length), [pinnedIndex, rows.length]);

    const observeRect = useCallback<VirtualizerOptions<HTMLDivElement, Element>["observeElementRect"]>(
        (instance, cb) =>
            observeElementRect(instance, (rect) => {
                if (rect.height > 0) notifyRect();
                // A scroller with no layout box (display:none ancestor, SSR/prerender, jsdom) reports height 0, which
                // would window to ZERO rows; assume the initial viewport until a real size arrives.
                cb(rect.height > 0 ? rect : { ...rect, height: TABLE_VIRTUAL_INITIAL_VIEWPORT_PX });
            }),
        [notifyRect],
    );

    // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual is not Compiler-safe; opted into manual memoisation below
    const virtualizer = useVirtualizer({
        count: rows.length,
        // The scroller's own ref attaches AFTER this child's layout effects on first mount, so fall back to
        // the DOM ancestor (tbody's ref is already set by then) — otherwise scroll is never observed.
        getScrollElement: () => scrollElementRef.current ?? bodyRef.current?.closest<HTMLDivElement>("[data-table-scroller]") ?? null,
        estimateSize: () => estimate,
        overscan: TABLE_VIRTUAL_OVERSCAN,
        observeElementRect: observeRect,
        initialRect: { width: 0, height: TABLE_VIRTUAL_INITIAL_VIEWPORT_PX },
        getItemKey,
        rangeExtractor,
        measureElement: (el, entry) => {
            const h = entry?.borderBoxSize?.[0]?.blockSize ?? (el as HTMLElement).offsetHeight;
            return h > 0 ? Math.round(h) : estimate;
        },
    });

    // React Compiler skips components that call useVirtualizer (known-incompatible library), so this
    // manual memo keeps the ref callback identity stable and the memoised TableRow effective.
    const measureRef = useCallback(
        (el: HTMLTableRowElement | null): void => {
            // null = the row unmounted: let the library drop disconnected nodes from its observer/cache.
            if (!el) {
                virtualizer.measureElement(null);
                return;
            }
            virtualizer.measureElement(el);
            markEnter(el);
        },
        [virtualizer, markEnter],
    );

    // Page / page-size change: return to the top. Compared against the previous key in a ref (no setState).
    const lastResetKey = useRef(scrollResetKey);
    useEffect(() => {
        if (Object.is(lastResetKey.current, scrollResetKey)) return;
        lastResetKey.current = scrollResetKey;
        virtualizer.scrollToOffset(0, { behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }, [scrollResetKey, virtualizer]);

    const items = virtualizer.getVirtualItems();
    const { gaps, trailing } = spacerHeights(items, virtualizer.getTotalSize());
    const span = columns.length + (selectable ? 1 : 0);

    const onBlurCapture = (e: FocusEvent<HTMLTableSectionElement>): void => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(null);
    };

    return (
        <tbody ref={bodyRef} className="divide-y divide-grey-100 dark:divide-grey-800" onFocusCapture={(e) => setFocused(focusedRowOf(e.target))} onBlurCapture={onBlurCapture}>
            {items.map((item, n) => {
                const row = rows[item.index] as object;
                const gap = gaps[n] ?? 0;
                return (
                    <Fragment key={item.key}>
                        {gap > 0 && <Spacer height={gap} span={span} />}
                        <TableRow row={row} ri={item.index} columns={columns} selectable={selectable} isSelected={selectedIds.has(idOf(row))} onSelect={onSelect} cellPad={cellPad} customCls={rowClassName?.(row) ?? ""} title={rowTitle?.(row)} striped={striped} expanded={null} rowRef={measureRef} dataIndex={item.index} rowKey={String(item.key)} ariaRowIndex={item.index + 2} />
                    </Fragment>
                );
            })}
            {trailing > 0 && <Spacer height={trailing} span={span} />}
        </tbody>
    );
}
