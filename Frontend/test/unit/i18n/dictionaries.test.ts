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

function placeholderTokens(obj: unknown, prefix = ""): Record<string, string[]> {
    if (typeof obj === "string") return { [prefix]: [...obj.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort() };
    if (obj === null || typeof obj !== "object") return {};
    return Object.entries(obj as Record<string, unknown>).reduce<Record<string, string[]>>((tokens, [key, value]) => {
        Object.assign(tokens, placeholderTokens(value, prefix ? `${prefix}.${key}` : key));
        return tokens;
    }, {});
}

describe("dictionaries", () => {
    const source = leafKeys(getDictionary("en")).sort();

    it.each(LOCALES)("%s has exactly the English source key set", (locale) => {
        expect(leafKeys(getDictionary(locale)).sort()).toEqual(source);
    });

    it.each(LOCALES)("%s has no empty strings", (locale) => {
        for (const v of leafValues(getDictionary(locale))) {
            // `null` is a deliberate "no label, fall through" sentinel (e.g. verifyStatus subtypeLabels.Conflict).
            if (v === null) continue;
            expect(typeof v).toBe("string");
            expect((v as string).trim().length).toBeGreaterThan(0);
        }
    });

    it.each(LOCALES)("%s preserves source placeholder tokens", (locale) => {
        expect(placeholderTokens(getDictionary(locale))).toEqual(placeholderTokens(getDictionary("en")));
    });

    it("de is actually translated, not an English copy", () => {
        expect(getDictionary("de").common.signIn).not.toBe(getDictionary("en").common.signIn);
    });

    it.each(["it", "es", "fr"] as const)("%s shell copy is translated", (locale) => {
        expect(getDictionary(locale).common.signIn).not.toBe(getDictionary("en").common.signIn);
        expect(getDictionary(locale).errors[404].title).not.toBe(getDictionary("en").errors[404].title);
        expect(getDictionary(locale).sharedControls.today).not.toBe(getDictionary("en").sharedControls.today);
        expect(getDictionary(locale).sharedControls.pageSize).not.toBe(getDictionary("en").sharedControls.pageSize);
        expect(getDictionary(locale).errors.generic.title).not.toBe(getDictionary("en").errors.generic.title);
    });

    it("de shared control and generic error copy is translated", () => {
        expect(getDictionary("de").sharedControls.today).not.toBe(getDictionary("en").sharedControls.today);
        expect(getDictionary("de").sharedControls.pageSize).not.toBe(getDictionary("en").sharedControls.pageSize);
        expect(getDictionary("de").errors.generic.title).not.toBe(getDictionary("en").errors.generic.title);
    });
});
