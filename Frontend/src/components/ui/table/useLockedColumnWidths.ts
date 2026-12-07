/**
 * useLockedColumnWidths — pins header column widths (px, table-layout: fixed) while a table body is
 * windowed, so rows mounting/unmounting during scroll cannot make columns jump.
 *
 * Widths are measured from the natural auto layout (styles cleared first), then written to the
 * header cells. A ResizeObserver on the scroller re-locks when its width changes.
 *
 * Time O(columns) per lock; space O(1).
 */

import { useLayoutEffect, type RefObject } from "react";

/**
 * @param {RefObject<HTMLTableElement | null>} tableRef
 * @param {boolean} enabled - lock only while the body is virtualised
 * @param {string} columnSignature - changes whenever the column set changes (forces a re-lock)
 */
export function useLockedColumnWidths(tableRef: RefObject<HTMLTableElement | null>, enabled: boolean, columnSignature: string): void {
    useLayoutEffect(() => {
        const table = tableRef.current;
        if (!enabled || !table) return;

        const headerCells = (): HTMLTableCellElement[] => Array.from(table.tHead?.rows[0]?.cells ?? []);
        const clear = (): void => {
            for (const th of headerCells()) th.style.width = "";
            table.style.tableLayout = "";
        };
        const lock = (): void => {
            clear();
            const cells = headerCells();
            const widths = cells.map((th) => th.getBoundingClientRect().width);
            if (widths.every((w) => w === 0)) return;
            cells.forEach((th, i) => {
                th.style.width = `${widths[i]}px`;
            });
            table.style.tableLayout = "fixed";
        };

        lock();

        let frame = 0;
        let lastWidth = -1;
        const parent = table.parentElement;
        const observer =
            typeof ResizeObserver === "undefined" || !parent
                ? null
                : new ResizeObserver((entries) => {
                      const width = entries[0]?.contentRect.width ?? 0;
                      if (width === lastWidth) return;
                      const first = lastWidth === -1;
                      lastWidth = width;
                      if (first) return;
                      cancelAnimationFrame(frame);
                      frame = requestAnimationFrame(lock);
                  });
        if (parent) observer?.observe(parent);

        return () => {
            observer?.disconnect();
            cancelAnimationFrame(frame);
            clear();
        };
    }, [tableRef, enabled, columnSignature]);
}
