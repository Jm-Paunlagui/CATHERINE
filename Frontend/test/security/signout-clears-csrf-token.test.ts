/**
 * Security — signout must drop the in-memory CSRF token (session-bound), and the
 * next mutation must obtain a fresh one rather than reuse the old session's.
 * Login and password change issue new session cookies, so they drop it too.
 */
import { act, renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createElement, type ChangeEvent, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { useChangePassword } from "@/features/auth/changePassword.hook";
import authText from "@/features/auth/i18n/en-US";
import AuthService from "@/lib/auth/AuthService";
import { MemoryNavigationProvider } from "@/lib/navigation";
import csrfService from "@/lib/security/CsrfService";
import { TEST_CSRF_TOKEN } from "@test/helpers/msw/handlers/csrf.handlers";
import { fail, ok } from "@test/helpers/fixtures/contract";
import { apiUrl } from "@test/helpers/msw/api";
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

describe("new session cookies drop the CSRF token bound to the previous session", () => {
    it("authenticate() (after login) -> none; next ensureTokenReady fetches one for the new session", async () => {
        await csrfService.initialize();
        expect(csrfService.getToken()).toBe(TEST_CSRF_TOKEN);

        AuthService.authenticate({ firstName: "Test", lastName: "User", userId: "testuser" });
        expect(csrfService.getToken()).toBeNull();

        server.use(http.get(/\/csrf\/token$/, () => HttpResponse.json({ success: true, token: "token-for-new-session", expiresIn: 300 })));
        expect(await csrfService.ensureTokenReady()).toBe("token-for-new-session");
        AuthService.signout();
    });

    async function submitPasswordChange(): Promise<boolean> {
        const wrapper = ({ children }: { children: ReactNode }) => createElement(MemoryNavigationProvider, { initialEntries: ["/auth/change-password"], children });
        const { result } = renderHook(() => useChangePassword(authText.changePassword), { wrapper });
        const type = (name: string, value: string) => result.current.handleChange({ target: { name, value } } as ChangeEvent<HTMLInputElement>);
        act(() => {
            type("currentPassword", "Old-Passw0rd!");
            type("newPassword", "New-Passw0rd!");
            type("confirmPassword", "New-Passw0rd!");
            result.current.setIsPasswordValid(true);
        });
        let submitted = false;
        await act(async () => {
            submitted = await result.current.handleSubmit();
        });
        return submitted;
    }

    it("successful password change -> none", async () => {
        await csrfService.initialize();
        server.use(http.patch(apiUrl("auth/change-password"), () => HttpResponse.json(ok("Password changed.", { user: { userId: "testuser", role: "USER" } }))));

        expect(await submitPasswordChange()).toBe(true);
        expect(csrfService.getToken()).toBeNull();
    });

    it("rejected password change keeps the current session's token", async () => {
        await csrfService.initialize();
        server.use(http.patch(apiUrl("auth/change-password"), () => HttpResponse.json(fail("Current password is incorrect.", 400, { type: "ValidationError" }), { status: 400 })));

        expect(await submitPasswordChange()).toBe(false);
        expect(csrfService.getToken()).toBe(TEST_CSRF_TOKEN);
        csrfService.clearToken();
    });
});
