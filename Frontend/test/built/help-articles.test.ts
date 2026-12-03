/**
 * Built-output checks for the localised Help article corpus (option B: lazy static JSON).
 *
 * Run after `bun run build` with `bun run test:built`.
 *
 * Delivery contract per locale:
 *   - `out/<lang>/help-articles.json` exists (route handler, force-static), is the JSON corpus for
 *     THAT locale only, and is fetched lazily by the global HelpAssistant;
 *   - the Help Center route (`<lang>/about/help/`) is server-seeded, so its prerendered HTML carries
 *     the locale's corpus;
 *   - EVERY other route's HTML and RSC `.txt` files are corpus-free (the shell no longer ships it);
 *   - no client asset under `out/_next/static` contains corpus text (no locale module in a chunk).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");

/** ASCII-safe sentinels, unique to one article answer/question in one locale's copy. */
const SENTINELS = {
    "en": "each subsequent cycle shortens the number of tries you are allowed",
    de: "Was passiert, wenn ich zu oft ein falsches Passwort eingebe?",
} as const;

const LOCALE_CASES = [
    { locale: "en", own: SENTINELS["en"], foreign: SENTINELS.de },
    { locale: "it", own: SENTINELS["en"], foreign: SENTINELS.de },
    { locale: "es", own: SENTINELS["en"], foreign: SENTINELS.de },
    { locale: "fr", own: SENTINELS["en"], foreign: SENTINELS.de },
    { locale: "de", own: SENTINELS.de, foreign: SENTINELS["en"] },
] as const;

/** Number of categories in the corpus (help.data HELP_CATEGORY_META). */
const CATEGORY_COUNT = 16;

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });
}

function readBuilt(relativePath: string): string {
    const file = path.join(OUT, relativePath);
    if (!existsSync(file)) throw new Error(`Built output missing: out/${relativePath} — run bun run build first`);
    return readFileSync(file, "utf8");
}

/** Repo-style relative path with forward slashes. */
const rel = (file: string): string => path.relative(OUT, file).split(path.sep).join("/");

let allFiles: string[];
let staticAssets: string[];

beforeAll(() => {
    if (!existsSync(OUT)) throw new Error("out/ missing — run bun run build first");
    allFiles = walk(OUT);
    staticAssets = allFiles.filter((file) => rel(file).startsWith("_next/static/"));
});

describe("Help article corpus — static per-locale JSON", () => {
    it.each(LOCALE_CASES)("out/$locale/help-articles.json is its own locale's corpus", ({ locale, own, foreign }) => {
        const body = readBuilt(`${locale}/help-articles.json`);
        const json = JSON.parse(body) as { categories?: Array<{ id: string; articles: unknown[] }> };
        expect(Array.isArray(json.categories)).toBe(true);
        expect(json.categories).toHaveLength(CATEGORY_COUNT);
        for (const category of json.categories ?? []) expect(category.articles.length).toBeGreaterThan(0);
        expect(body).toContain(own);
        expect(body, "no cross-locale leak").not.toContain(foreign);
        // Plain text + structured detail only — no markup ever reaches the wire (CWE-79).
        expect(body).not.toMatch(/<\/?(?:script|style|iframe|div|span|p|a|b|strong|em|code|br|img)\b[^>]*>/i);
    });

    it("emits Help JSON only under the five supported locales", () => {
        const emitted = allFiles
            .map(rel)
            .filter((file) => file.endsWith("help-articles.json"))
            .sort();
        expect(emitted).toEqual(["de/help-articles.json", "en/help-articles.json", "es/help-articles.json", "fr/help-articles.json", "it/help-articles.json"]);
    });
});

describe("Help article corpus — only the Help Center route carries it", () => {
    it.each(LOCALE_CASES)("$locale/about/help/index.html is seeded with its own locale's corpus", ({ locale, own, foreign }) => {
        const html = readBuilt(`${locale}/about/help/index.html`);
        expect(html).toContain(own);
        expect(html).not.toContain(foreign);
    });

    it("keeps every other route's HTML + RSC payload corpus-free", () => {
        const pages = allFiles.filter((file) => {
            const r = rel(file);
            if (r.startsWith("_next/")) return false;
            if (/^[^/]+\/about\/help\//.test(r)) return false;
            return r.endsWith(".html") || r.endsWith(".txt");
        });
        expect(pages.length).toBeGreaterThan(50);
        const leaks = pages.flatMap((file) => {
            const text = readFileSync(file, "utf8");
            return Object.entries(SENTINELS)
                .filter(([, sentinel]) => text.includes(sentinel))
                .map(([locale]) => `${rel(file)}: ${locale}`);
        });
        expect(leaks).toEqual([]);
    });

    it("keeps every corpus sentinel out of all client static assets", () => {
        expect(staticAssets.length).toBeGreaterThan(0);
        const leaks = staticAssets.flatMap((file) => {
            const text = readFileSync(file, "utf8");
            return Object.entries(SENTINELS)
                .filter(([, sentinel]) => text.includes(sentinel))
                .map(([locale]) => `${rel(file)}: ${locale}`);
        });
        expect(leaks).toEqual([]);
    });
});
