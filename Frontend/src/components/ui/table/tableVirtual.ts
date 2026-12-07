/**
 * tableVirtual.ts — pure constants and helpers for the windowed <Table> body.
 * No React, no DOM: everything here is unit-testable in isolation.
 */

/** Rows above this count render windowed (override per table with `virtualizeThreshold`). */
export const TABLE_VIRTUALIZE_THRESHOLD = 200;

/** Extra rows rendered above and below the visible window. */
export const TABLE_VIRTUAL_OVERSCAN = 10;

/** Skeleton rows rendered when `loadingRows` itself exceeds the virtualise threshold. */
export const TABLE_SKELETON_MAX_ROWS = 30;

/** Max rows that may play the enter animation within a single frame (bounds jump-scroll cost). */
export const ROW_ENTER_MAX_PER_FRAME = 24;

/** Row-height estimates (px) before a row is measured. */
export const TABLE_ROW_ESTIMATE_PX = { compact: 37, regular: 49 } as const;

/** Viewport height (px) assumed before the scroller has been measured (first paint / SSR). */
export const TABLE_VIRTUAL_INITIAL_VIEWPORT_PX = 720;

/** Bounded scroller height applied when a virtualised table's wrapper has no `max-h-*` of its own. */
export const TABLE_VIRTUAL_MAX_H = "max-h-[calc(var(--app-scroll-h,100vh)-11rem)]";

/** Options for {@link shouldVirtualize}. */
export interface ShouldVirtualizeOptions {
    loading: boolean;
    hasExpandRow: boolean;
}

/**
 * Decides whether a table body renders windowed. Skeleton and expandRow tables are never virtualised.
 *
 * @param {number} rowCount
 * @param {number} threshold - rows above this count are windowed
 * @param {ShouldVirtualizeOptions} opts
 * @returns {boolean}
 */
export function shouldVirtualize(rowCount: number, threshold: number, { loading, hasExpandRow }: ShouldVirtualizeOptions): boolean {
    return !loading && !hasExpandRow && rowCount > threshold;
}

/**
 * Scroll padding (top) equal to the sticky header height, so keyboard focus / scrollIntoView on a row
 * never leaves it hidden under the header. compact header = 33px (-> 36px), regular = 45px (-> 48px).
 * Literal class strings so Tailwind's scanner emits them.
 */
export const TABLE_VIRTUAL_SCROLL_PT = { compact: "scroll-pt-9", regular: "scroll-pt-12" } as const;

/** True when the wrapper class string already carries a `max-h-*` utility (any variant prefix, e.g. `lg:max-h-96`). */
export function hasBoundedHeight(wrapperClassName: string): boolean {
    return /(^|\s)([\w-]+:)*max-h-/.test(wrapperClassName);
}

/**
 * Index of the row with `key` — `hint` first (O(1) when the row did not move), else a linear scan.
 *
 * Time O(1) typical, O(n) after a reorder; space O(1).
 *
 * @param {number} count - total rows
 * @param {(i: number) => string} keyAt - row key by index
 * @param {string | null} key
 * @param {number} hint - last known index
 * @returns {number | null} index, or null when the row is gone
 */
export function resolveKeyIndex(count: number, keyAt: (i: number) => string, key: string | null, hint: number): number | null {
    if (key === null) return null;
    if (hint >= 0 && hint < count && keyAt(hint) === key) return hint;
    for (let i = 0; i < count; i++) if (keyAt(i) === key) return i;
    return null;
}

/**
 * Adds a pinned row index (e.g. the focused row) to a virtual range so it stays mounted.
 * Result is ascending and duplicate-free when the input is.
 *
 * Time O(k) for k indexes; space O(k).
 *
 * @param {number[]} range - ascending indexes
 * @param {number | null} pinned
 * @param {number} count - total rows
 * @returns {number[]}
 */
export function withPinnedIndex(range: number[], pinned: number | null, count: number): number[] {
    if (pinned === null || pinned < 0 || pinned >= count || range.includes(pinned)) return range;
    const out: number[] = [];
    let placed = false;
    for (const i of range) {
        if (!placed && pinned < i) {
            out.push(pinned);
            placed = true;
        }
        out.push(i);
    }
    if (!placed) out.push(pinned);
    return out;
}

/** Minimal shape of a virtual item used for spacer maths. */
export interface VirtualSpan {
    start: number;
    end: number;
}

/**
 * Spacer heights between mounted virtual rows: `gaps[i]` is the blank space before item i,
 * `trailing` the blank space after the last item. Never negative.
 *
 * Time O(k); space O(k).
 *
 * @param {ReadonlyArray<VirtualSpan>} items - mounted items, ascending
 * @param {number} totalSize - virtualizer total height
 * @returns {{ gaps: number[]; trailing: number }}
 */
export function spacerHeights(items: ReadonlyArray<VirtualSpan>, totalSize: number): { gaps: number[]; trailing: number } {
    const gaps: number[] = [];
    let prevEnd = 0;
    for (const item of items) {
        gaps.push(Math.max(0, item.start - prevEnd));
        prevEnd = item.end;
    }
    return { gaps, trailing: Math.max(0, totalSize - prevEnd) };
}
