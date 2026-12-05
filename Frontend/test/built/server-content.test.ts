/**
 * Built-output checks for B1 Server Component conversions.
 *
 * Run after `bun run build` with `bun run test:built`.
 * Public copy and global 404 art must stay in prerendered HTML, never client chunks.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";

import { loadingTitle, visibleText } from "./loadingScreen";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src");
const LOCALES = ["en", "it", "es", "fr", "de"] as const;

const PUBLIC_CONTENT_SENTINELS = [
    {
        route: "about/money",
        output: "en/about/money/index.html",
        source: "features/other/money/Money.page.tsx",
        sentinel: "Serialises as a STRING everywhere, never a number.",
    },
    {
        route: "about/getting-started",
        output: "en/about/getting-started/index.html",
        source: "features/other/gettingstarted/i18n/en-US.ts",
        sentinel: "A production-grade full-stack starter with",
    },
    {
        route: "about/mira-orm",
        output: "en/about/mira-orm/index.html",
        source: "features/other/miraorm/i18n/en-US.ts",
        sentinel: "You write familiar JavaScript; Mira generates parameterized Oracle SQL.",
    },
    {
        route: "home",
        output: "en/home/index.html",
        source: "features/home/i18n/en-US.ts",
        sentinel: "An open-source cybersecurity-hardened web application template for the AI era.",
    },
    {
        route: "about/cors-setup",
        output: "en/about/cors-setup/index.html",
        source: "features/other/corssetup/i18n/en-US.ts",
        sentinel: "all network interfaces",
    },
    {
        route: "about/database-connection",
        output: "en/about/database-connection/index.html",
        source: "features/other/databaseconnection/i18n/en-US.ts",
        sentinel: "The backend has a small, pluggable data layer:",
    },
    {
        route: "global 404 art",
        output: "404.html",
        source: "views/errors/art/space.tsx",
        sentinel: "M55 55 C62 42 76 36 84 48 C92 60 78 74 64 76 C44 80 26 64 30 46",
    },
] as const;

const DE_HEADING_PAGES = [
    { route: "de/about/help", output: "de/about/help/index.html", heading: "Hilfecenter" },
    { route: "de/about/changelog", output: "de/about/changelog/index.html", heading: "Versionsverlauf" },
    { route: "de/auth", output: "de/auth/index.html", heading: /^Anmelden bei .+$/ },
    { route: "de/bad-request", output: "de/bad-request/index.html", heading: "Wie bitte?" },
    { route: "de/unauthorized", output: "de/unauthorized/index.html", heading: "Zugriff verweigert." },
    { route: "de/page-not-found", output: "de/page-not-found/index.html", heading: "Im Nirgendwo verloren." },
    { route: "de/signature-mismatch", output: "de/signature-mismatch/index.html", heading: "Das Siegel wurde gebrochen." },
    { route: "de/too-many-requests", output: "de/too-many-requests/index.html", heading: getDictionary("de").errors[429].title },
    { route: "de/login-timeout", output: "de/login-timeout/index.html", heading: "Die Zeit hat Ihre Sitzung gestohlen." },
    { route: "de/invalid-token", output: "de/invalid-token/index.html", heading: "Token beschädigt." },
    { route: "de/service-is-currently-unavailable", output: "de/service-is-currently-unavailable/index.html", heading: "Dienst nicht verfügbar" },
    { route: "de/about/database-connection", output: "de/about/database-connection/index.html", heading: "CATHERINE mit Ihrer Datenbank verbinden" },
    { route: "de/about/mira-orm", output: "de/about/mira-orm/index.html", heading: "Warum ich Mira verwende" },
    { route: "de/home", output: "de/home/index.html", heading: "Cybersicherheit im Zeitalter der KI" },
] as const;

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });
}

const relOut = (file: string): string => path.relative(OUT, file).split(path.sep).join("/");
const relSrc = (file: string): string => path.relative(SRC, file).split(path.sep).join("/");

function readBuilt(relativePath: string): string {
    const file = path.join(OUT, relativePath);
    if (!existsSync(file)) throw new Error(`Built output missing: out/${relativePath} — run bun run build first`);
    return readFileSync(file, "utf8");
}

function headingTexts(html: string): string[] {
    return [...html.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/g)].map((match) =>
        (match[1] ?? "")
            .replace(/<!--[\s\S]*?-->/g, "")
            .replace(/<[^>]+>/g, "")
            .replaceAll("&amp;", "&")
            .replaceAll("&quot;", '"')
            .replaceAll("&#x27;", "'")
            .replaceAll("&#39;", "'")
            .replaceAll("&lt;", "<")
            .replaceAll("&gt;", ">")
            .replace(/\s+/g, " ")
            .trim(),
    );
}

let allFiles: string[];
let htmlFiles: string[];
let sourceFiles: string[];
let clientChunks: string[];

beforeAll(() => {
    if (!existsSync(OUT)) throw new Error("out/ missing — run bun run build first");
    allFiles = walk(OUT);
    htmlFiles = allFiles.filter((file) => file.endsWith(".html"));
    sourceFiles = walk(SRC);
    clientChunks = allFiles.filter((file) => relOut(file).startsWith("_next/static/") && file.endsWith(".js"));
});

describe("B1 public Server Component content remains static", () => {
    it.each(PUBLIC_CONTENT_SENTINELS)("$route renders its source sentinel in built HTML", ({ output, sentinel }) => {
        expect(readBuilt(output)).toContain(sentinel);
    });

    it.each(PUBLIC_CONTENT_SENTINELS)("$route sentinel is ASCII, long enough, and unique across src", ({ route, source, sentinel }) => {
        expect(sentinel.length, `${route} sentinel must be at least 20 characters`).toBeGreaterThanOrEqual(20);
        expect(sentinel, `${route} sentinel must be ASCII`).toMatch(/^[\x20-\x7E]+$/);

        const occurrences = sourceFiles.flatMap((file) => {
            const text = readFileSync(file, "utf8");
            const matches: string[] = [];
            let offset = 0;
            while ((offset = text.indexOf(sentinel, offset)) !== -1) {
                matches.push(relSrc(file));
                offset += sentinel.length;
            }
            return matches;
        });
        expect(occurrences, `${route} sentinel must occur exactly once in src, in ${source}`).toEqual([source]);
    });

    it("keeps every public content sentinel out of all client JavaScript chunks", () => {
        expect(clientChunks.length).toBeGreaterThan(0);
        const leaks = clientChunks.flatMap((file) => {
            const chunk = readFileSync(file, "utf8");
            return PUBLIC_CONTENT_SENTINELS.filter(({ sentinel }) => chunk.includes(sentinel)).map(({ route, sentinel }) => `${relOut(file)}: ${route} (${sentinel})`);
        });
        expect(leaks).toEqual([]);
    });
});

describe("B1 German page headings are prerendered", () => {
    it.each(DE_HEADING_PAGES)("$route renders its German heading", ({ output, route, heading }) => {
        const html = readBuilt(output);
        const headings = headingTexts(html);
        if (typeof heading === "string") {
            expect(headings, `${route} heading in built HTML`).toContain(heading);
        } else {
            expect(headings.some((text) => heading.test(text)), `${route} heading in built HTML`).toBe(true);
        }
        if (route === "de/about/help" || route === "de/about/changelog") {
            expect(visibleText(html), `${route} must render its real heading, not the loading screen`).not.toContain(loadingTitle("de"));
        }
    });
});

describe("public locale pages contain no hidden streamed segments", () => {
    it("has no hidden segment marker in any locale page HTML", () => {
        const localePages = htmlFiles.filter((file) => LOCALES.some((locale) => relOut(file).startsWith(`${locale}/`)));
        expect(localePages.length).toBeGreaterThan(0);
        const offenders = localePages.filter((file) => readFileSync(file, "utf8").includes('hidden id="S:')).map(relOut);
        expect(offenders).toEqual([]);
    });
});
