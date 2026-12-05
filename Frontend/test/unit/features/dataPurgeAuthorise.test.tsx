import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { dataPurgeApi } from "@/features/systemadmin/datapurge/datapurge.api";
import { useDataPurge } from "@/features/systemadmin/datapurge/datapurge.hook";
import { PurgeStepperModal } from "@/features/systemadmin/datapurge/components/PurgeStepperModal";
import enUS from "@/features/systemadmin/i18n/en-US";
import { renderWithProviders } from "../../helpers/renderWithProviders";

vi.mock("@/features/systemadmin/datapurge/datapurge.api", () => ({
    dataPurgeApi: {
        getScopes: vi.fn().mockResolvedValue({ data: { data: { groups: [] } } }),
        authorise: vi.fn(),
    },
}));

describe("Data Purge authorization errors", () => {
    beforeEach(() => {
        vi.mocked(dataPurgeApi.authorise).mockReset();
    });

    it("preserves the server message and request ID", async () => {
        vi.mocked(dataPurgeApi.authorise).mockRejectedValue({
            message: "Request failed with status code 401",
            response: {
                status: 401,
                data: { code: 401, message: "Incorrect admin password.", requestId: "req-123" },
            },
        });
        const { result } = renderHook(() => useDataPurge(enUS.dataPurge.messages));
        await waitFor(() => expect(result.current.scopesLoading).toBe(false));
        act(() => {
            result.current.setAdminPassword("wrong-password");
            result.current.advancePurgeStep(3);
        });

        let accepted: boolean | undefined;
        await act(async () => {
            accepted = await result.current.handleAuthorise();
        });

        expect(accepted).toBe(false);
        expect(result.current.purgeStep).toBe(3);
        expect(result.current.authoriseError).toMatchObject({
            code: 401,
            message: "Incorrect admin password.",
            requestId: "req-123",
        });
    });

    it("shows a useful fallback when the request has no server response", async () => {
        vi.mocked(dataPurgeApi.authorise).mockRejectedValue(new Error("Network Error"));
        const { result } = renderHook(() => useDataPurge(enUS.dataPurge.messages));
        await waitFor(() => expect(result.current.scopesLoading).toBe(false));
        act(() => result.current.setAdminPassword("password"));

        await act(async () => {
            await result.current.handleAuthorise();
        });

        expect(result.current.authoriseError?.message).toBe(enUS.dataPurge.messages.authorisationFailed);
        renderWithProviders(<PurgeStepperModal hook={{ ...result.current, purgeModalOpen: true, purgeStep: 3 }} text={enUS.dataPurge.components} />, { withVersion: false });
        expect(screen.getByText("Password could not be verified.")).toBeInTheDocument();
        expect(screen.queryByText("That password doesn't match our records.")).not.toBeInTheDocument();
    });
});
