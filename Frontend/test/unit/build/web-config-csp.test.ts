/**
 * build/web-config-csp — out/Web.config must stay under IIS's default 250 KB
 * web.config limit. Over it, IIS answers every request with 500.19 (0x80070032);
 * that took the 1.0.0-dev.65 deploy down.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { buildCspWebConfig, inlineScriptHashes, webConfigSizeError, WEB_CONFIG_MAX_BYTES } from "../../../build/web-config-csp";

const SOURCE = readFileSync(path.resolve(import.meta.dirname, "../../../public/Web.config"), "utf8");
const ORIGIN = "https://cbweb001v.automotive-wan.com:2108";
const LOCALES = ["en", "it", "es", "fr", "de"];

const scripts = (tag: string, n: number): string => Array.from({ length: n }, (_, i) => `<script>self.__next_f.push([1,"${tag}-${i}"])</script>`).join("");
const html = (body: string): string => `<!DOCTYPE html><html><head><script src="/_next/static/chunks/main.js"></script></head><body>${body}</body></html>`;

// Mirrors the 1.0.0-dev.65 export: 8 root scripts, 17 on the 404 pages (2 shared
// with root), and 110 localized pages with 12 inline scripts each.
const shared = scripts("shared", 2);
const ROOT = html(shared + scripts("root", 6));
const NOT_FOUND = html(shared + scripts("404", 15));
const PAGES = [
    { rel: "index.html", html: ROOT },
    { rel: "404.html", html: NOT_FOUND },
    { rel: "404/index.html", html: NOT_FOUND },
    { rel: "_not-found/index.html", html: NOT_FOUND },
    ...Array.from({ length: 110 }, (_, i) => ({ rel: `${LOCALES[i % 5]}/system/logs-management/section-${i}/index.html`, html: html(scripts(`page-${i}`, 12)) })),
];

const locationPolicy = (xml: string, locationPath: string): string => {
    const m = new RegExp(`<location path="${locationPath}">[\\s\\S]*?<add name="Content-Security-Policy" value="([^"]*)"`).exec(xml);
    if (!m?.[1]) throw new Error(`no CSP location for ${locationPath}`);
    return m[1];
};
const sitePolicy = (xml: string): string => /<system\.webServer>[\s\S]*?<add name="Content-Security-Policy" value="([^"]*)"/.exec(xml)?.[1] ?? "";

describe("buildCspWebConfig", () => {
    const { xml, locationCount } = buildCspWebConfig(SOURCE, PAGES, ORIGIN);
    const rootOnly = inlineScriptHashes(ROOT).filter((h) => !inlineScriptHashes(NOT_FOUND).includes(h));

    it("stays under the IIS web.config size limit for a production-sized export", () => {
        expect(locationCount).toBe(110);
        expect(Buffer.byteLength(xml, "utf8")).toBeLessThanOrEqual(WEB_CONFIG_MAX_BYTES);
    });

    it("per-page policies carry the page's own and the 404 hashes, but not root-only hashes", () => {
        const policy = locationPolicy(xml, "en/system/logs-management/section-0");
        for (const h of inlineScriptHashes(PAGES[4]!.html)) expect(policy).toContain(h);
        for (const h of inlineScriptHashes(NOT_FOUND)) expect(policy).toContain(h);
        for (const h of rootOnly) expect(policy).not.toContain(h);
    });

    it("the site-wide policy keeps both the root and the 404 hashes", () => {
        const policy = sitePolicy(xml);
        for (const h of [...inlineScriptHashes(ROOT), ...inlineScriptHashes(NOT_FOUND)]) expect(policy).toContain(h);
        expect(policy).toContain(`connect-src 'self' ${ORIGIN};`);
    });

    it("drops comments and indentation, keeping the XML declaration first", () => {
        expect(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
        expect(xml).not.toContain("<!--");
        expect(xml).not.toMatch(/\n[ \t]+</);
        expect(xml).toContain('<rule name="Root to de" stopProcessing="true">');
    });
});

describe("webConfigSizeError", () => {
    it("is null at the limit and names the size and the 500.19 risk above it", () => {
        expect(webConfigSizeError("x".repeat(WEB_CONFIG_MAX_BYTES))).toBeNull();
        const msg = webConfigSizeError("x".repeat(WEB_CONFIG_MAX_BYTES + 1));
        expect(msg).toContain(String(WEB_CONFIG_MAX_BYTES + 1));
        expect(msg).toContain("500.19");
    });

    it("counts UTF-8 bytes, not characters", () => {
        expect(webConfigSizeError("é".repeat(WEB_CONFIG_MAX_BYTES / 2 + 1))).not.toBeNull();
    });
});
