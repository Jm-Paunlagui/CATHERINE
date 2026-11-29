/**
 * crossTabSignout — propagate a sign-out made in ANOTHER tab to this one.
 *
 * `signout()` removes the `user_session` hint from localStorage; browsers fire a
 * `storage` event in every OTHER same-origin document. This tab's module
 * singletons (auth cache, CSRF token, request cache) would otherwise keep the
 * previous session alive in memory (CWE-524, CWE-613).
 *
 * Storage is NOT touched here — the originating tab already cleared it.
 * Security note: CWE-524 / CWE-613; no tokens or PII are read or logged.
 */

import { isBareRoute } from "@/components/layout/AppShell";
import { clearRequestCache } from "@/hooks/useRequest";
import AuthService from "@/lib/auth/AuthService";
import { currentAppPath, hardReplace } from "@/lib/navigation/hard";
import csrfService from "@/lib/security/CsrfService";

const SESSION_KEY = "user_session";

/** True when the event means "another tab removed the session hint". */
function isSessionRemoval(e: StorageEvent): boolean {
    if (e.newValue !== null) return false;
    if (e.key === SESSION_KEY) return e.oldValue !== null;
    // localStorage.clear() in another tab reports key === null.
    return e.key === null;
}

function onStorage(e: StorageEvent): void {
    if (!isSessionRemoval(e)) return;
    AuthService.clearAuthCache();
    csrfService.clearToken();
    clearRequestCache();
    // Public/bare pages (/auth, /about, error pages…) hold no private data: leave the reader alone.
    if (isBareRoute(currentAppPath())) return;
    hardReplace("/auth");
}

/**
 * Start listening for sign-out in other tabs.
 * @returns {() => void} cleanup that removes the listener
 */
export function startCrossTabSignoutListener(): () => void {
    if (typeof window === "undefined") return () => {};
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
}
