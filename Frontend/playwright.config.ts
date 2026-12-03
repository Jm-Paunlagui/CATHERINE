/**
 * playwright.config.ts — Minimal Playwright harness for the checks JSDOM cannot
 * cover: rendered colour contrast (button / focus-ring specs) and real-browser
 * navigation flows (smart-home spec). Single chromium project.
 *
 * reducedMotion is left at the BROWSER DEFAULT (not forced to `reduce`).
 *
 * webServer runs `bun run dev` on :5173 with reuseExistingServer:true, so it
 * ATTACHES to an already-running dev server if you have one, and only spawns a
 * fresh one otherwise. Every spec mocks the API, so no backend is needed.
 */
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./e2e",
    // One motion sample plus a settle check — keep the per-test budget generous
    // enough for a cold dev-server first paint, but not so long a genuine hang
    // wastes minutes.
    timeout: 30_000,
    expect: { timeout: 10_000 },
    fullyParallel: false,
    reporter: [["list"]],
    use: {
        baseURL: "http://localhost:5173",
        trace: "on-first-retry",
        // Intentionally NOT set to "reduce" — we want to observe the wave move.
    },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) },
        },
    ],
    webServer: [
        {
            command: "bun run dev",
            url: "http://localhost:5173/en-US/",
            reuseExistingServer: true,
            timeout: 120_000,
        },
        {
            // Contrast harnesses (test-only HTML entries) — see e2e/vite.harness.config.ts.
            command: "bunx --bun vite --config e2e/vite.harness.config.ts",
            url: "http://localhost:5174/e2e/fixtures/button-harness.html",
            reuseExistingServer: true,
            timeout: 60_000,
        },
    ],
});
