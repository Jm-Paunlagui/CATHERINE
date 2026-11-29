/**
 * domRects.ts — typed `getClientRects()` stand-ins for jsdom (which has no layout).
 *
 * Focus-trap code treats "has at least one client rect" as "is laid out". jsdom
 * always returns an empty list, so tests stub `Element.prototype.getClientRects`
 * and need a value that satisfies the real `DOMRectList` contract.
 */

const ZERO_RECT: DOMRect = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    toJSON: () => ({}),
};

/**
 * @param count Number of (zero-size) rects in the list — 0 means "no layout box".
 * @returns A `DOMRectList`-shaped array.
 */
export function rectList(count: number): DOMRectList {
    const rects: DOMRect[] = Array.from({ length: count }, () => ZERO_RECT);
    return Object.assign(rects, { item: (i: number): DOMRect | null => rects[i] ?? null });
}
