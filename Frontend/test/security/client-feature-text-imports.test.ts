/**
 * B1-0 — server/client boundary for feature text (CWE-200 / CWE-668).
 *
 * Feature text modules (`<feature>/i18n/*`), the server locale helper and `*.page` server shells
 * must never be value-imported by a `"use client"` module: that would bundle every locale's copy
 * (and server-only code) into client chunks. Islands get text as props and import types only.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, "../../src");

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
}

function stripLeadingComments(text: string): string {
    return text.replace(/^\s*(\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*/, "");
}

export function isUseClient(text: string): boolean {
    return /^["']use client["']/.test(stripLeadingComments(text));
}

/** Module specifiers that a file pulls in by value (`import type` and `export type` are skipped). */
export function valueSpecifiers(text: string): string[] {
    const found: string[] = [];
    const staticRe = /^\s*(?:import|export)\s+(?!type\b)[^;'"]*?\bfrom\s*["']([^"']+)["']/gm;
    const sideEffectRe = /^\s*import\s*["']([^"']+)["']/gm;
    const dynamicRe = /\bimport\(\s*["']([^"']+)["']\s*\)/g;
    for (const re of [staticRe, sideEffectRe, dynamicRe]) for (const m of text.matchAll(re)) if (m[1]) found.push(m[1]);
    return found;
}

/** Absolute (no extension) path of a specifier, or null for packages. */
function resolveSpecifier(fromFile: string, spec: string): string | null {
    if (spec.startsWith("@/")) return path.join(SRC, spec.slice(2));
    if (spec.startsWith(".")) return path.resolve(path.dirname(fromFile), spec);
    return null;
}

const FEATURE_TEXT_DIR = /\/src\/(?:features|views)\/(?:.+\/)?i18n(?:\/(?:index|en-US|en-PH|de))?$/;

/** Why a specifier is forbidden in a client module, or null when allowed. */
export function forbiddenReason(fromFile: string, spec: string): string | null {
    const resolved = resolveSpecifier(fromFile, spec);
    if (resolved === null) return null;
    const normalised = resolved.split(path.sep).join("/");
    if (normalised === `${SRC.split(path.sep).join("/")}/i18n/server`) return "@/i18n/server";
    if (FEATURE_TEXT_DIR.test(normalised)) return "feature text module";
    if (/\.page$/.test(normalised)) return "*.page server shell";
    return null;
}

describe("client modules never value-import server feature text (B1-0)", () => {
    const clientFiles = walk(SRC).filter((f) => isUseClient(fs.readFileSync(f, "utf8")));

    it("scans a non-trivial number of client files", () => {
        expect(clientFiles.length).toBeGreaterThan(20);
    });

    it("no \"use client\" file value-imports @/i18n/server, a feature i18n module or a *.page module", () => {
        const offenders: string[] = [];
        for (const file of clientFiles) {
            for (const spec of valueSpecifiers(fs.readFileSync(file, "utf8"))) {
                const reason = forbiddenReason(file, spec);
                if (reason) offenders.push(`${path.relative(SRC, file)} -> ${spec} (${reason})`);
            }
        }
        expect(offenders).toEqual([]);
    });

    it("src/i18n/server.ts starts with import \"server-only\"", () => {
        const text = stripLeadingComments(fs.readFileSync(path.join(SRC, "i18n/server.ts"), "utf8"));
        expect(text.startsWith('import "server-only";')).toBe(true);
    });

    it("no *.page.tsx contains \"use client\"", () => {
        const pages = walk(SRC).filter((f) => /\.page\.tsx$/.test(f));
        const offenders = pages.filter((f) => /["']use client["']/.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(SRC, f));
        expect(offenders).toEqual([]);
    });
});

describe("scanner self-check (not vacuous)", () => {
    const from = path.join(SRC, "features/help/Help.view.tsx");

    it("detects the forbidden shapes", () => {
        expect(forbiddenReason(from, "@/i18n/server")).toBe("@/i18n/server");
        expect(forbiddenReason(from, "@/features/help/i18n")).toBe("feature text module");
        expect(forbiddenReason(from, "@/features/help/i18n/index")).toBe("feature text module");
        expect(forbiddenReason(from, "@/features/help/i18n/de")).toBe("feature text module");
        expect(forbiddenReason(from, "./i18n/en-PH")).toBe("feature text module");
        expect(forbiddenReason(from, "@/views/errors/i18n/en-US")).toBe("feature text module");
        expect(forbiddenReason(from, "@/features/help/Help.page")).toBe("*.page server shell");
        expect(forbiddenReason(from, "./Help.page")).toBe("*.page server shell");
    });

    it("allows shell pieces and packages", () => {
        expect(forbiddenReason(from, "@/i18n/LocaleProvider")).toBeNull();
        expect(forbiddenReason(from, "@/i18n/format")).toBeNull();
        expect(forbiddenReason(from, "@/i18n/dictionaries/en-US")).toBeNull();
        expect(forbiddenReason(from, "react")).toBeNull();
    });

    it("skips type-only imports, flags value, side-effect and dynamic imports", () => {
        const text = [
            'import type { HelpText } from "@/features/help/i18n/en-US";',
            'import { type A } from "@/features/a/i18n";',
            'import { getText } from "@/features/help/i18n";',
            'import "@/i18n/server";',
            'export { x } from "./Help.page";',
            'export type { Y } from "./Y.page";',
            'const m = import("@/features/b/i18n/de");',
        ].join("\n");
        expect(valueSpecifiers(text)).toEqual(["@/features/a/i18n", "@/features/help/i18n", "./Help.page", "@/i18n/server", "@/features/b/i18n/de"]);
    });

    it("recognises the directive after a leading comment", () => {
        expect(isUseClient('/** doc */\n"use client";\nimport x from "y";')).toBe(true);
        expect(isUseClient('import x from "y";\n"use client";')).toBe(false);
    });
});
