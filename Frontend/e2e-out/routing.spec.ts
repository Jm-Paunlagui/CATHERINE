/**
 * routing.spec.ts — real-browser routing and content checks against the BUILT static export (E3).
 *
 *   - public pages show their real content after hydration (not the loading screen)
 *   - a missing path gets HTTP 404 and the 404 screen localises to the URL locale
 *   - the Select-based locale picker keeps the path and query
 *   - "/" redirects to the browser's best locale; "/<lang>/" redirects to its home
 *   - a throttled CSRF boot redirects to /too-many-requests under the same locale
 *   - the Help Assistant panel and the Personalize modal load their lazy chunks only on open
 *
 * Every backend call is mocked with `page.route`; nothing real is touched.
 */
import { expect, test, type Page } from "@playwright/test";

import { mockApi } from "./mockApi";

async function seedPrefs(page: Page): Promise<void> {
    await page.addInitScript(() => {
        localStorage.setItem("aumovio-layout", "top");
        localStorage.setItem("help_assistant_hint_seen", "true");
    });
}

test.beforeEach(async ({ page }) => {
    await mockApi(page);
    await seedPrefs(page);
});

test.describe("public routes render real content", () => {
    const CASES = [
        { url: "/de/home/", heading: "Cybersicherheit im Zeitalter der KI" },
        { url: "/de/about/help/", heading: "Hilfecenter" },
        { url: "/en/about/getting-started/", heading: "Set up the CATHERINE Template" },
        { url: "/de/about/getting-started/", heading: "Die CATHERINE-Vorlage einrichten" },
        { url: "/en/about/money/", text: "Serialises as a STRING everywhere, never a number." },
    ] as const;

    for (const c of CASES) {
        test(c.url, async ({ page }) => {
            await page.goto(c.url);
            await page.waitForLoadState("networkidle");
            if ("heading" in c) await expect(page.getByRole("heading", { name: c.heading, exact: true }).first()).toBeVisible();
            else await expect(page.getByText(c.text).first()).toBeVisible();
            await expect(page.getByText("Keeping", { exact: false })).toHaveCount(0);
        });
    }
});

test("a missing path answers 404 and the 404 screen follows the URL locale", async ({ page }) => {
    const response = await page.goto("/de/does-not-exist/");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Im Nirgendwo verloren." })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page).toHaveTitle("Seite nicht gefunden · CATHERINE");
});

test("the Italian route localizes shell metadata and feature copy", async ({ page }) => {
    await page.goto("/it/home/");
    await expect(page.locator("html")).toHaveAttribute("lang", "it");
    await expect(page).toHaveTitle("Home · CATHERINE");
    await expect(page.getByRole("heading", { name: "La cybersecurity nell'era dell'IA" })).toBeVisible();
});

test("the locale picker switches locale and keeps path + query", async ({ page }) => {
    await page.goto("/en/about/getting-started/?from=e2e");
    await page.waitForLoadState("networkidle");
    const picker = page.locator("[data-testid=locale-switcher]:visible").first();
    await picker.getByRole("button").click();
    await picker.locator("li", { hasText: "Deutsch" }).click();

    await expect(page).toHaveURL(/\/de\/about\/getting-started\/\?from=e2e$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.getByRole("heading", { name: "Die CATHERINE-Vorlage einrichten" })).toBeVisible();
});

test("mobile navigation disclosure closes on Escape and restores trigger focus", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en/home/");
    const trigger = page.locator('button[aria-controls="mobile-navigation"]');

    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toHaveAccessibleName("Open main menu");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toHaveAccessibleName("Close main menu");
    await expect(page.locator("#mobile-navigation")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
    await expect(page.locator("#mobile-navigation")).toBeHidden();
});

test("Next Link prefetch serves the target page segment", async ({ page }) => {
    const segmentPath = "/en/about/getting-started/__next.$d$lang.about.getting-started.__PAGE__.txt";
    const prefetch = page.waitForResponse((response) => new URL(response.url()).pathname === segmentPath);
    await page.goto("/en/home/");
    await page
        .getByRole("link", { name: /Getting Started/i })
        .first()
        .hover();
    const response = await prefetch;
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^text\/plain\b/);
});

