/**
 * i18n/metadata — per-page titles, canonical + hreflang alternates, layout template.
 */
import { describe, expect, it } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";
import { buildLocaleLayoutMetadata, buildPageMetadata, formatPageTitle, pageMetadata } from "@/i18n/metadata";

describe("buildPageMetadata", () => {
    it("localizes title, canonical and hreflang set", () => {
        const md = buildPageMetadata("de", "/dashboard");
        expect(md.title).toBe("Dashboard");
        expect(md.alternates?.canonical).toBe("/de/dashboard/");
        expect(md.alternates?.languages).toEqual({
            en: "/en/dashboard/",
            it: "/it/dashboard/",
            es: "/es/dashboard/",
            fr: "/fr/dashboard/",
            de: "/de/dashboard/",
            "x-default": "/en/dashboard/",
        });
    });

    it("uses the German title for the 404 route", () => {
        expect(buildPageMetadata("de", "/page-not-found").title).toBe("Seite nicht gefunden");
    });
});

describe("buildLocaleLayoutMetadata", () => {
    it("sets title default + template and no canonical", () => {
        const md = buildLocaleLayoutMetadata("en");
        expect(md.title).toEqual({ default: "CATHERINE", template: "%s · CATHERINE" });
        expect(md.alternates?.canonical).toBeUndefined();
        expect(md.alternates?.languages).toMatchObject({ "x-default": "/en/" });
    });
});

describe("pageMetadata", () => {
    it("returns {} for an unsupported locale segment", async () => {
        expect(await pageMetadata("/home")({ params: Promise.resolve({ lang: "xx" }) })).toEqual({});
    });

    it("returns the localized page metadata for a supported locale", async () => {
        const md = await pageMetadata("/home")({ params: Promise.resolve({ lang: "de" }) });
        expect(md.title).toBe("Startseite");
    });

    it.each(["it", "es", "fr"] as const)("uses %s page metadata on its route", async (locale) => {
        const md = await pageMetadata("/about/help")({ params: Promise.resolve({ lang: locale }) });
        expect(md.title).toBeDefined();
        expect(md.alternates?.canonical).toBe(`/${locale}/about/help/`);
        expect(md.alternates?.languages).toMatchObject({ en: "/en/about/help/", "x-default": "/en/about/help/" });
    });
});

describe("formatPageTitle", () => {
    it("joins page and site title", () => {
        expect(formatPageTitle(getDictionary("de"), "/home")).toBe("Startseite · CATHERINE");
    });
});
