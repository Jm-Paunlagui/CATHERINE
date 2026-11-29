/**
 * user-display-guard.test.ts — F2 fix 3: `user_display` storage read is validated (CWE-20/113).
 */

import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import httpClient from "@/lib/http/HttpClient";
import { isUserDisplay } from "@/types/auth";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";

afterEach(() => localStorage.clear());

describe("isUserDisplay", () => {
    it.each([
        [{ firstName: "Ada", lastName: "L", userId: "u1" }],
        [{ userId: 7 }],
        [{ firstName: null, lastName: null, userId: null }],
        [{}],
    ])("accepts %j", (v) => expect(isUserDisplay(v)).toBe(true));

    it.each([
        [null],
        ["str"],
        [42],
        [[]],
        [{ firstName: "Ada\r\nX-Evil: 1" }],
        [{ userId: "a\nb" }],
        [{ lastName: { nested: true } }],
        [{ userId: true }],
        [{ userId: Number.NaN }],
        [{ firstName: ["x"] }],
    ])("rejects %j", (v) => expect(isUserDisplay(v)).toBe(false));
});

describe("X-Client-Username header", () => {
    async function headerFor(stored: string | null): Promise<string | null> {
        if (stored !== null) localStorage.setItem("user_display", stored);
        let seen: string | null = null;
        server.use(
            http.get(apiUrl("probe"), ({ request }) => {
                seen = request.headers.get("x-client-username");
                return HttpResponse.json({ ok: true });
            }),
        );
        await httpClient.get("probe");
        return seen;
    }

    it("uses a valid value", async () => {
        expect(await headerFor(JSON.stringify({ firstName: "Ada", lastName: "L", userId: "u1" }))).toBe("Ada L@u1");
    });

    it("treats a tampered value as absent", async () => {
        expect(await headerFor(JSON.stringify({ firstName: "Ada\r\nX-Evil: 1", userId: "u1" }))).toBe("anonymous@unknown");
        expect(await headerFor(JSON.stringify({ firstName: { a: 1 }, userId: "u1" }))).toBe("anonymous@unknown");
        expect(await headerFor("not json")).toBe("anonymous@unknown");
    });
});
