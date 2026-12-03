/**
 * AuthService — Authentication helpers.
 *
 * Static class providing cookie/localStorage helpers and the isAuth()
 * check with a 5-minute cache. Mirrors the express-template's AuthService
 * philosophy: ships a mechanism, not domain-specific logic.
 *
 * Usage:
 *   import AuthService from '@/lib/auth/AuthService';
 *
 *   const user = await AuthService.isAuth();
 *   AuthService.authenticate({ firstName, lastName, userId }, () => navigate('/dashboard'));
 *   AuthService.signout();
 */

import cookie from "js-cookie";
import type { ApiErrorBody, AuthUser, UserDisplay } from "@/types/auth";
import httpClient from "@/lib/http/HttpClient";
import { isBootErrorRoute } from "@/config/routes";
import { currentAppPath } from "@/lib/navigation/hard";
import csrfService from "@/lib/security/CsrfService";
import { clearRequestCache } from "@/hooks/useRequest";
import { clearLastLocation } from "@/utils/lastLocation";

// Cache config — avoid redundant /verify calls
let _authCache: AuthUser | null = null;
let _authCacheTimestamp: number | null = null;
let _pendingAuthRequest: Promise<AuthUser | false> | null = null;
let _lastAuthError: ApiErrorBody | null = null; // last server error from isAuth(); consumed by ProtectedRoute
const AUTH_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

class AuthService {
    // ─── Cookie helpers ───────────────────────────────────────────────────────

    static setCookie(key: string, value: string, options: NonNullable<Parameters<typeof cookie.set>[2]> = {}): void {
        if (typeof window === "undefined") return;
        cookie.set(key, value, {
            domain: window.location.hostname,
            sameSite: "Strict",
            path: "/",
            ...options,
        });
    }

    static getCookie(key: string): string | null {
        if (typeof window === "undefined") return null;
        return cookie.get(key) ?? null;
    }

    static removeCookie(key: string): void {
        if (typeof window === "undefined") return;
        cookie.remove(key, {
            domain: window.location.hostname,
            path: "/",
            sameSite: "strict",
        });
    }

    // ─── LocalStorage helpers ─────────────────────────────────────────────────

    static setLocalStorage(key: string, value: unknown): void {
        if (typeof window === "undefined") return;
        localStorage.setItem(key, JSON.stringify(value));
    }

    static getLocalStorage<T = unknown>(key: string): T | null {
        if (typeof window === "undefined") return null;
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        try {
            return JSON.parse(raw) as T;
        } catch {
            return null;
        }
    }

    static removeLocalStorage(key: string): void {
        if (typeof window === "undefined") return;
        localStorage.removeItem(key);
    }

    // ─── Auth lifecycle ───────────────────────────────────────────────────────

    /**
     * Clear auth cache and call next() — call after successful login.
     * Token cookie is set server-side (HTTP-only) — no client cookie needed.
     * Sets the non-PII session hint so isAuth() fast-fails are bypassed on the
     * first ProtectedRoute check immediately after navigation.
     *
     * Writes a minimal traceability identity to "user_display" so that
     * HttpClient can populate the X-Client-Username header on every request
     * without reading the full "user" object (which belongs to useSessionWarning).
     *
     * @param {{ firstName?: string, lastName?: string, userId?: string } | null} [userDisplay]
     * @param {Function} [next]
     */
    static authenticate(userDisplay?: UserDisplay | null, next?: () => void): void {
        AuthService.resetSessionBoundState();
        localStorage.setItem("user_session", "1");
        if (userDisplay && typeof userDisplay === "object") {
            AuthService.setLocalStorage("user_display", {
                firstName: userDisplay.firstName ?? null,
                lastName: userDisplay.lastName ?? null,
                userId: userDisplay.userId ?? null,
            });
        }
        if (typeof next === "function") next();
    }

    /**
     * Sign out — clear all auth state client-side.
     * Does NOT call the logout endpoint (that's the feature's job).
     *
     * Every real session-ending exit in this app funnels through here —
     * `auth.hook.ts`'s explicit `logout()`, `useSessionWarning`'s expiry
     * teardown, and `HttpClient`'s own interceptor on a session-ending HTTP
     * status — so this is the single choke point for clearing per-session
     * client state (CWE-524): a shared browser must not carry this session's
     * hints into the next person's.
     */
    static signout(): void {
        AuthService.clearAuthCache();
        AuthService.removeCookie("token"); // cleanup stale plain cookie from older sessions
        AuthService.removeLocalStorage("user_session");
        AuthService.removeLocalStorage("user_display");
        AuthService.removeLocalStorage("user"); // remove legacy key from older sessions
        AuthService.removeLocalStorage("session_exp"); // numeric ms expiry hint written by auth.hook.ts login()
        clearLastLocation(); // the next person on a shared browser must not be "returned" to this user's page
        clearRequestCache(); // CWE-524: cached per-user responses must not outlive the session
        csrfService.clearToken(); // session-bound CSRF token lives in memory only; next mutation fetches a fresh one
    }

