/**
 * Security — CWE-524: per-user response data cached by useRequest must not
 * survive AuthService.signout(). On a shared browser the next user in the same
 * document would otherwise be served the previous user's cached responses.
 */
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearRequestCache, invalidateCache, useRequest } from "@/hooks/useRequest";
import AuthService from "@/lib/auth/AuthService";

afterEach(() => invalidateCache());

describe("signout clears the useRequest cache", () => {
    it("a cached key is refetched after signout (no stale previous-user data)", async () => {
        const fetcher = vi.fn().mockResolvedValueOnce("alice-data").mockResolvedValueOnce("bob-data");

        const first = renderHook(() => useRequest("admin-management/list", fetcher, { staleTime: 30_000 }));
        await waitFor(() => expect(first.result.current.data).toBe("alice-data"));
        first.unmount();

        // Sanity: without signout the warm cache is served and no second fetch happens.
        const warm = renderHook(() => useRequest("admin-management/list", fetcher, { staleTime: 30_000 }));
        expect(warm.result.current.data).toBe("alice-data");
        expect(fetcher).toHaveBeenCalledTimes(1);
        warm.unmount();

        AuthService.signout();

        const second = renderHook(() => useRequest("admin-management/list", fetcher, { staleTime: 30_000 }));
        expect(second.result.current.data).toBeNull();
        await waitFor(() => expect(second.result.current.data).toBe("bob-data"));
        expect(fetcher).toHaveBeenCalledTimes(2);
    });

    it("an in-flight promise started before signout is not reused, nor cached, afterwards", async () => {
        let resolveOld!: (v: string) => void;
        const oldFetcher = vi.fn(() => new Promise<string>((r) => (resolveOld = r)));
        const newFetcher = vi.fn().mockResolvedValue("bob-data");

        const old = renderHook(() => useRequest("profile/me", oldFetcher));
        expect(oldFetcher).toHaveBeenCalledTimes(1);

        AuthService.signout();

        const next = renderHook(() => useRequest("profile/me", newFetcher));
        await waitFor(() => expect(next.result.current.data).toBe("bob-data"));
        expect(newFetcher).toHaveBeenCalledTimes(1);

        // Old (previous user) response lands late: must not overwrite the cache.
        resolveOld("alice-data");
        await waitFor(() => expect(old.result.current.data).toBe("alice-data"));
        next.unmount();
        const third = renderHook(() => useRequest("profile/me", vi.fn().mockResolvedValue("x")));
        expect(third.result.current.data).toBe("bob-data");
    });

    it("clearRequestCache() empties the cache directly", async () => {
        const fetcher = vi.fn().mockResolvedValue("v");
        const a = renderHook(() => useRequest("k", fetcher));
        await waitFor(() => expect(a.result.current.data).toBe("v"));
        a.unmount();
        clearRequestCache();
        const b = renderHook(() => useRequest("k", fetcher));
        expect(b.result.current.data).toBeNull();
        await waitFor(() => expect(b.result.current.data).toBe("v"));
        expect(fetcher).toHaveBeenCalledTimes(2);
    });
});
