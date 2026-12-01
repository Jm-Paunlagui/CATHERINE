/**
 * hydration.spec.ts — the BUILT export hydrates cleanly in a real browser.
 *
 * For each public / error / protected / 404 page: no hydration error reaches the console or `pageerror`,
 * and the pre-paint theme script has set `html[data-theme=dark]` by DOMContentLoaded (stored pref = dark).
 * Also: an API outage at boot (csrf/token aborted) redirects to the outage page and keeps the locale.
 *
 * Every backend call is mocked with `page.route`; nothing real is touched.
 */
import { expect, test, type Page, type Route } from "@playwright/test";

const PAGES = [
    "/en-US/home/",
    "/de/about/help/",
    "/de/about/changelog/",
    "/en-PH/auth/",
    "/de/too-many-requests/",
    "/de/service-is-currently-unavailable/",
    "/de/dashboard/",
    "/de/nope/",
    "/de/about/money/",
    "/de/about/getting-started/",
    "/de/about/mira-orm/",
    "/de/about/cors-setup/",
    "/de/about/database-connection/",
    "/de/bad-request/",
    "/de/unauthorized/",
    "/de/page-not-found/",
    "/de/login-timeout/",
    "/de/invalid-token/",
    "/de/signature-mismatch/",
];

const HYDRATION_RE = /hydrat|Minified React error #(418|419|421|422|423|425)/i;

const CORS = (origin: string): Record<string, string> => ({
    "access-control-allow-origin": origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
});

async function mockApi(page: Page, { csrf = "ok" }: { csrf?: "ok" | "abort" } = {}): Promise<void> {
    await page.route("**/api/v1/**", async (route: Route) => {
        const request = route.request();
        const origin = request.headers()["origin"] ?? "http://localhost:5174";
        const headers = CORS(origin);
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        const url = request.url();
        if (url.includes("/csrf/token")) {
            if (csrf === "abort") return route.abort("connectionrefused");
            return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ success: true, token: "e2e-token", expiresIn: 3_600_000, refreshIn: 3_000_000 }) });
        }
        if (url.includes("/auth/me")) {
            return route.fulfill({ status: 401, headers, contentType: "application/json", body: JSON.stringify({ status: "error", code: 401, message: "Authentication required.", error: { type: "AuthenticationError" } }) });
        }
        return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ status: "success", code: 200, message: "ok", data: null }) });
    });
}

/** Seeds dark/top prefs and a signed-in HINT (auth/me still answers 401), plus an error-page payload on the matching page. */
async function seedStorage(page: Page): Promise<void> {
    await page.addInitScript(() => {
        localStorage.setItem("aumovio-personalize", JSON.stringify({ mode: "dark", transparency: false, palette: "aumovio-orange", customColor: null }));
        localStorage.setItem("aumovio-layout", "top");
        localStorage.setItem("help_assistant_hint_seen", "true");
        localStorage.setItem("user_session", "1");
        localStorage.setItem("user_display", JSON.stringify({ firstName: "E", lastName: "Two", userId: "e2e.user" }));
        sessionStorage.setItem("app_ver", "9.9.9");
        const path = location.pathname;
        if (path.includes("/too-many-requests")) sessionStorage.setItem("app.errorPage.payload", JSON.stringify({ code: 429, title: null, message: null, requestId: null, retryAfter: 90, returnTo: "/dashboard" }));
        if (path.includes("/service-is-currently-unavailable")) sessionStorage.setItem("app.errorPage.payload", JSON.stringify({ code: 523, title: null, message: null, requestId: null, retryAfter: null, returnTo: "/dashboard" }));
    });
}

function collectHydrationErrors(page: Page): string[] {
    const found: string[] = [];
    page.on("console", (msg) => {
        if ((msg.type() === "error" || msg.type() === "warning") && HYDRATION_RE.test(msg.text())) found.push(`console.${msg.type()}: ${msg.text()}`);
    });
    page.on("pageerror", (err) => {
        if (HYDRATION_RE.test(err.message)) found.push(`pageerror: ${err.message}`);
    });
    return found;
}

for (const url of PAGES) {
    test(`hydrates without errors: ${url}`, async ({ page }) => {
        await mockApi(page);
        await seedStorage(page);
        const errors = collectHydrationErrors(page);

        await page.goto(url, { waitUntil: "domcontentloaded" });
        // The static boot script ran before first paint.
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark", { timeout: 2_000 });

        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(800); // let the post-hydration re-render and effects settle

        expect(errors).toEqual([]);
        // Post-hydration the stored theme still wins.
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    });
}

test("API down at boot redirects to the outage page and keeps the locale", async ({ page }) => {
    await mockApi(page, { csrf: "abort" });
    await page.addInitScript(() => {
        localStorage.removeItem("user_session");
    });
    await page.goto("/de/home/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/de\/service-is-currently-unavailable\/$/, { timeout: 30_000 });
});
