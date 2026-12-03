/**
 * Built-output route × locale matrix (E3): run against `out/` after `bun run build` (`bun run test:built`).
 *
 *   - every `src/app/[lang]/**\/page.tsx` route is exported for every locale
 *   - each page's `<html lang>` is its URL locale
 *   - canonical = the page's own localized URL; hreflang = every locale + x-default (default locale)
 *   - `noindex, nofollow` exactly on NOINDEX_ROUTES (error/session-exit + protected shells); nowhere else
 *   - the locale index (`/<lang>/`) carries hreflang but no canonical (it only redirects)
 *   - the global 404 is noindex
 *
 * The route list is derived from the source tree, so a new page is checked automatically.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config";
import { NOINDEX_ROUTES } from "@/i18n/metadata";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "../../out");
const LANG_APP = path.resolve(HERE, "../../src/app/[lang]");

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = path.join(dir, e.name);
        return e.isDirectory() ? walk(full) : [full];
    });
}

/** "(admin)/support/dev-docs/page.tsx" → "/support/dev-docs"; "page.tsx" → "/". Route groups drop out of the URL. */
function routeOf(pageFile: string): string {
    const segments = path
        .relative(LANG_APP, path.dirname(pageFile))
        .split(path.sep)
        .filter((s) => s !== "" && !/^\(.*\)$/.test(s));
    return `/${segments.join("/")}`;
}

const localized = (route: string, locale: Locale): string => (route === "/" ? `/${locale}/` : `/${locale}${route}/`);
const htmlFor = (route: string, locale: Locale): string => path.join(OUT, locale, ...route.split("/").filter(Boolean), "index.html");

interface Head {
    lang: string | null;
    canonical: string[];
    alternates: Map<string, string>;
    robots: string[];
}

function parseHead(html: string): Head {
    const head = html.slice(0, html.indexOf("</head>"));
    const alternates = new Map<string, string>();
    for (const m of head.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"\/>/g)) alternates.set(m[1] ?? "", m[2] ?? "");
    return {
        lang: /<html lang="([^"]+)"/.exec(html)?.[1] ?? null,
        canonical: [...head.matchAll(/<link rel="canonical" href="([^"]+)"\/>/g)].map((m) => m[1] ?? ""),
        alternates,
        robots: [...head.matchAll(/<meta name="robots" content="([^"]+)"\/>/g)].map((m) => m[1] ?? ""),
    };
}

let routes: string[];
const pageRoutes = (): string[] => routes.filter((r) => r !== "/");

beforeAll(() => {
    if (!existsSync(path.join(OUT, "404.html"))) throw new Error("out/404.html missing — run bun run build first");
    routes = walk(LANG_APP)
        .filter((f) => path.basename(f) === "page.tsx")
        .map(routeOf)
        .sort();
});

describe("routes × locales", () => {
    it("derives the public, error and protected routes from src/app/[lang]", () => {
        expect(routes).toContain("/");
        expect(routes).toContain("/home");
        expect(routes).toContain("/about/help");
        expect(routes).toContain("/system/data-purge");
        expect(new Set(routes).size).toBe(routes.length);
    });

    it("every route is exported for every locale", () => {
        const missing = LOCALES.flatMap((locale) => routes.filter((r) => !existsSync(htmlFor(r, locale))).map((r) => localized(r, locale)));
        expect(missing).toEqual([]);
    });

    it("exports flat page segment URLs for Next Link prefetch", () => {
        const missing = LOCALES.flatMap((locale) => routes.filter((route) => !readdirSync(path.dirname(htmlFor(route, locale)), { withFileTypes: true }).some((entry) => entry.isFile() && /^__next\..+\.__PAGE__\.txt$/.test(entry.name))).map((route) => localized(route, locale)));
        expect(missing).toEqual([]);
    });

    it("every exported page declares its URL locale in <html lang>", () => {
        const wrong = LOCALES.flatMap((locale) =>
            routes
                .map((r) => ({ url: localized(r, locale), lang: parseHead(readFileSync(htmlFor(r, locale), "utf8")).lang }))
                .filter(({ lang }) => lang !== locale)
                .map(({ url, lang }) => `${url}: ${lang}`),
        );
        expect(wrong).toEqual([]);
    });
});

describe("canonical + hreflang", () => {
    it("each page has exactly one canonical: its own localized URL", () => {
        const wrong: string[] = [];
        for (const locale of LOCALES) {
            for (const route of pageRoutes()) {
                const { canonical } = parseHead(readFileSync(htmlFor(route, locale), "utf8"));
                if (canonical.length !== 1 || canonical[0] !== localized(route, locale)) wrong.push(`${localized(route, locale)}: ${JSON.stringify(canonical)}`);
            }
        }
        expect(wrong).toEqual([]);
    });

    it("each page lists every locale + x-default (default locale) as hreflang alternates", () => {
        const wrong: string[] = [];
        for (const locale of LOCALES) {
            for (const route of routes) {
                const expected = new Map<string, string>([...LOCALES.map((l): [string, string] => [l, localized(route, l)]), ["x-default", localized(route, DEFAULT_LOCALE)]]);
                const { alternates } = parseHead(readFileSync(htmlFor(route, locale), "utf8"));
                if (JSON.stringify([...alternates].sort()) !== JSON.stringify([...expected].sort())) wrong.push(`${localized(route, locale)}: ${JSON.stringify([...alternates])}`);
            }
        }
        expect(wrong).toEqual([]);
    });

    it("the locale index only redirects: hreflang but no canonical", () => {
        for (const locale of LOCALES) {
            expect(parseHead(readFileSync(htmlFor("/", locale), "utf8")).canonical).toEqual([]);
        }
    });
});

describe("robots", () => {
    it("NOINDEX_ROUTES are all real routes", () => {
        expect([...NOINDEX_ROUTES].filter((r) => !routes.includes(r))).toEqual([]);
    });

    it("noindex, nofollow exactly on error / session-exit routes and protected shells; every other page is indexable", () => {
        const wrong: string[] = [];
        for (const locale of LOCALES) {
            for (const route of routes) {
                const { robots } = parseHead(readFileSync(htmlFor(route, locale), "utf8"));
                const expected = NOINDEX_ROUTES.has(route) ? ["noindex, nofollow"] : [];
                if (JSON.stringify(robots) !== JSON.stringify(expected)) wrong.push(`${localized(route, locale)}: ${JSON.stringify(robots)}`);
            }
        }
        expect(wrong).toEqual([]);
    });

    it.each(["404.html", "404/index.html"])("the global 404 (%s) is noindex", (file) => {
        expect(parseHead(readFileSync(path.join(OUT, file), "utf8")).robots).toEqual(["noindex"]);
    });
});
