/**
 * D3 — boot failure handling now that the CSRF init is non-blocking.
 *
 * CsrfBootRedirect routes a failed boot to the throttle / outage page (never from those pages), and
 * AuthService.isAuth() waits for the boot so an outage at boot cannot be mistaken for a sign-out
 * (which would remove the `user_session` hint).
 */
import { render, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CsrfBootRedirect } from "@/app/providers/CsrfBootRedirect";
import { CsrfProvider } from "@/contexts/security/CsrfContext";
import AuthService from "@/lib/auth/AuthService";
import csrfService from "@/lib/security/CsrfService";
import { _resetServerStatusForTests } from "@/utils/serverStatus";
import { consumeErrorPagePayload, resetErrorPagePayloadCache } from "@/utils/storage";
import { loginAs } from "@test/helpers/auth";
import { ok } from "@test/helpers/fixtures/contract";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";

const hardReplace = vi.hoisted(() => vi.fn());

vi.mock("@/lib/navigation/hard", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/lib/navigation/hard")>();
    return { ...actual, hardReplace };
});

interface CsrfInternals {
    _retryDelay: number;
}
const internals = csrfService as unknown as CsrfInternals;

function renderBoot() {
    return render(
        <CsrfProvider>
            <CsrfBootRedirect />
        </CsrfProvider>,
    );
}

function tokenFails(): void {
    server.use(http.get(apiUrl("csrf/token"), () => HttpResponse.error()));
}

beforeEach(() => {
    hardReplace.mockClear();
    internals._retryDelay = 1;
    csrfService.clearToken();
    csrfService._resetBootForTests();
    AuthService.clearAuthCache();
    resetErrorPagePayloadCache();
    sessionStorage.clear();
    localStorage.clear();
    window.history.pushState(null, "", "/de/dashboard/");
});

afterEach(() => {
    csrfService.clearToken();
    csrfService._resetBootForTests();
    AuthService.clearAuthCache();
    _resetServerStatusForTests();
    window.history.pushState(null, "", "/");
});

describe("CsrfBootRedirect", () => {
    it("429 + Retry-After → /too-many-requests with a stashed throttle payload", async () => {
        server.use(http.get(apiUrl("csrf/token"), () => HttpResponse.json({ success: false, title: "Slow down", message: "Too fast" }, { status: 429, headers: { "Retry-After": "42" } })));
        renderBoot();

        await waitFor(() => expect(hardReplace).toHaveBeenCalledWith("/too-many-requests"));
        resetErrorPagePayloadCache();
        const payload = consumeErrorPagePayload();
        expect(payload?.code).toBe(429);
        expect(String(payload?.retryAfter)).toBe("42");
        expect(payload?.returnTo).toBe("/dashboard");
    });

    it("network failure → /service-is-currently-unavailable", async () => {
        tokenFails();
        renderBoot();
        await waitFor(() => expect(hardReplace).toHaveBeenCalledWith("/service-is-currently-unavailable"));
    });

    it("does not redirect from the outage page itself", async () => {
        window.history.pushState(null, "", "/de/service-is-currently-unavailable/");
        tokenFails();
        const { container } = renderBoot();
        await waitFor(() => expect(csrfService.whenBootSettled()).not.toBeNull());
        await csrfService.whenBootSettled();
        await new Promise((r) => setTimeout(r, 20));
        expect(hardReplace).not.toHaveBeenCalled();
        expect(container).toBeEmptyDOMElement();
    });
});

describe("AuthService.isAuth() and the boot", () => {
    it("boot failed off an error route → isAuth never resolves, makes no auth/me request, keeps user_session", async () => {
        localStorage.setItem("user_session", "1");
        let authMeHits = 0;
        server.use(
            http.get(apiUrl("csrf/token"), () => HttpResponse.error()),
            http.get(apiUrl("auth/me"), () => {
                authMeHits += 1;
                return HttpResponse.json(ok("ok", {}));
            }),
        );

        await csrfService.startBoot().catch(() => undefined);
        const outcome = await Promise.race([AuthService.isAuth().then(() => "resolved"), new Promise((r) => setTimeout(() => r("pending"), 50))]);

        expect(outcome).toBe("pending");
        expect(authMeHits).toBe(0);
        expect(localStorage.getItem("user_session")).toBe("1");
    });

    it("boot failed ON a boot error route → isAuth resolves false and keeps user_session", async () => {
        window.history.pushState(null, "", "/de/too-many-requests/");
        localStorage.setItem("user_session", "1");
        tokenFails();

        await csrfService.startBoot().catch(() => undefined);

        await expect(AuthService.isAuth()).resolves.toBe(false);
        expect(localStorage.getItem("user_session")).toBe("1");
    });

    it("boot ok → auth/me is called", async () => {
        loginAs("USER");
        await csrfService.startBoot();

        const user = await AuthService.isAuth();

        expect(user).toBeTruthy();
    });
});
