/**
 * vitest.built.config.ts — checks that run against the BUILT static export (`out/`), not the source.
 *
 * Kept separate from vitest.config.ts: these tests need `bun run build` first and are excluded from the
 * normal run (`test/built/**`). Run with `bun run test:built`.
 */
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        alias: {
            "@test": fileURLToPath(new URL("./test", import.meta.url)),
            "@": fileURLToPath(new URL("./src", import.meta.url)),
            "server-only": fileURLToPath(new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url)),
        },
    },
    test: {
        environment: "node",
        include: ["test/built/**/*.test.ts"],
        pool: "forks",
        fileParallelism: false,
    },
});
