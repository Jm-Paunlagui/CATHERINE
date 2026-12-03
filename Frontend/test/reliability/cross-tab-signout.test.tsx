/**
 * Reliability — sign-out in one tab must reach the others (storage event):
 * in-memory state is cleared and a protected page is hard-redirected to /auth;
 * public/bare pages are left alone; cleanup detaches the listener.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { invalidateCache, seedCache } from "@/hooks/useRequest";
import { startCrossTabSignoutListener } from "@/lib/auth/crossTabSignout";
import csrfService from "@/lib/security/CsrfService";

const hardReplace = vi.hoisted(() => vi.fn());
vi.mock("@/lib/navigation/hard", async (orig) => ({ ...(await orig<typeof import("@/lib/navigation/hard")>()), hardReplace }));

function otherTabSignout(): void {
    window.dispatchEvent(new StorageEvent("storage", { key: "user_session", oldValue: "1", newValue: null }));
}

let stop: () => void;
beforeEach(() => {
    hardReplace.mockClear();
    stop = startCrossTabSignoutListener();
});
afterEach(() => {
    stop();
    invalidateCache();
    window.history.pushState({}, "", "/");
});

describe("cross-tab sign-out", () => {
    it("clears caches + CSRF token and hard-redirects to /auth on a protected path", async () => {
        window.history.pushState({}, "", "/dashboard");
        await csrfService.initialize();
        seedCache("admin-management/list", ["secret"]);
        const clearSpy = vi.spyOn(csrfService, "clearToken");

        otherTabSignout();

        expect(clearSpy).toHaveBeenCalled();
        expect(csrfService.getToken()).toBeNull();
        expect(hardReplace).toHaveBeenCalledWith("/auth");
        clearSpy.mockRestore();
    });

    it("does not redirect on a bare/public path, but still clears memory", async () => {
        window.history.pushState({}, "", "/page-not-found");
        await csrfService.initialize();

        otherTabSignout();

        expect(hardReplace).not.toHaveBeenCalled();
        expect(csrfService.getToken()).toBeNull();
    });

    it("ignores unrelated keys and a value that is set rather than removed", () => {
        window.history.pushState({}, "", "/dashboard");
        window.dispatchEvent(new StorageEvent("storage", { key: "theme", oldValue: "a", newValue: null }));
        window.dispatchEvent(new StorageEvent("storage", { key: "user_session", oldValue: null, newValue: "1" }));
        expect(hardReplace).not.toHaveBeenCalled();
    });

    it("cleanup removes the listener", () => {
        window.history.pushState({}, "", "/dashboard");
        stop();
        otherTabSignout();
        expect(hardReplace).not.toHaveBeenCalled();
    });
});
