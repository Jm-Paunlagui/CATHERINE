/**
 * verify-export.ts — post-build step for the static export (runs after `next build`).
 *
 * Replaces the Vite `csp-web-config` + `exceljs-no-eval` plugins:
 *
 * 1. CSP script hashes. Next's App Router export emits INLINE <script> tags
 *    (RSC flight payload + bootstrap). The IIS CSP is `script-src 'self'` with
 *    no 'unsafe-inline', so without this step every page renders blank. Each
 *    page's inline scripts are SHA-256 hashed and written into a per-page
 *    <location> block in out/Web.config. Per page, not site-wide: ~90 pages ×
 *    ~7 scripts would blow past safe response-header sizes in one header.
 *    The root page and 404.html hashes go into the site-wide header, because
 *    404.html is served as a static error file at arbitrary paths. They are ALSO merged
 *    into every per-page <location> policy: a <location path="de"> is inherited
 *    by /de/<missing>/, where IIS serves 404.html, and that location's `remove`
 *    drops the site-wide CSP, so the 404 page's own scripts would be blocked.
 *
 * 2. __CSP_CONNECT_SRC__ → the API origin next.config.ts resolved during `next build`
 *    (build/.csp-origin.json, see csp-origin.ts). NOT process.env: this Bun process
 *    loads `.env` but never `.env.production`, so env would give the dev origin.
 *
 * 3. Fails the build if exceljs' regenerator `Function("r", ...)` call survived
 *    into any chunk (it throws EvalError under the CSP). Do NOT add 'unsafe-eval'.
 *
 * 4. Flattens nested RSC segment filenames so Windows exports serve Next Link prefetches.
 *
 * Do not hand-edit hashes into public/Web.config — they change every build.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import { consumeCspOriginArtefact } from "./csp-origin";

const OUT = path.resolve(import.meta.dirname, "..", "out");
const WEB_CONFIG = path.join(OUT, "Web.config");
const CSP_HEADER = "Content-Security-Policy";
const HEADER_WARN_BYTES = 8 * 1024;
const MARKER = "<!-- __CSP_PAGE_LOCATIONS__ -->";

const INLINE_SCRIPT_RE = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
const EXCELJS_EVAL_RE = /Function\(\s*(["'`])r\1\s*,\s*(["'`])regeneratorRuntime\s*=\s*r\2\s*\)/;

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = path.join(dir, e.name);
        return e.isDirectory() ? walk(full) : [full];
    });
}

function fail(message: string): never {
    console.error(`\n✗ verify-export: ${message}\n`);
    process.exit(1);
}

function inlineScriptHashes(html: string): string[] {
    const hashes = new Set<string>();
    for (const m of html.matchAll(INLINE_SCRIPT_RE)) {
        const body = m[1] ?? "";
        if (body.length === 0) continue;
        hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
    }
    return [...hashes];
}

function apiOrigin(): string {
    const result = consumeCspOriginArtefact();
    if (!result.ok) fail(`CSP connect-src origin unavailable: ${result.reason}.`);
    return result.origin;
}

function xmlAttr(value: string): string {
    return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// ── 3. exceljs eval guard ─────────────────────────────────────────────────────
const chunks = walk(path.join(OUT, "_next")).filter((f) => f.endsWith(".js"));
const leaked = chunks.filter((f) => EXCELJS_EVAL_RE.test(readFileSync(f, "utf8")));
if (leaked.length > 0) {
    fail(`exceljs regenerator Function() call survived into ${leaked.map((f) => path.relative(OUT, f)).join(", ")}. It throws EvalError under script-src 'self'. Update build/exceljs-no-eval-loader.cjs — never add 'unsafe-eval'.`);
}

// ── 1 + 2. CSP ────────────────────────────────────────────────────────────────
let xml: string;
try {
    xml = readFileSync(WEB_CONFIG, "utf8");
} catch {
    fail(`${WEB_CONFIG} not found. public/Web.config is the source of the IIS config (redirects, MIME maps, security headers).`);
}

const baseMatch = new RegExp(`<add name="${CSP_HEADER}" value="([^"]*)"\\s*/>`).exec(xml);
if (!baseMatch?.[1]?.includes("__CSP_CONNECT_SRC__")) {
    fail("CSP header with the __CSP_CONNECT_SRC__ placeholder not found in Web.config. Restore it in public/Web.config.");
}
if (!xml.includes(MARKER)) fail(`${MARKER} marker missing from public/Web.config.`);

const basePolicy = baseMatch[1].replaceAll("__CSP_CONNECT_SRC__", apiOrigin());
const withHashes = (policy: string, hashes: string[]): string => (hashes.length ? policy.replace(/script-src 'self'/, `script-src 'self' ${hashes.join(" ")}`) : policy);

const exportedFiles = walk(OUT);
const pages = exportedFiles.filter((f) => f.endsWith(".html"));
const isSiteWidePage = (rel: string): boolean => rel === "index.html" || rel === "404.html" || rel.startsWith("_not-found/") || rel.startsWith("404/");

// Pass 1: hash every page. Pass 2 needs the site-wide set to build each location.
const scanned = pages.map((file) => {
    const rel = path.relative(OUT, file).split(path.sep).join("/");
    return { rel, hashes: inlineScriptHashes(readFileSync(file, "utf8")), siteWide: isSiteWidePage(rel) };
});
const siteWide = [...new Set(scanned.filter((p) => p.siteWide).flatMap((p) => p.hashes))];
const locations: string[] = [];
let largest = 0;

for (const { rel, hashes, siteWide: isSiteWide } of scanned) {
    if (isSiteWide) continue;
    const locationPath = rel.replace(/\/?index\.html$/, "");
    const policy = withHashes(basePolicy, [...new Set([...hashes, ...siteWide])]);
    largest = Math.max(largest, policy.length);
    locations.push(`  <location path="${xmlAttr(locationPath)}">\n` + `    <system.webServer>\n      <httpProtocol>\n        <customHeaders>\n` + `          <remove name="${CSP_HEADER}" />\n          <add name="${CSP_HEADER}" value="${xmlAttr(policy)}" />\n` + `        </customHeaders>\n      </httpProtocol>\n    </system.webServer>\n  </location>`);
}

const sitePolicy = withHashes(basePolicy, siteWide);
largest = Math.max(largest, sitePolicy.length);

let flattenedSegments = 0;
for (const file of exportedFiles) {
    if (!file.endsWith(".txt")) continue;
    const parts = path.relative(OUT, file).split(path.sep);
    const segmentStart = parts.findIndex((part) => part.startsWith("__next."));
    if (segmentStart < 0 || segmentStart === parts.length - 1) continue;

    // Next 16.4.6 flattens "/" but not "\" in its exporter; the browser always requests dots.
    const flat = path.join(OUT, ...parts.slice(0, segmentStart), parts.slice(segmentStart).join("."));
    if (existsSync(flat)) fail(`RSC segment filename collision at ${path.relative(OUT, flat)}.`);
    renameSync(file, flat);
    flattenedSegments++;
}

xml = xml.replace(baseMatch[0], `<add name="${CSP_HEADER}" value="${xmlAttr(sitePolicy)}" />`).replace(MARKER, locations.join("\n"));
writeFileSync(WEB_CONFIG, xml, "utf8");

if (largest > HEADER_WARN_BYTES) console.warn(`⚠ verify-export: largest CSP header is ${largest} bytes (> ${HEADER_WARN_BYTES}). Some proxies cap header size.`);
console.log(`✓ verify-export: ${pages.length} pages hashed, ${locations.length} per-page CSP locations, largest header ${largest} B, exceljs eval-free (${chunks.length} chunks), ${flattenedSegments} RSC segment filenames flattened.`);
