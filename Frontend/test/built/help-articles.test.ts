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

import de from "@/features/support/help/i18n/de";
import enUS, { type HelpText } from "@/features/support/help/i18n/en-US";
import es from "@/features/support/help/i18n/es";
import fr from "@/features/support/help/i18n/fr";
import italian from "@/features/support/help/i18n/it";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");

const TEXT: Readonly<Record<"en" | "it" | "es" | "fr" | "de", HelpText>> = { en: enUS, it: italian, es, fr, de };
const LOCALES = ["en", "it", "es", "fr", "de"] as const;

/** `question` + `answer` of every article in a locale's source corpus, in order. */
const sourceArticles = (locale: (typeof LOCALES)[number]) => TEXT[locale].corpus.flatMap((category) => category.articles.map(({ id, question, answer }) => ({ id, question, answer })));

function lockoutQuestion(locale: (typeof LOCALES)[number]): string {
    const article = sourceArticles(locale).find(({ id }) => id === "lockout-policy");
    if (!article) throw new Error(`No lockout-policy article for ${locale}`);
    return article.question;
}

/**
 * Longest stretch of a string that reaches the built files byte-for-byte: printable ASCII without
 * characters that HTML, JSON or a JS minifier may escape.
 */
function verbatimRun(text: string): string {
    return text.split(/[^\x20-\x7E]|["'`&<>\\]/).reduce((best, run) => (run.length > best.length ? run : best), "");
}

/** One sentinel per locale, taken from the real corpus module so copy edits cannot leave it stale. */
const SENTINELS = Object.fromEntries(LOCALES.map((locale) => [locale, verbatimRun(lockoutQuestion(locale))])) as Record<(typeof LOCALES)[number], string>;

const LOCALE_CASES = LOCALES.map((locale) => ({
    locale,
    own: SENTINELS[locale],
    foreign: LOCALES.filter((other) => other !== locale).map((other) => SENTINELS[other]),
}));

/** Number of categories in the corpus (help.data HELP_CATEGORY_META). */
const CATEGORY_COUNT = 15;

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
    it("has a distinctive sentinel for every locale, found in that locale's corpus only", () => {
        for (const locale of LOCALES) {
            expect(SENTINELS[locale].length, `${locale} sentinel too short`).toBeGreaterThanOrEqual(30);
            const holders = LOCALES.filter((other) => JSON.stringify(TEXT[other].corpus).includes(SENTINELS[locale]));
            expect(holders, `${locale} sentinel`).toEqual([locale]);
        }
    });

    it.each(LOCALE_CASES)("out/$locale/help-articles.json is its own locale's corpus", ({ locale, own, foreign }) => {
        const body = readBuilt(`${locale}/help-articles.json`);
        const json = JSON.parse(body) as { categories?: Array<{ id: string; articles: Array<{ id: string; question: string; answer: string }> }> };
        expect(Array.isArray(json.categories)).toBe(true);
        expect(json.categories).toHaveLength(CATEGORY_COUNT);
        for (const category of json.categories ?? []) expect(category.articles.length).toBeGreaterThan(0);
        expect(body).toContain(own);
        for (const sentinel of foreign) expect(body, "no cross-locale leak").not.toContain(sentinel);
        // Every article, not only the sentinel one: a partial fallback to another locale must fail.
        const emitted = (json.categories ?? []).flatMap((category) => category.articles.map(({ id, question, answer }) => ({ id, question, answer })));
        expect(emitted).toEqual(sourceArticles(locale));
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
        for (const sentinel of foreign) expect(html).not.toContain(sentinel);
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
