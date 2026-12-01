/**
 * D3 — non-blocking CSRF boot. The tree renders without waiting for the token, but NO mutation can
 * leave the browser without `x-csrf-token` (CWE-352):
 *
 *   (a) the first POST/PUT/PATCH/DELETE waits for the token and then carries the header
 *   (b) concurrent first mutations share ONE token fetch
 *   (c) a mutation while the token init is failing never goes out tokenless; a later one re-inits
 *   (d) login (a mutation) is covered
 *   invariant — every recorded mutating request (except the documented exemptions) carried the header
 *
 * MSW is the only mocking boundary: HttpClient and CsrfService are the real singletons.
 */
import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { CsrfBootRedirect } from "@/app/providers/CsrfBootRedirect";
import { CsrfProvider } from "@/contexts/security/CsrfContext";
import { authApi } from "@/features/auth/auth.api";
import httpClient from "@/lib/http/HttpClient";
import csrfService from "@/lib/security/CsrfService";
import { _resetServerStatusForTests } from "@/utils/serverStatus";
import { ok } from "@test/helpers/fixtures/contract";
import { apiUrl } from "@test/helpers/msw/api";
import { TEST_CSRF_TOKEN } from "@test/helpers/msw/handlers/csrf.handlers";
import { server } from "@test/helpers/msw/server";

interface CsrfInternals {
    _retryDelay: number;
}
const internals = csrfService as unknown as CsrfInternals;

interface Recorded {
    method: string;
    url: string;
    token: string | null;
}
const recorded: Recorded[] = [];

const VERBS = ["post", "put", "patch", "delete"] as const;

function tokenBody(token: string) {
    return { success: true, token, expiresIn: 3_600_000, expiresAt: new Date(Date.now() + 3_600_000).toISOString(), refreshIn: 3_000_000 };
}

function deferred() {
    let release: () => void = () => {};
    const promise = new Promise<void>((resolve) => {
        release = resolve;
    });
    return { promise, release };
}

let probeHits: Array<{ method: string; token: string | null }>;

function useProbeHandlers(): void {
    const record =
        (method: string) =>
        ({ request }: { request: Request }) => {
            probeHits.push({ method, token: request.headers.get("x-csrf-token") });
            return HttpResponse.json(ok("done", {}));
        };
    server.use(http.post(apiUrl("probe/x"), record("POST")), http.put(apiUrl("probe/x"), record("PUT")), http.patch(apiUrl("probe/x"), record("PATCH")), http.delete(apiUrl("probe/x"), record("DELETE")));
}

beforeAll(() => {
    server.events.on("request:start", ({ request }) => {
        recorded.push({ method: request.method, url: request.url, token: request.headers.get("x-csrf-token") });
    });
});

afterAll(() => {
    server.events.removeAllListeners();
    // Invariant over the whole file: no mutating request left tokenless (documented exemptions aside).
    const mutating = recorded.filter((r) => ["POST", "PUT", "PATCH", "DELETE"].includes(r.method));
    const exempt = (r: Recorded) => /\/csrf\//.test(r.url) || /\/metrics\/frontend/.test(r.url);
    const offenders = mutating.filter((r) => !exempt(r) && !r.token);
    expect(mutating.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
});

beforeEach(() => {
    probeHits = [];
    internals._retryDelay = 1;
    csrfService.clearToken();
    csrfService._resetBootForTests();
    useProbeHandlers();
});

afterEach(() => {
    csrfService.clearToken();
    csrfService._resetBootForTests();
    _resetServerStatusForTests();
    vi.restoreAllMocks();
});

describe("(a) non-blocking boot — mutations wait for the token", () => {
    it("renders children before the token resolves, and every verb then carries x-csrf-token", async () => {
        const gate = deferred();
        server.use(
            http.get(apiUrl("csrf/token"), async () => {
                await gate.promise;
                return HttpResponse.json(tokenBody(TEST_CSRF_TOKEN));
            }),
        );

        render(
            <CsrfProvider>
                <CsrfBootRedirect />
                <span>child</span>
            </CsrfProvider>,
        );
        // Non-blocking: the child is visible while the token request is still held.
        expect(screen.getByText("child")).toBeInTheDocument();

        const calls = VERBS.map((verb) => (verb === "delete" ? httpClient.delete("probe/x") : httpClient[verb]("probe/x", {})));
        await new Promise((r) => setTimeout(r, 30));
        expect(probeHits).toHaveLength(0); // nothing left the browser yet

        gate.release();
        await Promise.all(calls);

        expect(probeHits).toHaveLength(4);
        expect(probeHits.map((h) => h.token)).toEqual(Array(4).fill(TEST_CSRF_TOKEN));
    });
});

describe("(b) concurrent first mutations share one token fetch", () => {
    it("hits csrf/token exactly once for three concurrent POSTs", async () => {
        let tokenHits = 0;
        server.use(
            http.get(apiUrl("csrf/token"), async () => {
                tokenHits += 1;
                await new Promise((r) => setTimeout(r, 20));
                return HttpResponse.json(tokenBody("shared-token"));
            }),
        );

        await Promise.all([httpClient.post("probe/x", {}), httpClient.post("probe/x", {}), httpClient.post("probe/x", {})]);

        expect(tokenHits).toBe(1);
        expect(probeHits.map((h) => h.token)).toEqual(["shared-token", "shared-token", "shared-token"]);
    });
});

describe("(c) a failing token init never lets a mutation out tokenless", () => {
    it("rejects the POST without reaching the endpoint, then re-inits and sends the header once the token endpoint recovers", async () => {
        server.use(http.get(apiUrl("csrf/token"), () => HttpResponse.error()));

        await expect(httpClient.post("probe/x", {})).rejects.toThrow("CSRF token required but unavailable");
        expect(probeHits).toHaveLength(0);

        server.use(http.get(apiUrl("csrf/token"), () => HttpResponse.json(tokenBody("recovered-token"))));
        await httpClient.post("probe/x", {});

        expect(probeHits).toEqual([{ method: "POST", token: "recovered-token" }]);
    });
});

describe("(d) login is a mutation and carries the token", () => {
    it("sends x-csrf-token on POST auth/login", async () => {
        let seen: string | null = null;
        server.use(
            http.post(apiUrl("auth/login"), ({ request }) => {
                seen = request.headers.get("x-csrf-token");
                return HttpResponse.json(ok("ok", { user: { userId: "u" }, accessToken: "t" }));
            }),
        );

        await authApi.login({ userId: "u", password: "p" });

        expect(seen).toBe(TEST_CSRF_TOKEN);
    });
});