    /**
     * Call when the server issues new session cookies (login, password change). The access-cookie
     * family id changes, so a CSRF token bound to the old session (or the pre-login IP) is stale:
     * drop it so the next mutation fetches one bound to the new session instead of failing once.
     */
    static resetSessionBoundState(): void {
        AuthService.clearAuthCache();
        csrfService.clearToken();
    }

    /**
     * Clear the auth cache — call after login, logout, or token refresh.
     * Note: _lastAuthError is deliberately excluded — it is a one-shot store
     * consumed by ProtectedRoute via consumeLastError(), not part of the cache.
     */
    static clearAuthCache(): void {
        _authCache = null;
        _authCacheTimestamp = null;
        _pendingAuthRequest = null;
    }

    /**
     * Returns the server error payload from the most recent failed isAuth() check,
     * then clears it so stale errors never leak across navigations.
     *
     * Shape mirrors the standard API error response:
     *   { status, code, message, error: { type, hint? } }
     *
     * @returns {object|null}
     */
    static consumeLastError(): ApiErrorBody | null {
        const err = _lastAuthError;
        _lastAuthError = null;
        return err;
    }

    /**
     * Check if the user is authenticated.
     *
     * 1. No "user_session" flag in localStorage → not logged in, return false immediately.
     *    The flag is a non-sensitive "1" value — it contains no PII (CWE-312).
     * 2. In-memory cache still valid (5 min) → return cached user
     *    (cache is module-scoped and cleared on every page refresh)
     * 3. Wait for the non-blocking CSRF boot to settle. Boot failed → leave storage untouched: on a boot
     *    error route resolve false; elsewhere never resolve (CsrfBootRedirect is hard-navigating).
     * 4. Otherwise call GET auth/me — HTTP-only cookie is sent automatically
     *    via withCredentials:true; 401 → clear state and return false.
     *
     * The localStorage entry is only used as a session-exists signal (step 1).
     * All user data (role, username, PII) lives exclusively in _authCache (memory).
     * The actual session validity is always decided by the server cookie check (step 4).
     *
     * @returns {Object|false} user object or false
     */
    static async isAuth(): Promise<AuthUser | false> {
        if (typeof window === "undefined") return false;

        // "user_session" is a non-sensitive flag (value "1") — stores no PII.
        // It signals that a session cookie may exist so we attempt a verify call.
        // The actual user payload lives only in the module-scoped _authCache (memory).
        const hasSessionHint = localStorage.getItem("user_session");
        if (!hasSessionHint) {
            AuthService.clearAuthCache();
            return false;
        }

        // Return from in-memory cache — safe because this is module-scoped memory
        // that is cleared on every page refresh, so a deleted cookie is always
        // caught on the next page load.
        if (_authCache && _authCacheTimestamp && Date.now() - _authCacheTimestamp < AUTH_CACHE_DURATION) {
            return _authCache;
        }

        // Deduplicate concurrent calls
        if (_pendingAuthRequest) return _pendingAuthRequest;

        // Verify with backend — HTTP-only cookie is sent automatically
        _pendingAuthRequest = (async () => {
            // The boot (CSRF init) renders non-blocking, so wait for it to settle first. If it FAILED the
            // API is unreachable or throttling: `auth/me` would fail too, and the catch below would treat that
            // as a sign-out (removing the session hint). Instead leave storage alone: on a boot error route
            // answer "no user" quietly; elsewhere CsrfBootRedirect is hard-navigating, so never resolve.
            const boot = csrfService.whenBootSettled();
            if (boot && !(await boot)) {
                if (isBootErrorRoute(currentAppPath())) {
                    _pendingAuthRequest = null;
                    return false;
                }
                return new Promise<never>(() => {});
            }
            try {
                const response = await httpClient.get("auth/me");
                const user = (response.data as { data?: AuthUser } | undefined)?.data;

                if (user) {
                    _authCache = user;
                    _authCacheTimestamp = Date.now();
                    _pendingAuthRequest = null;
                    // Store only a non-sensitive flag — never PII (CWE-312, CWE-200).
                    // The user payload stays in module memory (_authCache) only.
                    localStorage.setItem("user_session", "1");
                    return user;
                }

                AuthService.clearAuthCache();
                localStorage.removeItem("user_session");
                return false;
            } catch (err: unknown) {
                const response = (err as { response?: { status?: number; data?: ApiErrorBody } } | null)?.response;
                const status = response?.status;
                if (status === 498 || status === 440) {
                    // HttpClient interceptor handles signout + hard navigation
                    // (498 → /invalid-token, 440 → /login-timeout).
                    // Return a never-resolving promise so ProtectedRoute stays
                    // on the spinner instead of flashing <Navigate />.
                    return new Promise<never>(() => {});
                }
                // Store the server error payload so ProtectedRoute can pass it as
                // navigation state to the error page for dynamic title/subtitle rendering.
                _lastAuthError = response?.data ?? null;
                AuthService.clearAuthCache();
                localStorage.removeItem("user_session");
                return false;
            }
        })();

        return _pendingAuthRequest;
    }
}

export default AuthService;
export { AuthService };
