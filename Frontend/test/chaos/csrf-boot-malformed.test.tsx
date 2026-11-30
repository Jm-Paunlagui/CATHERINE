/**
 * Chaos — the CSRF boot endpoint answers 200 with a non-JSON body.
 *
 * The tree must still render (non-blocking boot), a mutation must be rejected tokenless without
 * reaching its endpoint, and the boot failure must route to the outage page.
 */
import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CsrfBootRedirect } from "@/app/providers/CsrfBootRedirect";
import { CsrfProvider } from "@/contexts/security/CsrfContext";
import httpClient from "@/lib/http/HttpClient";
import csrfService from "@/lib/security/CsrfService";
import { _resetServerStatusForTests } from "@/utils/serverStatus";
import { ok } from "@test/helpers/fixtures/contract";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";

const hardReplace = vi.hoisted(() => vi.fn());

vi.mock("@/lib/navigation/hard", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/lib/navigation/hard")>();
    return { ...actual, hardReplace };
});

interface CsrfInternals {
    _retryDelay: number;
}
const internals = csrfService as unknown as CsrfInternals;

let probeHits = 0;

beforeEach(() => {
    probeHits = 0;
    hardReplace.mockClear();
    internals._retryDelay = 1;
    csrfService.clearToken();
    csrfService._resetBootForTests();
    window.history.pushState(null, "", "/de/dashboard/");
    server.use(
        http.get(apiUrl("csrf/token"), () => new HttpResponse("<html>not json</html>", { status: 200, headers: { "Content-Type": "text/html" } })),
        http.post(apiUrl("probe/x"), () => {
            probeHits += 1;
            return HttpResponse.json(ok("done", {}));
        }),
    );
});

afterEach(() => {
    csrfService.clearToken();
    csrfService._resetBootForTests();
    _resetServerStatusForTests();
    window.history.pushState(null, "", "/");
});

describe("Chaos — malformed CSRF boot response", () => {
    it("still renders the child, rejects a POST tokenless, and redirects to the outage page", async () => {
        render(
            <CsrfProvider>
                <CsrfBootRedirect />
                <span>child</span>
            </CsrfProvider>,
        );
        expect(screen.getByText("child")).toBeInTheDocument();

        await expect(httpClient.post("probe/x", {})).rejects.toThrow("CSRF token required but unavailable");
        expect(probeHits).toBe(0);

        await waitFor(() => expect(hardReplace).toHaveBeenCalledWith("/service-is-currently-unavailable"));
        expect(screen.getByText("child")).toBeInTheDocument();
    });
});
