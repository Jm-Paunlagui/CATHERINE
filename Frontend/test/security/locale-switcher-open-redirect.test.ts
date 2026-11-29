/**
 * Security — "/de//evil.com/" and backslash variants must never become an off-origin
 * LocaleSwitcher href (CWE-601).
 */
import { describe, expect, it } from "vitest";

import { LOCALES, localizePath, splitLocalePath } from "@/i18n/config";
import { hrefForLocale } from "@/components/ui/LocaleSwitcher";

const BASE = "https://app.local";
const HOSTILE = ["/de//evil.com/", "/de///evil.com", "/de/\\evil.com", "/de/\\\\evil.com/", "/de//\\evil.com", "//evil.com", "/\\evil.com", "/en-US//evil.com/x?y=1"];

describe("open redirect via locale switcher", () => {
    it("splitLocalePath collapses leading slashes after the locale", () => {
        expect(splitLocalePath("/de//evil.com/")).toEqual({ locale: "de", path: "/evil.com" });
        expect(splitLocalePath("/de/\\evil.com")).toEqual({ locale: "de", path: "/evil.com" });
    });

    it.each(HOSTILE)("hrefForLocale from pathname %s stays same-origin for every locale", (hostile) => {
        const { path } = splitLocalePath(hostile);
        for (const locale of LOCALES) {
            for (const input of [path, hostile]) {
                const href = hrefForLocale(input, "", locale);
                expect(href.startsWith("/")).toBe(true);
                expect(href.startsWith("//")).toBe(false);
                expect(new URL(href, BASE).origin).toBe(BASE);
            }
            // The split (locale-free) path always lands under the target locale.
            expect(hrefForLocale(path, "", locale).startsWith(`/${locale}/`)).toBe(true);
        }
    });

    // Bare "//host" is passed through by design (existing contract); the locale-prefixed shapes must be safe.
    it.each(HOSTILE.filter((h) => !h.startsWith("//")))("localizePath(%s) never resolves off-origin", (hostile) => {
        for (const locale of LOCALES) expect(new URL(localizePath(hostile, locale), BASE).origin).toBe(BASE);
    });

    it("a normal path still round-trips", () => {
        expect(hrefForLocale("/about/help", "?category=x", "de")).toBe("/de/about/help/?category=x");
        expect(hrefForLocale("/", "", "en-PH")).toBe("/en-PH/");
    });
});
