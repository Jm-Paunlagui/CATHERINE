/**
 * Security — signout must drop the in-memory CSRF token (session-bound), and the
 * next mutation must obtain a fresh one rather than reuse the old session's.
 */
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import AuthService from "@/lib/auth/AuthService";
import csrfService from "@/lib/security/CsrfService";
import { TEST_CSRF_TOKEN } from "@test/helpers/msw/handlers/csrf.handlers";
import { server } from "@test/helpers/msw/server";

describe("signout clears the CSRF token", () => {
    it("token present -> signout -> none; next ensureTokenReady fetches a new one", async () => {
        await csrfService.initialize();
        expect(csrfService.getToken()).toBe(TEST_CSRF_TOKEN);

        AuthService.signout();
        expect(csrfService.getToken()).toBeNull();
        expect(csrfService.getDebugInfo().hasToken).toBe(false);

        let fetched = 0;
        server.use(
            http.get(/\/csrf\/token$/, () => {
                fetched++;
                return HttpResponse.json({ success: true, token: "token-for-next-user", expiresIn: 300 });
            }),
        );
        const next = await csrfService.ensureTokenReady();
        expect(fetched).toBe(1);
        expect(next).toBe("token-for-next-user");
        csrfService.clearToken();
    });

    it("never persists the token to web storage", async () => {
        await csrfService.initialize();
        const dump = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
        expect(dump).not.toContain(TEST_CSRF_TOKEN);
        csrfService.clearToken();
    });
});
