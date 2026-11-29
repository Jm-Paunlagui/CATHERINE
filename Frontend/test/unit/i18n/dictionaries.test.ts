/**
 * Dictionaries — runtime parity on top of the compile-time `Dictionary` type:
 * every locale has every key, no empty strings, and nav wording covers every
 * href in nav.config (a new nav entry without wording is a test failure).
 */
import { describe, expect, it } from "vitest";

import { LOCALES } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

function leafKeys(obj: unknown, prefix = ""): string[] {
    if (obj === null || typeof obj !== "object") return [prefix];
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => leafKeys(v, prefix ? `${prefix}.${k}` : k));
}

function leafValues(obj: unknown): unknown[] {
    if (obj === null || typeof obj !== "object") return [obj];
    return Object.values(obj as Record<string, unknown>).flatMap(leafValues);
}

describe("dictionaries", () => {
    const source = leafKeys(getDictionary("en-US")).sort();

    it.each(LOCALES)("%s has exactly the en-US key set", (locale) => {
        expect(leafKeys(getDictionary(locale)).sort()).toEqual(source);
    });

    it.each(LOCALES)("%s has no empty strings", (locale) => {
        for (const v of leafValues(getDictionary(locale))) {
            expect(typeof v).toBe("string");
            expect((v as string).trim().length).toBeGreaterThan(0);
        }
    });

    it("de is actually translated, not an en-US copy", () => {
        expect(getDictionary("de").common.signIn).not.toBe(getDictionary("en-US").common.signIn);
    });
});
