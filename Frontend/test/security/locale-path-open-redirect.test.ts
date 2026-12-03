/**
 * Security — locale prefixing must never turn an attacker-shaped href into an
 * off-origin navigation (CWE-601 open redirect) or a script URL (CWE-79).
 * localizePath only touches root-relative paths; everything else passes through
 * unchanged so the caller's own sanitisation (returnTo.sanitizeReturnTo) decides.
 */
import { describe, expect, it } from "vitest";

import { localizePath } from "@/i18n/config";

describe("localizePath — open-redirect invariants", () => {
    it.each(["//evil.com", "//evil.com/de/home", "https://evil.com/x", "javascript:alert(1)", "#frag", "mailto:a@b.c"])("leaves %s untouched (never prefixes it into a same-origin-looking path)", (href) => {
        expect(localizePath(href, "de")).toBe(href);
    });

    it("a prefixed result is always root-relative and same-origin", () => {
        for (const p of ["/x", "/a/b?c=1", "/"]) {
            const out = localizePath(p, "en-PH");
            expect(out.startsWith("/en-PH/")).toBe(true);
            expect(out.startsWith("//")).toBe(false);
        }
    });

    it("cannot be smuggled through a backslash or encoded double slash", () => {
        expect(localizePath("/\\evil.com", "de")).toBe("/de/\\evil.com/");
        expect(new URL(localizePath("/\\evil.com", "de"), "https://app.local").origin).toBe("https://app.local");
        expect(new URL(localizePath("/%2F%2Fevil.com", "de"), "https://app.local").origin).toBe("https://app.local");
    });
});
