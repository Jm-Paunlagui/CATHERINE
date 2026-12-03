/**
 * layoutStore — env default on the server, stored value on the client, persistence only in writeLayout.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { _resetLayoutStoreForTests, getServerLayout, LAYOUT_KEY, readLayout, subscribeLayout, writeLayout } from "@/contexts/layout/layoutStore";

beforeEach(() => {
    localStorage.clear();
    _resetLayoutStoreForTests();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("layoutStore", () => {
    it("server layout is the build-time env default", () => {
        expect(["top", "sidebar"]).toContain(getServerLayout());
        expect(readLayout()).toBe(getServerLayout());
    });

    it("reads a seeded value", () => {
        localStorage.setItem(LAYOUT_KEY, "top");
        expect(readLayout()).toBe("top");
        localStorage.setItem(LAYOUT_KEY, "sidebar");
        expect(readLayout()).toBe("sidebar");
    });

    it("ignores an invalid stored value", () => {
        localStorage.setItem(LAYOUT_KEY, "<img onerror=x>");
        expect(readLayout()).toBe(getServerLayout());
    });

    it("writeLayout persists, notifies, and rejects invalid modes", () => {
        const cb = vi.fn();
        const off = subscribeLayout(cb);
        writeLayout("top");
        expect(localStorage.getItem(LAYOUT_KEY)).toBe("top");
        expect(cb).toHaveBeenCalledTimes(1);
        writeLayout("bogus" as never);
        expect(localStorage.getItem(LAYOUT_KEY)).toBe("top");
        expect(cb).toHaveBeenCalledTimes(1);
        off();
    });

    it("never writes on read", () => {
        const set = vi.spyOn(Storage.prototype, "setItem");
        readLayout();
        expect(set).not.toHaveBeenCalled();
    });

    it("keeps the choice in memory when storage throws", () => {
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("blocked");
        });
        writeLayout("top");
        expect(readLayout()).toBe("top");
    });
});
