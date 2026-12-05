// @vitest-environment node
/**
 * A1 — public pages server-render real markup and hydrate with NO mismatch.
 *
 * The server pass runs without `window` (node env); the client pass hydrates that HTML in JSDOM with
 * dark/top prefs, a "signed-in" storage hint and error-page payloads seeded. Asserts no recoverable
 * error and no hydration console.error, then that the stored values apply after hydration.
 */
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { NotFoundScreen } from "@/app/providers/NotFoundScreen";
import { ThemeProvider } from "@/contexts/theme/ThemeContext";
import HomePage from "@/features/home/Home.page";
import LoginPage from "@/features/auth/Login.page";
import HelpPage from "@/features/support/help/Help.page";
import ProtectedRoute from "@/components/routing/ProtectedRoute";
import DashboardView from "@/features/dashboard/Dashboard.view";
import dashboardText from "@/features/dashboard/i18n/en-US";
import { getAllDictionaries, getDictionary } from "@/i18n/dictionaries";
import { MemoryNavigationProvider } from "@/lib/navigation";
import { useLayout } from "@/contexts/layout/LayoutContext";
import { ALL_ROLES } from "@/types/auth";
import { resetErrorPagePayloadCache } from "@/utils/storage";
import { getErrorServiceText } from "@/views/errors/i18n";
import { ServiceUnavailable, TooManyRequests } from "@/views/errors/ClientErrorResponses";
import { ok } from "@test/helpers/fixtures/contract";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";
import { appTree, hydrateInJsdom, renderServerHtml, type HydrateResult } from "@test/helpers/prerenderHarness";

const HYDRATION_RE = /hydrat|did not match|server rendered|#418|#423|#425/i;

const SEED_LOCAL = {
    "aumovio-personalize": JSON.stringify({ mode: "dark", transparency: false, palette: "aumovio-orange", customColor: null }),
    "aumovio-layout": "top",
    help_assistant_hint_seen: "true",
    user_session: "1",
    user_display: JSON.stringify({ firstName: "E", lastName: "Two", userId: "e2e.user" }),
};

function LayoutProbe() {
    return <output data-testid="layout-probe">{useLayout().layout}</output>;
}

let active: HydrateResult | null = null;

beforeEach(() => {
    server.use(http.get(apiUrl("changelog/public/latest"), () => HttpResponse.json(ok("ok", null))));
});

afterEach(async () => {
    await active?.unmount();
    active = null;
});

function expectClean(result: HydrateResult): void {
    expect(result.recoverable).toEqual([]);
    expect(result.consoleErrors.filter((m) => HYDRATION_RE.test(m))).toEqual([]);
}