test.describe("root redirect picks the browser locale", () => {
    test.describe("de-AT browser", () => {
        test.use({ locale: "de-AT" });
        test("/ → /de/home/ and keeps the query", async ({ page }) => {
            await page.goto("/?utm=x");
            await expect(page).toHaveURL(/\/de\/home\/\?utm=x$/);
            await expect(page.locator("html")).toHaveAttribute("lang", "de");
        });
    });

    test.describe("fil-PH browser", () => {
        test.use({ locale: "fil-PH" });
        test("/ → /en/home/", async ({ page }) => {
            await page.goto("/");
            await expect(page).toHaveURL(/\/en\/home\/$/);
        });
    });

    test.describe("it-IT browser", () => {
        test.use({ locale: "it-IT" });
        test("/ → /it/home/", async ({ page }) => {
            await page.goto("/");
            await expect(page).toHaveURL(/\/it\/home\/$/);
        });
    });

    test.describe("unsupported browser locale", () => {
        test.use({ locale: "ja-JP" });
        test("/ → default /en/home/", async ({ page }) => {
            await page.goto("/");
            await expect(page).toHaveURL(/\/en\/home\/$/);
        });
    });
});

test("/<lang>/ redirects to that locale's home", async ({ page }) => {
    await page.goto("/en/");
    await expect(page).toHaveURL(/\/en\/home\/$/);
});

test("a throttled CSRF boot redirects to /too-many-requests and keeps the locale", async ({ page }) => {
    await page.unrouteAll();
    await mockApi(page, { csrf: "429" });
    await page.goto("/en/about/getting-started/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/en\/too-many-requests\/$/, { timeout: 30_000 });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test.describe("lazy chunks load on first open, not on first paint", () => {
    interface ScriptLog {
        bodies: string[];
        pending: number;
    }

    function recordScripts(page: Page): ScriptLog {
        const log: ScriptLog = { bodies: [], pending: 0 };
        page.on("response", (response) => {
            if (!response.url().endsWith(".js")) return;
            log.pending += 1;
            response.text().then(
                (body) => {
                    log.bodies.push(body);
                    log.pending -= 1;
                },
                () => {
                    log.pending -= 1;
                },
            );
        });
        return log;
    }

    /** All first-paint script bodies are read, so a negative check below is not vacuous. */
    async function settled(log: ScriptLog): Promise<void> {
        await expect.poll(() => log.pending).toBe(0);
        expect(log.bodies.length).toBeGreaterThan(0);
    }

    test("Help Assistant panel + corpus", async ({ page }) => {
        const scripts = recordScripts(page);
        const corpus: string[] = [];
        page.on("request", (request) => {
            if (request.url().endsWith("/help-articles.json")) corpus.push(new URL(request.url()).pathname);
        });
        await page.goto("/de/home/");
        await page.waitForLoadState("networkidle");
        const fab = page.getByRole("button", { name: /(Ctrl|Strg)\+K/ });
        await expect(fab).toBeVisible();
        await settled(scripts);
        expect(scripts.bodies.some((s) => s.includes("help-assistant-subtitle"))).toBe(false);
        expect(corpus).toEqual([]);

        await fab.click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await expect.poll(() => scripts.bodies.some((s) => s.includes("help-assistant-subtitle"))).toBe(true);
        await expect.poll(() => corpus).toEqual(["/de/help-articles.json"]);
    });

    // A layout class only PersonalizeModal uses. UI copy is no marker: it reaches the page as props, not in the lazy chunk.
    const PERSONALIZE_CHUNK_MARKER = "-mx-6 -mb-5 flex overflow-hidden";

    test("Personalize modal", async ({ page }) => {
        const scripts = recordScripts(page);
        await page.goto("/en/home/");
        await page.waitForLoadState("networkidle");
        const button = page.getByRole("button", { name: "Personalize" }).first();
        await expect(button).toBeVisible();
        await settled(scripts);
        expect(scripts.bodies.some((s) => s.includes(PERSONALIZE_CHUNK_MARKER))).toBe(false);

        await button.click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await expect.poll(() => scripts.bodies.some((s) => s.includes(PERSONALIZE_CHUNK_MARKER))).toBe(true);
    });
});
