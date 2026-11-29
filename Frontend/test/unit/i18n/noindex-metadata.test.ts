/**
 * Error + logout routes are noindex/nofollow via buildPageMetadata (G2 Low).
 */
import { describe, expect, it } from "vitest";

import { LOCALES } from "@/i18n/config";
import { buildPageMetadata, NOINDEX_ROUTES, pageMetadata, type PageRoute } from "@/i18n/metadata";

const ROUTES = ["/bad-request", "/unauthorized", "/page-not-found", "/login-timeout", "/invalid-token", "/too-many-requests", "/service-is-currently-unavailable", "/signature-mismatch", "/user/logout"] as const;

describe("noindex routes", () => {
    it("NOINDEX_ROUTES is exactly the error routes plus logout", () => {
        expect([...NOINDEX_ROUTES].sort()).toEqual([...ROUTES].sort());
    });

    it.each(ROUTES.flatMap((r) => LOCALES.map((l) => [r, l] as const)))("%s (%s) has robots index:false follow:false", (route, lang) => {
        expect(buildPageMetadata(lang, route as PageRoute).robots).toEqual({ index: false, follow: false });
    });

    it("regular pages carry no robots override", () => {
        expect(buildPageMetadata("de", "/dashboard").robots).toBeUndefined();
        expect(buildPageMetadata("en-US", "/home").robots).toBeUndefined();
    });

    it("pageMetadata() wires it through generateMetadata", async () => {
        const md = await pageMetadata("/unauthorized")({ params: Promise.resolve({ lang: "de" }) });
        expect(md.robots).toEqual({ index: false, follow: false });
    });
});
