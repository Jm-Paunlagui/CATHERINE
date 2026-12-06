import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MemoryNavigationProvider } from "@/lib/navigation";
import { authApi } from "@/features/auth/auth.api";
import { useAuth } from "@/features/auth/auth.hook";
import authText from "@/features/auth/i18n/en-US";

function wrapper({ children }: { children: ReactNode }) {
    return <MemoryNavigationProvider initialEntries={["/auth"]}>{children}</MemoryNavigationProvider>;
}

afterEach(() => vi.restoreAllMocks());

describe("useAuth localized hook fallbacks", () => {
    it("uses the supplied fallback only when the server and thrown error have no message", async () => {
        vi.spyOn(authApi, "login").mockRejectedValue({});
        const { result } = renderHook(() => useAuth({ ...authText.hook, loginFailed: "Localized fallback" }), { wrapper });

        await act(async () => {
            await result.current.login({ username: "test-user", password: "invalid" });
        });

        await waitFor(() => expect(result.current.error?.message).toBe("Localized fallback"));
    });

    it("uses the Retry-After header when a 429 has no body countdown", async () => {
        vi.spyOn(authApi, "login").mockRejectedValue(
            Object.assign(new Error("Slow down"), {
                isAxiosError: true,
                response: { status: 429, data: { status: "error", message: "Slow down", error: { details: [] } }, headers: { "retry-after": "37" } },
            }),
        );
        const { result } = renderHook(() => useAuth(authText.hook), { wrapper });

        await act(async () => {
            await result.current.login({ username: "test-user", password: "invalid" });
        });

        await waitFor(() => expect(result.current.rateLimitSeconds).toBe(37));
    });

    it("uses the body retryAfter detail of an AccountLockedError 429 and never flags a permanent lock", async () => {
        vi.spyOn(authApi, "login").mockRejectedValue(
            Object.assign(new Error("Locked"), {
                isAxiosError: true,
                response: {
                    status: 429,
                    data: { status: "error", message: "Locked", error: { type: "AccountLockedError", details: [{ field: "retryAfter", issue: "120" }] } },
                    headers: { "retry-after": "999" },
                },
            }),
        );
        const { result } = renderHook(() => useAuth(authText.hook), { wrapper });

        await act(async () => {
            await result.current.login({ username: "test-user", password: "invalid" });
        });

        await waitFor(() => expect(result.current.rateLimitSeconds).toBe(120));
        expect(result.current).not.toHaveProperty("accountLocked");
    });
});
