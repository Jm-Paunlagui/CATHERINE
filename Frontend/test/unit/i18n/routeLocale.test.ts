/**
 * i18n/server — routeLocale validates the [lang] segment (CWE-20); unknown → notFound().
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
    notFound: () => {
        throw new Error("NEXT_NOT_FOUND");
    },
}));

import { routeLocale } from "@/i18n/server";

describe("routeLocale", () => {
    it.each(["en", "it", "es", "fr", "de"])("resolves %s", async (lang) => {
        await expect(routeLocale(Promise.resolve({ lang }))).resolves.toBe(lang);
    });

    it.each(["xx", "en-us", "", "../etc"])("rejects %j via notFound()", async (lang) => {
        await expect(routeLocale(Promise.resolve({ lang }))).rejects.toThrow("NEXT_NOT_FOUND");
    });
});
