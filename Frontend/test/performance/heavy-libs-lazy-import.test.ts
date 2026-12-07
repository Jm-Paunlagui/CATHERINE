// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src");

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = path.join(dir, e.name);
        return e.isDirectory() ? walk(full) : [full];
    });
}

const VALUE_IMPORT = /^\s*import\s+(?!type\b)[^;]*?from\s+["'](exceljs|jszip)["']/m;
const SIDE_EFFECT_IMPORT = /^\s*import\s+["'](exceljs|jszip)["']/m;

describe("heavy libraries are never statically imported", () => {
    const files = walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f));

    it("no src file value-imports exceljs or jszip", () => {
        const offenders = files.filter((f) => {
            const text = readFileSync(f, "utf8");
            return VALUE_IMPORT.test(text) || SIDE_EFFECT_IMPORT.test(text);
        });
        expect(offenders.map((f) => path.relative(SRC, f))).toEqual([]);
    });

    it("excelUtils loads exceljs through a dynamic import", () => {
        expect(readFileSync(path.join(SRC, "utils/excelUtils.ts"), "utf8")).toContain('await import("exceljs")');
    });
});
