/**
 * playwright.out.config.ts — real-browser checks against the BUILT static export (`out/`).
 *
 * Needs `bun run build` first. Serves `out/` with `serve` on :5174 and runs e2e-out/*.spec.ts, which
 * mock the API with `page.route`, so no backend is required. Set PW_CHANNEL=msedge when Chromium is
 * not downloaded (same switch as playwright.config.ts).
 */
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "./e2e-out",
    timeout: 45_000,
    expect: { timeout: 20_000 },
    fullyParallel: false,
    reporter: [["list"]],
    use: {
        baseURL: "http://localhost:5174",
        trace: "on-first-retry",
    },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) },
        },
    ],
    webServer: {
        command: "bunx serve out -l 5174",
        url: "http://localhost:5174/en-US/home/",
        reuseExistingServer: true,
        timeout: 60_000,
    },
});
