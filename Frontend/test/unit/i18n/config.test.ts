/** i18n/config — pure locale helpers (URL shape /<locale>/<path>/). */
import { describe, expect, it } from "vitest";

import { canonicalLocale, DEFAULT_LOCALE, isLocale, localizePath, LOCALES, matchLocale, splitLocalePath } from "@/i18n/config";

describe("locale set", () => {
    it("supports exactly en-US, en-PH, de with en-US default", () => {
        expect([...LOCALES]).toEqual(["en-US", "en-PH", "de"]);
        expect(DEFAULT_LOCALE).toBe("en-US");
    });

    it("isLocale is exact and case-sensitive (non-canonical casing must redirect, not render)", () => {
        expect(isLocale("en-US")).toBe(true);
        expect(isLocale("en-us")).toBe(false);
        expect(isLocale("DE")).toBe(false);
        expect(isLocale(undefined)).toBe(false);
    });

    it("canonicalLocale maps casing variants to the canonical tag", () => {
        expect(canonicalLocale("en-us")).toBe("en-US");
        expect(canonicalLocale("EN-PH")).toBe("en-PH");
        expect(canonicalLocale("fr")).toBeNull();
    });
});

describe("matchLocale", () => {
    it.each([
        [["de-AT", "en"], "de"],
        [["en-PH"], "en-PH"],
        [["fil-PH"], "en-PH"],
        [["tl"], "en-PH"],
        [["en-GB"], "en-US"],
        [["fr-FR", "de"], "de"],
        [["ja"], "en-US"],
        [[], "en-US"],
    ])("%j → %s", (prefs, expected) => {
        expect(matchLocale(prefs)).toBe(expected);
    });
});

describe("splitLocalePath", () => {
    it("separates locale from the app path and drops the trailing slash", () => {
        expect(splitLocalePath("/de/system/data-purge/")).toEqual({ locale: "de", path: "/system/data-purge" });
        expect(splitLocalePath("/en-PH/")).toEqual({ locale: "en-PH", path: "/" });
    });

    it("returns locale null for unprefixed and non-canonical paths", () => {
        expect(splitLocalePath("/dashboard")).toEqual({ locale: null, path: "/dashboard" });
        expect(splitLocalePath("/en-us/home/")).toEqual({ locale: null, path: "/en-us/home" });
    });
});

describe("localizePath", () => {
    it("prefixes the locale and adds the export's trailing slash, keeping query and hash", () => {
        expect(localizePath("/dashboard", "de")).toBe("/de/dashboard/");
        expect(localizePath("/about/help?category=x#top", "en-PH")).toBe("/en-PH/about/help/?category=x#top");
        expect(localizePath("/", "en-US")).toBe("/en-US/");
    });

    it("is idempotent on an already-localised path (no /de/de/)", () => {
        expect(localizePath("/de/home/", "en-US")).toBe("/de/home/");
        expect(localizePath(localizePath("/home", "de"), "de")).toBe("/de/home/");
    });
});
