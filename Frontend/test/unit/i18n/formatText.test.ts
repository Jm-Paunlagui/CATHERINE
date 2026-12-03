/**
 * i18n/format — {token} replacement; never produces markup.
 */
import { describe, expect, it } from "vitest";

import { formatText } from "@/i18n/format";

describe("formatText", () => {
    it("replaces tokens, including repeats and numbers", () => {
        expect(formatText("{count} result for “{query}” ({count})", { count: 3, query: "csrf" })).toBe("3 result for “csrf” (3)");
    });

    it("leaves unknown tokens as is", () => {
        expect(formatText("Hello {name}, {missing}", { name: "Ada" })).toBe("Hello Ada, {missing}");
    });

    it("does not resolve inherited keys", () => {
        expect(formatText("{toString} {constructor}", {})).toBe("{toString} {constructor}");
    });

    it("passes markup-like values through as text (no parsing)", () => {
        expect(formatText("q={query}", { query: "<img onerror=x>" })).toBe("q=<img onerror=x>");
    });

    it("returns templates without tokens unchanged", () => {
        expect(formatText("plain {not a token}", { a: 1 })).toBe("plain {not a token}");
    });
});
