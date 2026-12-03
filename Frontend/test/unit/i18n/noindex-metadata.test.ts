/**
 * Error, logout and protected-shell routes are noindex/nofollow via buildPageMetadata (G2 Low, E1 Low).
 */
import { describe, expect, it } from "vitest";

import { LOCALES } from "@/i18n/config";
import { buildPageMetadata, NOINDEX_ROUTES, pageMetadata, PROTECTED_ROUTES, type PageRoute } from "@/i18n/metadata";

const ERROR_ROUTES = ["/bad-request", "/unauthorized", "/page-not-found", "/login-timeout", "/invalid-token", "/too-many-requests", "/service-is-currently-unavailable", "/signature-mismatch", "/user/logout"] as const;
const PROTECTED = ["/dashboard", "/auth/change-password", "/support/dev-docs", "/support/architecture", "/support/runtime", "/system/admin-management", "/system/data-integrity", "/system/data-purge", "/system/logging-and-observability"] as const;
const ROUTES = [...ERROR_ROUTES, ...PROTECTED];

// Every page.tsx under a protected route group, as a locale-free route.
const protectedPageFiles = Object.keys(import.meta.glob("/src/app/**/page.tsx")).filter((file) => /^\/src\/app\/\[lang\]\/\((?:authenticated|admin|super-admin)\)\//.test(file));
const protectedRoutesFromTree = protectedPageFiles.map((file) => "/" + file.split("/").slice(5, -1).join("/"));

describe("noindex routes", () => {
    it("NOINDEX_ROUTES is exactly the error routes, logout, and protected shells", () => {
        expect([...NOINDEX_ROUTES].sort()).toEqual([...ROUTES].sort());
    });

    it("every page in a protected route group is a protected noindex route", () => {
        expect(protectedRoutesFromTree.length).toBeGreaterThan(0);
        expect([...PROTECTED_ROUTES].sort()).toEqual([...protectedRoutesFromTree].sort());
    });

    it.each(ROUTES.flatMap((r) => LOCALES.map((l) => [r, l] as const)))("%s (%s) has robots index:false follow:false", (route, lang) => {
        expect(buildPageMetadata(lang, route as PageRoute).robots).toEqual({ index: false, follow: false });
    });

    it("regular pages carry no robots override", () => {
        expect(buildPageMetadata("de", "/about/help").robots).toBeUndefined();
        expect(buildPageMetadata("en-US", "/home").robots).toBeUndefined();
    });

    it("pageMetadata() wires it through generateMetadata", async () => {
        const md = await pageMetadata("/unauthorized")({ params: Promise.resolve({ lang: "de" }) });
        expect(md.robots).toEqual({ index: false, follow: false });
    });
});
