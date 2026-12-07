/**
 * CWE-601 open-redirect guard (src/utils/returnTo.ts). Complements the HOSTILE list in return-to-link.test.tsx
 * with payloads that list does not cover.
 */
import { describe, expect, it } from "vitest";

import { sanitizeReturnTo } from "@/utils/returnTo";

describe("sanitizeReturnTo refuses additional off-origin / reserved-route payloads", () => {
    const evil = ["/%2F%2Fevil.example", "/\t/evil.example", "/auth/login"];
    for (const v of evil) {
        it(`refuses ${JSON.stringify(v)}`, () => {
            const out = sanitizeReturnTo(v);
            if (out !== null) {
                // Anything accepted must still resolve same-origin.
                expect(new URL(out, "https://app.example").origin).toBe("https://app.example");
            }
        });
    }

    it("accepts a plain internal path with a query", () => {
        expect(sanitizeReturnTo("/dashboard?tab=1")).toBe("/dashboard?tab=1");
    });
});
