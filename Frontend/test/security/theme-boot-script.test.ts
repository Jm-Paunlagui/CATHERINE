/**
 * S3 / D4 — the pre-paint theme script must not echo storage. Tampered storage values leave
 * `data-theme` as `light|dark` only, add no attributes other than data-theme, create no nodes,
 * and make no network calls. Static source checks pin the script to a harmless shape.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { THEME_BOOT_SCRIPT } from "@/app/themeBootScript";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = fs.readFileSync(path.resolve(HERE, "../../src/app/themeBootScript.ts"), "utf8");

const PERSONALIZE = "aumovio-personalize";
const LEGACY = "aumovio-theme";

const attrNames = () => [...document.documentElement.attributes].map((a) => a.name).sort();

function stubMatchMedia(mode: "dark" | "light" | "throw"): void {
    window.matchMedia = ((query: string) => {
        if (mode === "throw") throw new Error("matchMedia unavailable");
        return { matches: mode === "dark", media: query, addEventListener: () => {}, removeEventListener: () => {} } as unknown as MediaQueryList;
    }) as typeof window.matchMedia;
}

function runScript(): void {
    new Function(THEME_BOOT_SCRIPT)();
}

let fetchSpy: ReturnType<typeof vi.fn>;
let xhrSpy: ReturnType<typeof vi.fn>;
const realMatchMedia = window.matchMedia;

beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    fetchSpy = vi.fn();
    xhrSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("XMLHttpRequest", xhrSpy);
    stubMatchMedia("light");
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.matchMedia = realMatchMedia;
    document.documentElement.removeAttribute("data-theme");
});

interface Case {
    name: string;
    personalize?: string;
    legacy?: string;
    media?: "dark" | "light" | "throw";
    throwOnRead?: boolean;
    expected?: "light" | "dark";
}

const CASES: Case[] = [
    { name: "img onerror in mode", personalize: '{"mode":"<img onerror=alert(1)>"}' },
    { name: "attribute break-out in mode", personalize: '{"mode":"dark\\" onload=\\""}' },
    { name: "non-JSON personalize", personalize: "not json" },
    { name: '"null" personalize', personalize: "null" },
    { name: "object mode", personalize: '{"mode":{"toString":1}}' },
    { name: "tampered legacy key", legacy: 'dark" onload="' },
    { name: "script tag in legacy key", legacy: "<script>" },
    { name: "matchMedia dark", media: "dark", expected: "dark" },
    { name: "matchMedia light", media: "light", expected: "light" },
    { name: "matchMedia throws", media: "throw", expected: "light" },
    { name: "storage getItem throws", throwOnRead: true },
    { name: "valid dark", personalize: '{"mode":"dark"}', expected: "dark" },
    { name: "valid light overrides OS dark", personalize: '{"mode":"light"}', media: "dark", expected: "light" },
    { name: "system resolves via OS", personalize: '{"mode":"system"}', media: "dark", expected: "dark" },
    { name: "legacy dark", legacy: "dark", expected: "dark" },
];

describe("theme boot script — tampered storage", () => {
    it.each(CASES)("$name → data-theme is light|dark only", ({ personalize, legacy, media = "light", throwOnRead, expected }) => {
        if (personalize !== undefined) localStorage.setItem(PERSONALIZE, personalize);
        if (legacy !== undefined) localStorage.setItem(LEGACY, legacy);
        stubMatchMedia(media);
        if (throwOnRead) {
            vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
                throw new Error("blocked");
            });
        }
        const attrsBefore = attrNames();
        const nodesBefore = document.querySelectorAll("*").length;

        runScript();

        const theme = document.documentElement.dataset.theme;
        expect(["light", "dark"]).toContain(theme);
        if (expected) expect(theme).toBe(expected);
        expect(attrNames()).toEqual([...new Set([...attrsBefore, "data-theme"])].sort());
        expect(document.querySelectorAll("*").length).toBe(nodesBefore);
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(xhrSpy).not.toHaveBeenCalled();
    });
});

describe("theme boot script — static source", () => {
    it("is a single string literal with no interpolation", () => {
        expect(SOURCE).not.toContain("${");
        expect(SOURCE).not.toMatch(/^\s*import\s/m);
        expect(SOURCE).not.toContain("process.env");
    });

    it.each(["innerHTML", "outerHTML", "insertAdjacent", "document.write", "fetch", "XMLHttpRequest", "eval(", "Function("])("script body does not contain %s", (needle) => {
        expect(THEME_BOOT_SCRIPT).not.toContain(needle);
    });

    it("reads only the two theme keys", () => {
        const keys = [...THEME_BOOT_SCRIPT.matchAll(/localStorage\.getItem\("([^"]+)"\)/g)].map((m) => m[1]);
        expect(keys.sort()).toEqual([LEGACY, PERSONALIZE].sort());
        expect(THEME_BOOT_SCRIPT).not.toMatch(/localStorage\.(setItem|removeItem|clear)/);
        expect(THEME_BOOT_SCRIPT).not.toMatch(/sessionStorage|document\.cookie/);
    });

    it("writes only dataset.theme", () => {
        expect(THEME_BOOT_SCRIPT.match(/dataset\.\w+/g)).toEqual(["dataset.theme"]);
        expect(THEME_BOOT_SCRIPT).not.toContain("setAttribute");
    });
});
