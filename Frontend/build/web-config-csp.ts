/**
 * web-config-csp.ts — builds out/Web.config's CSP from the exported HTML pages.
 * Pure (no file system), so the size and hash rules are unit-testable;
 * verify-export.ts does the reading and writing.
 */
import { createHash } from "node:crypto";

export const CSP_HEADER = "Content-Security-Policy";
export const PAGE_LOCATIONS_MARKER = "<!-- __CSP_PAGE_LOCATIONS__ -->";
/** IIS default `maxWebConfigFileSizeInKB` (250). Above it every request fails with 500.19 (0x80070032). */
export const WEB_CONFIG_MAX_BYTES = 250 * 1024;

const INLINE_SCRIPT_RE = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;

export interface ExportedPage {
    /** Path relative to out/, forward slashes (e.g. "en/home/index.html"). */
    rel: string;
    html: string;
}

export interface WebConfigResult {
    xml: string;
    locationCount: number;
    largestHeader: number;
}

export function inlineScriptHashes(html: string): string[] {
    const hashes = new Set<string>();
    for (const m of html.matchAll(INLINE_SCRIPT_RE)) {
        const body = m[1] ?? "";
        if (body.length === 0) continue;
        hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
    }
    return [...hashes];
}

function xmlAttr(value: string): string {
    return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function webConfigSizeError(xml: string): string | null {
    const bytes = Buffer.byteLength(xml, "utf8");
    if (bytes <= WEB_CONFIG_MAX_BYTES) return null;
    return `out/Web.config is ${bytes} bytes, over the IIS default limit of ${WEB_CONFIG_MAX_BYTES} (250 KB). IIS would answer every request with 500.19 (0x80070032). Shrink the per-page CSP locations in build/web-config-csp.ts; do not raise the server limit.`;
}

const isSiteWidePage = (rel: string): boolean => rel === "index.html" || isNotFoundPage(rel);
const isNotFoundPage = (rel: string): boolean => rel === "404.html" || rel.startsWith("_not-found/") || rel.startsWith("404/");

/** Comments and indentation are ~5% of the file; IIS ignores both. Attribute values are single-line, so line trimming cannot touch them. */
function compactXml(xml: string): string {
    return xml
        .replace(/<!--[\s\S]*?-->/g, "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .join("\n");
}

/** Throws with an operator-facing message when public/Web.config lacks the CSP placeholder or marker. */
export function buildCspWebConfig(sourceXml: string, pages: ExportedPage[], apiOrigin: string): WebConfigResult {
    const baseMatch = new RegExp(`<add name="${CSP_HEADER}" value="([^"]*)"\\s*/>`).exec(sourceXml);
    if (!baseMatch?.[1]?.includes("__CSP_CONNECT_SRC__")) {
        throw new Error("CSP header with the __CSP_CONNECT_SRC__ placeholder not found in Web.config. Restore it in public/Web.config.");
    }
    if (!sourceXml.includes(PAGE_LOCATIONS_MARKER)) throw new Error(`${PAGE_LOCATIONS_MARKER} marker missing from public/Web.config.`);

    const basePolicy = baseMatch[1].replaceAll("__CSP_CONNECT_SRC__", apiOrigin);
    const withHashes = (policy: string, hashes: string[]): string => (hashes.length ? policy.replace(/script-src 'self'/, `script-src 'self' ${hashes.join(" ")}`) : policy);

    const scanned = pages.map(({ rel, html }) => ({ rel, hashes: inlineScriptHashes(html), siteWide: isSiteWidePage(rel) }));
    const siteWide = [...new Set(scanned.filter((p) => p.siteWide).flatMap((p) => p.hashes))];
    // A <location path="de/x"> also covers /de/x/<missing>/, where IIS serves 404.html,
    // and its `remove` drops the site-wide CSP, so each page policy needs the 404 hashes.
    // The root page is only ever served at "/", outside every location: its hashes stay site-wide.
    const notFound = [...new Set(scanned.filter((p) => isNotFoundPage(p.rel)).flatMap((p) => p.hashes))];
    const locations: string[] = [];
    let largest = 0;

    for (const { rel, hashes, siteWide: isSiteWide } of scanned) {
        if (isSiteWide) continue;
        const locationPath = rel.replace(/\/?index\.html$/, "");
        const policy = withHashes(basePolicy, [...new Set([...hashes, ...notFound])]);
        largest = Math.max(largest, policy.length);
        locations.push(`  <location path="${xmlAttr(locationPath)}">\n` + `    <system.webServer>\n      <httpProtocol>\n        <customHeaders>\n` + `          <remove name="${CSP_HEADER}" />\n          <add name="${CSP_HEADER}" value="${xmlAttr(policy)}" />\n` + `        </customHeaders>\n      </httpProtocol>\n    </system.webServer>\n  </location>`);
    }

    const sitePolicy = withHashes(basePolicy, siteWide);
    largest = Math.max(largest, sitePolicy.length);

    const xml = compactXml(sourceXml.replace(baseMatch[0], `<add name="${CSP_HEADER}" value="${xmlAttr(sitePolicy)}" />`).replace(PAGE_LOCATIONS_MARKER, locations.join("\n")));
    return { xml, locationCount: locations.length, largestHeader: largest };
}
