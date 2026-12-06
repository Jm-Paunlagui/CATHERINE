/**
 * Reliability: HttpClient retry/refresh budget under concurrency.
 * Subject: HttpClient 403 handling -> CsrfService.forceRefresh -> single-flight _refreshPromise.
 * Also: a 429 RateLimitExceeded is never retried; a 429 PoolOverloadedError GET is retried at most
 * SHED_RETRY_MAX (2) times; a POST shed 429 is never retried.
 */
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import httpClient from "@/lib/http/HttpClient";
import csrfService from "@/lib/security/CsrfService";
import { fail, ok } from "@test/helpers/fixtures/contract";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";

const tokenBody = (t: string) => ({ success: true, token: t, expiresIn: 3_600_000, expiresAt: new Date(Date.now() + 3_600_000).toISOString(), refreshIn: 3_000_000 });

beforeEach(() => {
    vi.spyOn(httpClient, "_navigate").mockImplementation(() => {});
    vi.spyOn(httpClient, "_shedRetryDelayMs").mockReturnValue(1);
    csrfService.clearToken();
    localStorage.setItem("user_session", "1");
});
afterEach(() => {
    csrfService.clearToken();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe("20 concurrent CSRF 403s share one refresh; 429 budget", () => {
    it("20 concurrent CSRF 403s cause exactly one /csrf/refresh", async () => {
        let refreshes = 0;
        server.use(
            http.post(apiUrl("csrf/refresh"), async () => {
                refreshes += 1;
                await new Promise((r) => setTimeout(r, 20));
                return HttpResponse.json(tokenBody("fresh"));
            }),
            http.post(apiUrl("widgets"), ({ request }) =>
                request.headers.get("x-csrf-token") === "fresh"
                    ? HttpResponse.json(ok("ok", {}, 201), { status: 201 })
                    : HttpResponse.json({ ...fail("Invalid CSRF token.", 403, { type: "CsrfError" }), code: "CSRF_TOKEN_INVALID" }, { status: 403 }),
            ),
        );
        await csrfService.ensureTokenReady();
        const results = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => httpClient.post("widgets", { i })));
        expect(results.every((r) => r.status === "fulfilled")).toBe(true);
        expect(refreshes).toBe(1);
    });

    it("never re-sends a 429 RateLimitExceeded; caps PoolOverloaded GET retries at 2; never re-sends a shed POST", async () => {
        const hits = { rl: 0, shedGet: 0, shedPost: 0 };
        server.use(
            http.get(apiUrl("rl"), () => {
                hits.rl += 1;
                return HttpResponse.json(fail("Too many", 429, { type: "RateLimitExceeded" }), { status: 429, headers: { "Retry-After": "1" } });
            }),
            http.get(apiUrl("shed"), () => {
                hits.shedGet += 1;
                return HttpResponse.json(fail("Busy", 429, { type: "PoolOverloadedError" }), { status: 429, headers: { "Retry-After": "1" } });
            }),
            http.post(apiUrl("shed"), () => {
                hits.shedPost += 1;
                return HttpResponse.json(fail("Busy", 429, { type: "PoolOverloadedError" }), { status: 429, headers: { "Retry-After": "1" } });
            }),
        );
        await csrfService.ensureTokenReady();
        await httpClient.get("rl").catch(() => {});
        await httpClient.get("shed").catch(() => {});
        await httpClient.post("shed", {}).catch(() => {});
        expect(hits).toEqual({ rl: 1, shedGet: 3, shedPost: 1 });
    });
});
