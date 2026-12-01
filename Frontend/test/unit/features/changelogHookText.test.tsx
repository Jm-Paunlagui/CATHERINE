import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/components/ui/toast.utils";
import AuthService from "@/lib/auth/AuthService";
import { MemoryNavigationProvider } from "@/lib/navigation";
import { changelogApi } from "@/features/support/changelog/changelog.api";
import { useChangelog } from "@/features/support/changelog/changelog.hook";
import changelogText from "@/features/support/changelog/i18n/en-US";

vi.mock("@/contexts/version/VersionContext", () => ({
    useVersion: () => ({ refresh: async () => {} }),
}));

function wrapper({ children }: { children: ReactNode }) {
    return <MemoryNavigationProvider initialEntries={["/about/changelog"]}>{children}</MemoryNavigationProvider>;
}

function renderChangelog() {
    return renderHook(() => useChangelog(changelogText.hook, changelogText.typeLabels), { wrapper });
}

afterEach(() => vi.restoreAllMocks());

describe("useChangelog localized hook fallbacks", () => {
    it("uses the localized load fallback when neither API error envelope nor exception has a message", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        vi.spyOn(changelogApi, "list").mockRejectedValue({ response: { status: 500, data: {} } });

        const { result } = renderChangelog();

        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.apiError?.message).toBe(changelogText.hook.loadFailed);
    });

    it("keeps the API message precedence and uses the localized success fallback only for nullish messages", async () => {
        vi.spyOn(AuthService, "isAuth").mockResolvedValue(false);
        const list = vi.spyOn(changelogApi, "list").mockResolvedValue({ data: { data: [] } } as never);
        const create = vi
            .spyOn(changelogApi, "create")
            .mockResolvedValueOnce({ data: { message: "Server created entry." } } as never)
            .mockResolvedValueOnce({ data: { message: "" } } as never)
            .mockResolvedValueOnce({ data: { message: undefined } } as never);
        vi.spyOn(changelogApi.release, "current").mockResolvedValue({ data: { data: null } } as never);
        const success = vi.spyOn(toast, "success").mockImplementation(() => "toast-id");

        const { result } = renderChangelog();
        await waitFor(() => expect(result.current.loading).toBe(false));

        await act(async () => {
            await result.current.handleCreate();
            await result.current.handleCreate();
            await result.current.handleCreate();
        });

        expect(create).toHaveBeenCalledTimes(3);
        expect(list).toHaveBeenCalledTimes(4);
        expect(success).toHaveBeenNthCalledWith(1, "Server created entry.");
        expect(success).toHaveBeenNthCalledWith(2, "");
        expect(success).toHaveBeenNthCalledWith(3, changelogText.hook.createSuccess);
    });
});
