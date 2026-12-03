/**
 * vite.harness.config.ts — serves the TEST-ONLY contrast harnesses
 * (e2e/fixtures/*-harness.html) for button-contrast / focus-contrast specs.
 *
 * The app itself runs on Next.js; Next cannot serve ad-hoc HTML entries without
 * shipping them in the export. Vite (already present for Vitest) serves them on
 * :5174 from the project root, with Tailwind via postcss.config.mjs and the same
 * `@/` alias. Never part of a production build.
 */
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
    root,
    plugins: [react()],
    resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
    define: { "process.env.NEXT_PUBLIC_PACKAGE_VERSION": JSON.stringify("e2e"), "process.env.NODE_ENV": JSON.stringify("development") },
    server: { host: "localhost", port: 5174, strictPort: true },
});
