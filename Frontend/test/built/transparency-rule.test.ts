/**
 * The transparency toggle must reach the compiled CSS intact.
 *
 * `html[data-transparency="off"] *` has to carry the STANDARD `backdrop-filter:none!important`.
 * Tailwind's `backdrop-blur-*` sets the standard property, so a rule that only survives as
 * `-webkit-backdrop-filter` never wins and the toggle silently does nothing (the pipeline dropped
 * the standard property when both were written out by hand).
 * Run against `out/` after `bun run build` (`bun run test:built`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const CSS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out/_next/static/chunks");

function compiledCss(): string {
    if (!existsSync(CSS_DIR)) throw new Error("out/ missing: run `bun run build` first");
    return readdirSync(CSS_DIR)
        .filter((f) => f.endsWith(".css"))
        .map((f) => readFileSync(path.join(CSS_DIR, f), "utf8"))
        .join("\n");
}

describe("transparency toggle (compiled CSS)", () => {
    it("kills the standard backdrop-filter when data-transparency is off", () => {
        const css = compiledCss();
        const rule = /html\[data-transparency=["']?off["']?\]\s*\*[^{]*\{([^}]*)\}/.exec(css);
        expect(rule, "transparency-off rule must be present").not.toBeNull();
        const body = rule?.[1] ?? "";
        expect(body, "standard backdrop-filter must survive").toMatch(/(^|;)backdrop-filter:none!important/);
    });
});
