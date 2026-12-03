/**
 * Segment conventions — src/app/[lang]/error.tsx (there is deliberately no [lang]/loading.tsx; see AppShell).
 *
 * error.tsx is driven as Next drives it: `{ error, reset }` props. clientLogger is the one mocked
 * boundary (its HTTP round trip is covered by test/reliability/error-boundary.test.tsx).
 */
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import LocaleError from "@/app/[lang]/error";
import clientLogger from "@/utils/clientLogger";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

vi.mock("@/utils/clientLogger", () => ({ default: { error: vi.fn() } }));

const logError = vi.mocked(clientLogger.error);

const SECRET = "SECRET-INTERNAL-DETAIL-42";

afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
});

describe("[lang]/error.tsx", () => {
    it("renders the shared fallback and reports to clientLogger exactly once", async () => {
        logError.mockResolvedValue(null);
        const error = new Error(SECRET);
        const { rerender } = renderWithProviders(<LocaleError error={error} reset={() => {}} />);

        expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
        await waitFor(() => expect(logError).toHaveBeenCalledTimes(1));
        expect(logError).toHaveBeenCalledWith(error, undefined);

        // Re-render with the same error: no second report.
        rerender(<LocaleError error={error} reset={() => {}} />);
        expect(logError).toHaveBeenCalledTimes(1);
    });

    it("shows the server-assigned Request ID returned by clientLogger", async () => {
        logError.mockResolvedValue("req-from-server-123");
        renderWithProviders(<LocaleError error={new Error("x")} reset={() => {}} />);
        expect(await screen.findByText(/req-from-server-123/)).toBeInTheDocument();
    });

    it("shows a Request ID already attached to the error (HttpClient) without waiting", () => {
        logError.mockResolvedValue(null);
        const error = Object.assign(new Error("x"), { requestId: "req-attached-9" });
        renderWithProviders(<LocaleError error={error} reset={() => {}} />);
        expect(screen.getByText(/req-attached-9/)).toBeInTheDocument();
    });

    it("never renders the error message or stack in production (CWE-209)", async () => {
        vi.stubEnv("NODE_ENV", "production");
        logError.mockResolvedValue(null);
        const { container } = renderWithProviders(<LocaleError error={new Error(SECRET)} reset={() => {}} />);
        await waitFor(() => expect(logError).toHaveBeenCalledTimes(1));
        expect(container.textContent).not.toContain(SECRET);
        expect(container.querySelector("pre")).toBeNull();
        expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    });

    it("shows the message in development only", () => {
        logError.mockResolvedValue(null);
        renderWithProviders(<LocaleError error={new Error(SECRET)} reset={() => {}} />);
        expect(screen.getByText(SECRET)).toBeInTheDocument();
    });

    it("calls reset() when 'Try again' is clicked", async () => {
        logError.mockResolvedValue(null);
        const reset = vi.fn();
        renderWithProviders(<LocaleError error={new Error("x")} reset={reset} />);
        await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
        expect(reset).toHaveBeenCalledTimes(1);
    });

    it("tolerates a non-Error thrown value", async () => {
        logError.mockResolvedValue(null);
        renderWithProviders(<LocaleError error={"just a string"} reset={() => {}} />);
        expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
        await waitFor(() => expect(logError).toHaveBeenCalledTimes(1));
    });
});