describe("public prerender → hydration (no mismatch)", () => {
    it("/de/about/help/ HelpPage", async () => {
        const element = appTree(
            <>
                <HelpPage lang="de" />
                <LayoutProbe />
            </>,
            { locale: "de", url: "/de/about/help/" },
        );
        const html = renderServerHtml(element);
        expect(html).toContain("Hilfecenter");
        expect(html).toContain("Hilfe");
        active = await hydrateInJsdom(html, element, { url: "/de/about/help/", seed: { local: SEED_LOCAL, session: { app_ver: "9.9.9" } } });

        expectClean(active);
        expect(active.document.documentElement.dataset.theme).toBe("dark");
        expect(active.document.querySelector('[data-testid="layout-probe"]')?.textContent).toBe("top");
        expect(active.document.documentElement.getAttribute("data-transparency")).toBe("off");
    });

    it("negative control: tampered server HTML IS reported (the harness can fail)", async () => {
        const element = appTree(<HelpPage lang="de" />, { locale: "de", url: "/de/about/help/" });
        const html = renderServerHtml(element).replace("Finden Sie Antworten auf häufige Fragen zu CATHERINE", "TAMPERED SERVER TEXT");
        active = await hydrateInJsdom(html, element, { url: "/de/about/help/", seed: { local: SEED_LOCAL } });
        expect(active.recoverable.length + active.consoleErrors.filter((m) => HYDRATION_RE.test(m)).length).toBeGreaterThan(0);
    });

    it("/en/home/ HomePage", async () => {
        const element = appTree(<HomePage lang="en" />, { locale: "en", url: "/en/home/" });
        const html = renderServerHtml(element);
        active = await hydrateInJsdom(html, element, { url: "/en/home/", seed: { local: SEED_LOCAL } });
        expectClean(active);
        expect(active.document.documentElement.dataset.theme).toBe("dark");
    });

    it("/de/auth/ LoginPage (random subtitle is applied after hydration)", async () => {
        const element = appTree(<LoginPage lang="de" />, { locale: "de", url: "/de/auth/" });
        const html = renderServerHtml(element);
        active = await hydrateInJsdom(html, element, { url: "/de/auth/", seed: { local: SEED_LOCAL } });
        expectClean(active);
    });

    it("/de/too-many-requests/ with a stashed payload: countdown and title come from the payload AFTER hydration", async () => {
        const element = appTree(<TooManyRequests serviceText={getErrorServiceText("de")} />, { locale: "de", url: "/de/too-many-requests/" });
        const html = renderServerHtml(element);
        const payload = JSON.stringify({ code: 429, title: "Payload throttle title", message: null, requestId: null, retryAfter: 90, returnTo: "/dashboard" });
        resetErrorPagePayloadCache(); // the memo was filled (null) by the server pass
        active = await hydrateInJsdom(html, element, { url: "/de/too-many-requests/", seed: { local: SEED_LOCAL, session: { "app.errorPage.payload": payload } } });

        expectClean(active);
        const text = active.document.body.textContent ?? "";
        expect(text).toContain("Payload throttle title");
        expect(text).toMatch(/1:(30|29|28)/);
    });

    it("/de/service-is-currently-unavailable/", async () => {
        const element = appTree(<ServiceUnavailable serviceText={getErrorServiceText("de")} />, { locale: "de", url: "/de/service-is-currently-unavailable/" });
        const html = renderServerHtml(element);
        const payload = JSON.stringify({ code: 523, title: null, message: null, requestId: null, retryAfter: null, returnTo: "/dashboard" });
        resetErrorPagePayloadCache();
        active = await hydrateInJsdom(html, element, { url: "/de/service-is-currently-unavailable/", seed: { local: SEED_LOCAL, session: { "app.errorPage.payload": payload } } });
        expectClean(active);
    });

    it("/de/dashboard/ protected layout prerenders only the loading screen", async () => {
        const element = appTree(
            <ProtectedRoute role={ALL_ROLES}>
                <DashboardView text={dashboardText} />
            </ProtectedRoute>,
            { locale: "de", url: "/de/dashboard/" },
        );
        const html = renderServerHtml(element);
        // First loading phrase is deterministic (identity order) and localised.
        const phrase = getDictionary("de").sharedControls.loadingScreen.titles[0]!;
        expect(html).toContain(phrase.prefix);
        expect(html).toContain(`>${phrase.highlight}</span>`);
        expect(html).not.toContain(dashboardText.quickAccess);
        active = await hydrateInJsdom(html, element, { url: "/de/dashboard/", seed: { local: SEED_LOCAL } });
        expectClean(active);
    });

    it("404 at /de/nope/ prerenders English and turns German after hydration", async () => {
        const dictionaries = getAllDictionaries();
        const element = (
            <MemoryNavigationProvider initialEntries={["/de/nope/"]}>
                <ThemeProvider>
                    <NotFoundScreen dictionaries={dictionaries} />
                </ThemeProvider>
            </MemoryNavigationProvider>
        );
        const html = renderServerHtml(element);
        expect(html).toContain(dictionaries["en"].errors[404].title);
        active = await hydrateInJsdom(html, element, { url: "/de/nope/", seed: { local: SEED_LOCAL } });
        expectClean(active);
        expect(active.document.body.textContent).toContain(dictionaries.de.errors[404].title);
    });
});
