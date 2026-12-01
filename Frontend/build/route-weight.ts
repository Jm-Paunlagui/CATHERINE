/**
 * route-weight.ts — per-route first-load weight of the static export (out/).
 *
 * Measures, for each public route (plus a protected "dashboard" control row):
 *  - unique <script src> chunks, raw bytes and gzip bytes (each chunk counted once per route)
 *  - jsGzipModern: jsGzip minus <script noModule> chunks (legacy polyfills modern browsers never fetch)
 *  - inline <script> bodies (RSC flight payload + bootstrap) count and bytes
 *  - index.html bytes and the route's own *.txt RSC files
 *
 * Pure node/bun (no process.env, like csp-origin.ts) so it is unit-testable.
 * CLI: bun build/route-weight.ts [--out <dir=out>] [--locale <en-US>] [--json <file>]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

export const PUBLIC_ROUTES: readonly string[] = [
    "home",
    "about/getting-started",
    "about/database-connection",
    "about/mira-orm",
    "about/money",
    "about/cors-setup",
    "about/help",
    "about/changelog",
    "auth",
    "user/logout",
    "bad-request",
    "unauthorized",
    "page-not-found",
    "login-timeout",
    "invalid-token",
    "too-many-requests",
    "service-is-currently-unavailable",
    "signature-mismatch",
];

/** Protected control row: its client JS must never leak into the public shells. */
export const CONTROL_ROUTE = "dashboard";

export interface RouteWeight {
    locale: string;
    route: string;
    scripts: number;
    jsRaw: number;
    jsGzip: number;
    /** jsGzip excluding chunks referenced only by `<script noModule>` (skipped by module-capable browsers). */
    jsGzipModern: number;
    inlineScripts: number;
    inlineBytes: number;
    htmlBytes: number;
    rscTxtBytes: number;
}

const INLINE_SCRIPT_RE = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
const SCRIPT_TAG_RE = /<script\b([^>]*)>/gi;
const SRC_ATTR_RE = /\bsrc="([^"]+)"/;
const NOMODULE_ATTR_RE = /\bnomodule\b/i;

/** Measure one route of an export. O(total bytes of the route's HTML + its unique chunks). */
export function measureRoute(outDir: string, locale: string, route: string): RouteWeight {
    const routeDir = path.join(outDir, locale, route);
    const html = readFileSync(path.join(routeDir, "index.html"), "utf8");

    const srcs = new Set<string>();
    // A chunk counts as modern if ANY tag loads it without noModule.
    const modernSrcs = new Set<string>();
    for (const m of html.matchAll(SCRIPT_TAG_RE)) {
        const attrs = m[1] ?? "";
        const src = (SRC_ATTR_RE.exec(attrs)?.[1] ?? "").split("?")[0] ?? "";
        if (!src) continue;
        srcs.add(src);
        if (!NOMODULE_ATTR_RE.test(attrs)) modernSrcs.add(src);
    }
    let jsRaw = 0;
    let jsGzip = 0;
    let jsGzipModern = 0;
    for (const src of srcs) {
        const file = path.join(outDir, src.replace(/^\//, ""));
        if (!existsSync(file)) throw new Error(`route-weight: ${src} missing — out/ is stale, run bun run build`);
        const buf = readFileSync(file);
        jsRaw += buf.length;
        const gz = gzipSync(buf).length;
        jsGzip += gz;
        if (modernSrcs.has(src)) jsGzipModern += gz;
    }

    let inlineScripts = 0;
    let inlineBytes = 0;
    for (const m of html.matchAll(INLINE_SCRIPT_RE)) {
        const body = m[1] ?? "";
        if (body.length === 0) continue;
        inlineScripts += 1;
        inlineBytes += Buffer.byteLength(body, "utf8");
    }

    let rscTxtBytes = 0;
    for (const e of readdirSync(routeDir, { withFileTypes: true })) {
        if (e.isFile() && e.name.endsWith(".txt")) rscTxtBytes += statSync(path.join(routeDir, e.name)).size;
    }

    return { locale, route, scripts: srcs.size, jsRaw, jsGzip, jsGzipModern, inlineScripts, inlineBytes, htmlBytes: Buffer.byteLength(html, "utf8"), rscTxtBytes };
}

export function measureAll(outDir: string, locale: string): RouteWeight[] {
    return [...PUBLIC_ROUTES, CONTROL_ROUTE].map((r) => measureRoute(outDir, locale, r));
}

export function toMarkdownTable(rows: readonly RouteWeight[]): string {
    const head = "| route | scripts | jsRaw | jsGzip | jsGzipModern | inline# | inlineB | htmlB | rscTxtB |\n|---|--:|--:|--:|--:|--:|--:|--:|--:|";
    const body = rows.map((r) => `| ${r.route === CONTROL_ROUTE ? "dashboard (protected control)" : r.route} | ${r.scripts} | ${r.jsRaw} | ${r.jsGzip} | ${r.jsGzipModern} | ${r.inlineScripts} | ${r.inlineBytes} | ${r.htmlBytes} | ${r.rscTxtBytes} |`);
    return [head, ...body].join("\n");
}

function arg(argv: readonly string[], name: string, fallback: string): string {
    const i = argv.indexOf(name);
    return i >= 0 && argv[i + 1] ? (argv[i + 1] as string) : fallback;
}

function main(argv: readonly string[]): void {
    const outDir = path.resolve(arg(argv, "--out", "out"));
    const locale = arg(argv, "--locale", "en-US");
    const jsonFile = arg(argv, "--json", "");
    const rows = measureAll(outDir, locale);
    console.log(toMarkdownTable(rows));
    if (jsonFile) {
        const target = path.resolve(jsonFile);
        mkdirSync(path.dirname(target), { recursive: true });
        writeFileSync(target, `${JSON.stringify(rows, null, 2)}\n`);
        console.log(`\nwrote ${target}`);
    }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(path.resolve(entry)).href) {
    try {
        main(process.argv.slice(2));
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        process.exit(1);
    }
}
