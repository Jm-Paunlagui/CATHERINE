import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const WEB_CONFIG = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../public/Web.config"), "utf8");

function ruleBlock(name: string): string {
    const start = WEB_CONFIG.indexOf(`<rule name="${name}"`);
    if (start === -1) throw new Error(`Missing IIS rule: ${name}`);
    const end = WEB_CONFIG.indexOf("</rule>", start);
    if (end === -1) throw new Error(`Unclosed IIS rule: ${name}`);
    return WEB_CONFIG.slice(start, end + "</rule>".length);
}

describe("IIS locale redirects", () => {
    it.each(["de", "it", "es", "fr"] as const)("negotiates the %s root before the English fallback", (locale) => {
        const rule = ruleBlock(`Root to ${locale}`);
        expect(rule).toContain(`url="/${locale}/home/"`);
        expect(rule).toContain('redirectType="Found"');
        expect(WEB_CONFIG.indexOf(rule)).toBeLessThan(WEB_CONFIG.indexOf(ruleBlock("Root to en")));
    });

    it.each(["en-US", "en-PH"] as const)("permanently redirects retired /%s paths to /en/ and preserves suffix/query", (legacyLocale) => {
        const rule = ruleBlock(`Retired ${legacyLocale} to en`);
        expect(rule).toContain(`url="^${legacyLocale}(?:/(.*))?$"`);
        expect(rule).toContain('url="/en/{R:1}"');
        expect(rule).toContain('redirectType="Permanent"');
        expect(rule).toContain('appendQueryString="true"');
        expect(WEB_CONFIG.indexOf(rule)).toBeLessThan(WEB_CONFIG.indexOf(ruleBlock("Legacy path to de")));
    });

    it("keeps all supported and retired locale prefixes out of legacy-path negotiation", () => {
        expect(ruleBlock("Legacy path to en")).toContain("en|it|es|fr|de|en-US|en-PH|_next");
    });
});
