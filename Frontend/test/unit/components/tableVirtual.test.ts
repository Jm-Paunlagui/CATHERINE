import { describe, expect, it } from "vitest";

import { hasBoundedHeight, shouldVirtualize, spacerHeights, TABLE_VIRTUALIZE_THRESHOLD, withPinnedIndex } from "@/components/ui/table/tableVirtual";

const idle = { loading: false, hasExpandRow: false };

describe("shouldVirtualize", () => {
    it("is false at the threshold and true one above", () => {
        expect(shouldVirtualize(200, TABLE_VIRTUALIZE_THRESHOLD, idle)).toBe(false);
        expect(shouldVirtualize(201, TABLE_VIRTUALIZE_THRESHOLD, idle)).toBe(true);
    });
    it("never virtualises while loading or with expandRow", () => {
        expect(shouldVirtualize(5000, 200, { loading: true, hasExpandRow: false })).toBe(false);
        expect(shouldVirtualize(5000, 200, { loading: false, hasExpandRow: true })).toBe(false);
    });
    it("Infinity disables", () => {
        expect(shouldVirtualize(1_000_000, Infinity, idle)).toBe(false);
    });
});

describe("hasBoundedHeight", () => {
    it("detects a max-h utility only as a whole class", () => {
        expect(hasBoundedHeight("max-h-60")).toBe(true);
        expect(hasBoundedHeight("rounded max-h-[20rem]")).toBe(true);
        expect(hasBoundedHeight("")).toBe(false);
        expect(hasBoundedHeight("h-60 min-h-10 xmax-h-5")).toBe(false);
    });

    it("sees max-h behind variant prefixes (L7)", () => {
        expect(hasBoundedHeight("lg:max-h-96")).toBe(true);
        expect(hasBoundedHeight("rounded md:hover:max-h-40")).toBe(true);
        expect(hasBoundedHeight("min-h-10 lg:min-h-20 xmax-h-5 lg:xmax-h-5")).toBe(false);
    });
});

describe("withPinnedIndex", () => {
    it("returns the range unchanged for null / out of bounds / already present", () => {
        const r = [3, 4, 5];
        expect(withPinnedIndex(r, null, 10)).toBe(r);
        expect(withPinnedIndex(r, -1, 10)).toBe(r);
        expect(withPinnedIndex(r, 10, 10)).toBe(r);
        expect(withPinnedIndex(r, 4, 10)).toBe(r);
    });
    it("inserts the pinned index keeping ascending order", () => {
        expect(withPinnedIndex([3, 4, 5], 0, 10)).toEqual([0, 3, 4, 5]);
        expect(withPinnedIndex([3, 4, 5], 9, 10)).toEqual([3, 4, 5, 9]);
        expect(withPinnedIndex([3, 8], 5, 10)).toEqual([3, 5, 8]);
        expect(withPinnedIndex([], 2, 10)).toEqual([2]);
    });
});

describe("spacerHeights", () => {
    it("computes leading/inner gaps and trailing space", () => {
        const items = [
            { start: 400, end: 440 },
            { start: 440, end: 480 },
            { start: 800, end: 840 },
        ];
        expect(spacerHeights(items, 2000)).toEqual({ gaps: [400, 0, 320], trailing: 1160 });
    });
    it("clamps to zero and handles an empty list", () => {
        expect(spacerHeights([{ start: 0, end: 50 }], 40)).toEqual({ gaps: [0], trailing: 0 });
        expect(spacerHeights([], 100)).toEqual({ gaps: [], trailing: 100 });
    });
});
