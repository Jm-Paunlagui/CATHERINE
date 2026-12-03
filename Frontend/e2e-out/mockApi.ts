/**
 * mockApi.ts — shared `page.route` mock of the Express API for specs that run against the built `out/`.
 *
 * csrf: "ok" answers a token; "abort" refuses the connection (outage); "429" throttles with Retry-After.
 * /auth/me always answers 401 (signed out). Every other call is a generic success envelope.
 */
import type { Page, Route } from "@playwright/test";

export type CsrfMode = "ok" | "abort" | "429";

const CORS = (origin: string): Record<string, string> => ({
    "access-control-allow-origin": origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "*",
    "access-control-expose-headers": "Retry-After, X-Request-ID",
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
});

export async function mockApi(page: Page, { csrf = "ok" }: { csrf?: CsrfMode } = {}): Promise<void> {
    await page.route("**/api/v1/**", async (route: Route) => {
        const request = route.request();
        const origin = request.headers()["origin"] ?? "http://localhost:5174";
        const headers = CORS(origin);
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        const url = request.url();
        if (url.includes("/csrf/token")) {
            if (csrf === "abort") return route.abort("connectionrefused");
            if (csrf === "429") {
                return route.fulfill({
                    status: 429,
                    headers: { ...headers, "retry-after": "30" },
                    contentType: "application/json",
                    body: JSON.stringify({ status: "error", code: 429, title: "Too Many Requests", message: "Slow down.", error: { type: "RateLimitError" } }),
                });
            }
            return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ success: true, token: "e2e-token", expiresIn: 3_600_000, refreshIn: 3_000_000 }) });
        }
        if (url.includes("/auth/me")) {
            return route.fulfill({ status: 401, headers, contentType: "application/json", body: JSON.stringify({ status: "error", code: 401, message: "Authentication required.", error: { type: "AuthenticationError" } }) });
        }
        return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ status: "success", code: 200, message: "ok", data: null }) });
    });
}
