/**
 * noHardcodedMotion.test.ts — keeps motion on design tokens (WU-4).
 *
 * Fails when app code reintroduces a hard-coded Tailwind `duration-<n>` class,
 * a raw cubic-bezier outside the style sheets, or a deprecated long stagger
 * delay constant. Use `duration-(--duration-*)`, `ease-(--ease-*)`,
 * `staggerDelay(i)` / `ANIM_DELAY_250` instead.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const SRC = path.resolve(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx|css)$/.test(entry.name)) out.push(full);
    }
    return out;
}

const files = walk(SRC).map((f) => ({ rel: path.relative(SRC, f).split(path.sep).join("/"), text: fs.readFileSync(f, "utf8") }));

function offenders(re: RegExp, skip: (rel: string) => boolean = () => false): string[] {
    const hits: string[] = [];
    for (const f of files) {
        if (skip(f.rel)) continue;
        f.text.split("\n").forEach((line, i) => {
            if (re.test(line)) hits.push(`${f.rel}:${i + 1}: ${line.trim().slice(0, 100)}`);
        });
    }
    return hits;
}

describe("motion stays on design tokens", () => {
    it("no hard-coded Tailwind duration-<n> class anywhere in src", () => {
        expect(offenders(/\bduration-\d+\b/)).toEqual([]);
    });

    it("no raw cubic-bezier outside the style sheets", () => {
        expect(offenders(/cubic-bezier\(/, (rel) => rel.startsWith("assets/styles/") || rel.endsWith(".css"))).toEqual([]);
    });

    it("no deprecated long delay constants (400 ms and above) in app code", () => {
        expect(offenders(/\bANIM_DELAY_(400|500|600|700|1000)\b/, (rel) => rel === "assets/styles/pre-set-styles.ts")).toEqual([]);
    });

    it("tokenised duration and easing utilities are used instead", () => {
        const all = files.map((f) => f.text).join("\n");
        expect(all).toContain("duration-(--duration-fast)");
        expect(all).toContain("duration-(--duration-normal)");
        expect(all).toContain("duration-(--duration-moderate)");
    });
});
