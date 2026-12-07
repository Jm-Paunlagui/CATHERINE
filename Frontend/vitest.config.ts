/**
 * vitest.config.ts — Frontend test harness (standalone; Next.js builds the app).
 *
 * - `@/` and `@test/` aliases mirror tsconfig paths.
 * - `pool: "forks"` + `fileParallelism: false`: module-scoped singletons
 *   (HttpClient, CsrfService, AuthService's cache) would otherwise race
 *   across workers and produce order-dependent failures.
 * - NEXT_PUBLIC_* values are set in `test.env`, the same names Next inlines at build.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@test": fileURLToPath(new URL("./test", import.meta.url)),
            "@": fileURLToPath(new URL("./src", import.meta.url)),
            // `server-only` is resolved by Next's bundler in the app; Vitest needs the no-op build.
            "server-only": fileURLToPath(new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url)),
        },
    },
    test: {
        environment: "jsdom",
        globals: true,
        env: {
            NEXT_PUBLIC_API_BASE_URL: "http://localhost:3000/api/v1/",
            NEXT_PUBLIC_PACKAGE_VERSION: pkg.version,
        },
        setupFiles: ["test/helpers/polyfills.ts", "test/helpers/setup.ts"],
        pool: "forks",
        fileParallelism: false,
        css: false,
        include: ["test/**/*.test.{ts,tsx}"],
        exclude: ["**/node_modules/**", "test/built/**"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html"],
            include: ["src/**/*.{ts,tsx}"],
            exclude: ["src/app/**/page.tsx", "src/assets/**", "src/i18n/dictionaries/**"],
            // Floors just under the measured figures, so coverage cannot slip. Raise them as it grows.
            thresholds: { statements: 70, branches: 60, functions: 69, lines: 73 },
        },
    },
});
