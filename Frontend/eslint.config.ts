/**
 * eslint.config.ts — flat config for the Next.js + TypeScript frontend.
 *
 * - typescript-eslint `recommended` (syntax-level, not type-aware: fast, and the
 *   strict compiler already does the type work). `@typescript-eslint/no-unused-vars`
 *   understands JSX, so the old custom `local/jsx-uses-vars` rule is gone.
 * - @next/next core-web-vitals rules, react-hooks rules (incl. the React Compiler set).
 * - Legacy `// @ts-nocheck` files (docs/ts-migration.md) are linted too; the
 *   `no-explicit-any` / `ban-ts-comment` noise they produce is relaxed ONLY for
 *   files still carrying the marker — see TS_MIGRATION_LEGACY below.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import reactHooks from "eslint-plugin-react-hooks";
import type { ESLint, Linter } from "eslint";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

const MARKER = "@ts-nocheck — TS-MIGRATION";

/** Files still on the TS-migration list — relaxed rules until they are typed. */
function legacyFiles(): string[] {
    const out: string[] = [];
    const walk = (dir: string): void => {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, e.name);
            if (e.isDirectory()) walk(full);
            else if (/\.tsx?$/.test(e.name) && readFileSync(full, "utf8").startsWith(`// ${MARKER}`)) out.push(full);
        }
    };
    for (const root of ["src", "test", "e2e", "e2e-out"]) walk(root);
    return out;
}

const TS_MIGRATION_LEGACY = legacyFiles();

// The published types of these two plugins do not line up with ESLint's `Plugin`
// type (their `configs` shapes differ), though both are valid flat-config plugins at
// runtime. Narrow them once here instead of loosening the whole config.
const NEXT_PLUGIN = nextPlugin as unknown as ESLint.Plugin;
const REACT_HOOKS_PLUGIN = reactHooks as unknown as ESLint.Plugin;

export default defineConfig([
    globalIgnores([".next", "out", "coverage", "next-env.d.ts", "build/*.cjs", ".claude"]),
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ["**/*.{ts,tsx}"],
        plugins: { "@next/next": NEXT_PLUGIN, "react-hooks": REACT_HOOKS_PLUGIN },
        languageOptions: {
            globals: { ...globals.browser },
            parserOptions: { ecmaFeatures: { jsx: true } },
        },
        rules: {
            ...nextPlugin.configs["core-web-vitals"].rules,
            ...reactHooks.configs.flat.recommended.rules,
            "@typescript-eslint/no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z_]", argsIgnorePattern: "^_", ignoreRestSiblings: true }],
            "@typescript-eslint/no-unused-expressions": ["error", { allowShortCircuit: true, allowTernary: true }],
            // Static export: next/image optimisation is off (images.unoptimized), <img> is intentional.
            "@next/next/no-img-element": "off",
        },
    },
    // ESLint rejects `files: []`, so the relaxation block only exists while legacy files remain.
    ...((TS_MIGRATION_LEGACY.length > 0
        ? [
              {
                  files: TS_MIGRATION_LEGACY,
                  rules: {
                      "@typescript-eslint/ban-ts-comment": "off",
                      "@typescript-eslint/no-explicit-any": "off",
                  },
              },
          ]
        : []) satisfies Linter.Config[]),
    {
        files: ["*.config.ts", "build/**/*.ts", "e2e/**/*.ts", "e2e-out/**/*.ts"],
        languageOptions: { globals: { ...globals.node } },
    },
    {
        files: ["test/**/*.{ts,tsx}"],
        languageOptions: { globals: { ...globals.browser, ...globals.node } },
    },
]);
