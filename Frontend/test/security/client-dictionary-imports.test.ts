/**
 * A2 — server-only dictionaries. Client modules must never value-import the dictionary registry
 * or the metadata builders (they would bundle every locale / server code into client chunks),
 * and both server modules must start with `import "server-only"`.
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

/** Value (non-type) import of the dictionary registry or metadata module. */
const FORBIDDEN = /^import\s+(?!type\b)[^;]*?from\s+["'](?:@\/i18n\/dictionaries|@\/i18n\/metadata|\.\/dictionaries|\.\/metadata|\.\.\/i18n\/dictionaries)["']/m;

const KNOWN_CLIENT = ["i18n/LocaleProvider.tsx", "i18n/nav.ts", "i18n/title.ts", "app/providers/NotFoundScreen.tsx", "app/providers/GlobalNotFoundApp.tsx"];

function isUseClient(text: string): boolean {
    const first = text.replace(/^\s*(\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*/, "");
    return /^["']use client["']/.test(first);
}

describe("server-only dictionaries (A2)", () => {
    it.each(["i18n/dictionaries/index.ts", "i18n/metadata.ts"])("%s starts with import \"server-only\"", (rel) => {
        const text = fs.readFileSync(path.join(SRC, rel), "utf8");
        expect(text.trimStart().startsWith('import "server-only";')).toBe(true);
    });

    it("no \"use client\" file value-imports the dictionary registry or metadata", () => {
        const offenders = walk(SRC)
            .filter((f) => isUseClient(fs.readFileSync(f, "utf8")))
            .filter((f) => FORBIDDEN.test(fs.readFileSync(f, "utf8")))
            .map((f) => path.relative(SRC, f));
        expect(offenders).toEqual([]);
    });

    it.each(KNOWN_CLIENT)("known client module %s does not value-import server modules", (rel) => {
        const text = fs.readFileSync(path.join(SRC, rel), "utf8");
        expect(FORBIDDEN.test(text)).toBe(false);
    });
});
