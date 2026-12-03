/**
 * themeStore — pure parse rules, stable snapshots, setter persistence, storage failure fallback,
 * and the parse-once performance property.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { _resetThemeStoreForTests, getServerThemePrefs, LEGACY_KEY, parseThemePrefs, PERSONALIZE_KEY, readThemePrefs, subscribeThemePrefs, writeThemePrefs } from "@/contexts/theme/themeStore";

beforeEach(() => {
    localStorage.clear();
    _resetThemeStoreForTests();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("parseThemePrefs", () => {
    it("reads a valid personalize payload", () => {
        const raw = JSON.stringify({ mode: "dark", transparency: false, palette: "ocean", customColor: "#112233" });
        expect(parseThemePrefs(raw, "light")).toEqual({ mode: "dark", transparency: false, palette: "ocean", customColor: "#112233" });
    });

    it("an invalid mode falls to system but keeps the other fields", () => {
        const prefs = parseThemePrefs(JSON.stringify({ mode: "neon", palette: "x" }), null);
        expect(prefs.mode).toBe("system");
        expect(prefs.palette).toBe("x");
        expect(prefs.transparency).toBe(true);
    });

    it("malformed JSON falls back to the legacy key", () => {
        expect(parseThemePrefs("not json", "dark").mode).toBe("dark");
    });

    it('"null" falls back to the legacy key', () => {
        expect(parseThemePrefs("null", "light").mode).toBe("light");
    });

    it("nothing stored → env/system default with default palette", () => {
        expect(parseThemePrefs(null, null)).toEqual({ mode: "system", transparency: true, palette: "aumovio-orange", customColor: null });
    });

    it("an invalid legacy value is ignored", () => {
        expect(parseThemePrefs(null, "<script>").mode).toBe("system");
    });

    it("server prefs are the frozen no-storage defaults", () => {
        expect(getServerThemePrefs()).toEqual(parseThemePrefs(null, null));
        expect(Object.isFrozen(getServerThemePrefs())).toBe(true);
    });
});

describe("readThemePrefs / writeThemePrefs", () => {
    it("returns the SAME object while storage is unchanged", () => {
        localStorage.setItem(PERSONALIZE_KEY, JSON.stringify({ mode: "dark" }));
        const a = readThemePrefs();
        expect(readThemePrefs()).toBe(a);
        localStorage.setItem(PERSONALIZE_KEY, JSON.stringify({ mode: "light" }));
        expect(readThemePrefs()).not.toBe(a);
        expect(readThemePrefs().mode).toBe("light");
    });

    it("write persists both keys and notifies subscribers", () => {
        const cb = vi.fn();
        const off = subscribeThemePrefs(cb);
        writeThemePrefs({ mode: "dark", transparency: false, palette: "p", customColor: null });
        expect(cb).toHaveBeenCalledTimes(1);
        expect(JSON.parse(localStorage.getItem(PERSONALIZE_KEY) ?? "null")).toEqual({ mode: "dark", transparency: false, palette: "p", customColor: null });
        expect(localStorage.getItem(LEGACY_KEY)).toBe("dark");
        expect(readThemePrefs().mode).toBe("dark");
        off();
        writeThemePrefs({ mode: "light", transparency: true, palette: "p", customColor: null });
        expect(cb).toHaveBeenCalledTimes(1);
    });

    it("never writes on read (persistence happens only in setters)", () => {
        const set = vi.spyOn(Storage.prototype, "setItem");
        readThemePrefs();
        expect(set).not.toHaveBeenCalled();
    });

    it("keeps the choice in memory when storage throws", () => {
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("quota");
        });
        writeThemePrefs({ mode: "dark", transparency: true, palette: "aumovio-orange", customColor: null });
        expect(readThemePrefs().mode).toBe("dark");
    });

    it("reads fall back to defaults when getItem throws", () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("blocked");
        });
        expect(readThemePrefs()).toEqual(parseThemePrefs(null, null));
    });
});

describe("performance", () => {
    it("100 reads with unchanged storage parse once", () => {
        localStorage.setItem(PERSONALIZE_KEY, JSON.stringify({ mode: "dark" }));
        const parse = vi.spyOn(JSON, "parse");
        for (let i = 0; i < 100; i += 1) readThemePrefs();
        expect(parse).toHaveBeenCalledTimes(1);
    });
});
