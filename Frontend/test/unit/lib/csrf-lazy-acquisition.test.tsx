/**
 * csrf-lazy-acquisition.test.tsx — F2 fix 1: no CSRF network traffic at import/construct time.
 *
 * Importing HttpClient (directly or via AuthService on the 404 page) must make ZERO
 * `csrf/token` requests. The token is fetched by CsrfProvider at boot, or — safety net —
 * once, before the first mutating request when none is held yet.
 */

import { render, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TEST_CSRF_TOKEN } from "@test/helpers/msw/handlers/csrf.handlers";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";
import "@test/helpers/renderWithProviders"; // matchMedia shim for ThemeProvider

let tokenRequests = 0;
let postHeaders: string[] = [];

beforeEach(() => {
    tokenRequests = 0;
    postHeaders = [];
    server.events.on("request:start", ({ request }) => {
        if (new URL(request.url).pathname.endsWith("/csrf/token")) tokenRequests += 1;
    });
    server.use(
        http.post(apiUrl("widgets"), ({ request }) => {
            postHeaders.push(request.headers.get("x-csrf-token") ?? "");
            return HttpResponse.json({ status: "success", code: 200, message: "ok", requestId: null, data: {} });
        }),
    );
});

afterEach(() => {
    server.events.removeAllListeners();
    vi.resetModules();
});

describe("CSRF acquisition is lazy", () => {
    it("importing HttpClient makes zero csrf/token requests", async () => {
        vi.resetModules();
        await import("@/lib/http/HttpClient");
        await new Promise((r) => setTimeout(r, 50));
        expect(tokenRequests).toBe(0);
    });

    it("rendering PageNotFound alone makes zero csrf/token requests", async () => {
        vi.resetModules();
        // Providers are imported AFTER resetModules so they share the view's module graph.
        const { PageNotFound } = await import("@/views/errors/ClientErrorResponses");
        const { MemoryNavigationProvider } = await import("@/lib/navigation");
        const { ThemeProvider } = await import("@/contexts/theme/ThemeContext");
        const { LocaleProvider } = await import("@/i18n/LocaleProvider");
        const { getDictionary } = await import("@/i18n/dictionaries");
        const dict = getDictionary("en");
        const { getByText } = render(
            <LocaleProvider locale="en" dict={dict}>
                <MemoryNavigationProvider initialEntries={["/nope"]}>
                    <ThemeProvider>
                        <PageNotFound />
                    </ThemeProvider>
                </MemoryNavigationProvider>
            </LocaleProvider>,
        );
        expect(getByText(dict.errors[404].title)).toBeTruthy();
        await new Promise((r) => setTimeout(r, 50));
        expect(tokenRequests).toBe(0);
    });

    it("first POST without a token fetches exactly one token first and sends it", async () => {
        vi.resetModules();
        const { default: httpClient } = await import("@/lib/http/HttpClient");
        const { default: csrf } = await import("@/lib/security/CsrfService");
        csrf.clearToken();
        expect(tokenRequests).toBe(0);

        await httpClient.post("widgets", { a: 1 });
        await waitFor(() => expect(postHeaders).toHaveLength(1));
        expect(tokenRequests).toBe(1);
        expect(postHeaders[0]).toBe(TEST_CSRF_TOKEN);

        await httpClient.post("widgets", { a: 2 });
        expect(tokenRequests).toBe(1);
    });
});
