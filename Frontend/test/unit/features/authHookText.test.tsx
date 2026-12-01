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
});
