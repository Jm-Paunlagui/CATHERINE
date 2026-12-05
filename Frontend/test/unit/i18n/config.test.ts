/** i18n/config — pure locale helpers (URL shape /<locale>/<path>/). */
import { describe, expect, it } from "vitest";

import { canonicalLocale, DEFAULT_LOCALE, isLocale, localizePath, LOCALES, matchLocale, splitLocalePath } from "@/i18n/config";

describe("locale set", () => {
    it("supports five canonical routes with English as the default", () => {
        expect([...LOCALES]).toEqual(["en", "it", "es", "fr", "de"]);
        expect(DEFAULT_LOCALE).toBe("en");
        for (const locale of LOCALES) expect(isLocale(locale)).toBe(true);
    });

    it("isLocale is exact and case-sensitive (non-canonical casing must redirect, not render)", () => {
        expect(isLocale("en")).toBe(true);
        expect(isLocale("en-us")).toBe(false);
        expect(isLocale("en-US")).toBe(false);
        expect(isLocale("en-PH")).toBe(false);
        expect(isLocale("DE")).toBe(false);
        expect(isLocale(undefined)).toBe(false);
    });

    it("canonicalLocale maps supported casing variants and retired English preferences", () => {
        expect(canonicalLocale("EN")).toBe("en");
        expect(canonicalLocale("en-us")).toBe("en");
        expect(canonicalLocale("EN-PH")).toBe("en");
        expect(canonicalLocale("FR")).toBe("fr");
        expect(canonicalLocale("fr-FR")).toBeNull();
    });
});

describe("matchLocale", () => {
    it.each([
        [["de-AT", "en"], "de"],
        [["it-IT"], "it"],
        [["es-MX"], "es"],
        [["fr-CA"], "fr"],
        [["en-US"], "en"],
        [["en-PH"], "en"],
        [["fil-PH"], "en"],
        [["tl"], "en"],
        [["en-GB"], "en"],
        [["ja", "fr-FR"], "fr"],
        [["ja"], "en"],
        [[], "en"],
    ])("%j → %s", (prefs, expected) => {
        expect(matchLocale(prefs)).toBe(expected);
    });
});

describe("splitLocalePath", () => {
    it("separates locale from the app path and drops the trailing slash", () => {
        expect(splitLocalePath("/de/system/data-purge/")).toEqual({ locale: "de", path: "/system/data-purge" });
        expect(splitLocalePath("/en/")).toEqual({ locale: "en", path: "/" });
    });

    it("returns locale null for unprefixed and non-canonical paths", () => {
        expect(splitLocalePath("/dashboard")).toEqual({ locale: null, path: "/dashboard" });
        expect(splitLocalePath("/en-us/home/")).toEqual({ locale: null, path: "/en-us/home" });
    });
});

describe("localizePath", () => {
    it("prefixes the locale and adds the export's trailing slash, keeping query and hash", () => {
        expect(localizePath("/dashboard", "de")).toBe("/de/dashboard/");
        expect(localizePath("/about/help?category=x#top", "en")).toBe("/en/about/help/?category=x#top");
        expect(localizePath("/", "en")).toBe("/en/");
    });

    it("is idempotent on an already-localised path (no /de/de/)", () => {
        expect(localizePath("/de/home/", "en")).toBe("/de/home/");
        expect(localizePath(localizePath("/home", "de"), "de")).toBe("/de/home/");
    });
});
