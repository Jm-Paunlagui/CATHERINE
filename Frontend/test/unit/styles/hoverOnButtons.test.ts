/**
 * hoverOnButtons.test.ts — Apple-style motion rule: buttons and anchor-buttons PRESS (active scale),
 * they never grow or lift on hover. `hover:scale-*`, `HOVER_LIFT*` and `HOVER_SCALE` are for cards,
 * thumbnails and decorative surfaces. Source scan of every opening <button> / <a> / <Button> tag.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const SRC = path.resolve(process.cwd(), "src");

/** Files whose button-level hover growth is a known, deferred decision (owner: motion plan). */
const ALLOW = [
    { file: "components/ui/Rating.tsx", reason: "star hover preview (deferred)" },
    { file: "components/ui/ColorPicker.tsx", reason: "swatch hover (deferred)" },
];

const BANNED = /hover:scale-|HOVER_LIFT|HOVER_SCALE/;

function walk(dir: string, out: string[] = []): string[] {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full, out);
        else if (e.name.endsWith(".tsx")) out.push(full);
    }
    return out;
}

/** Opening tags `<button|a|Button ...>`; brace-aware so `=>` and `{...}` inside attributes do not end the tag. */
export function openingTags(src: string): { text: string; line: number }[] {
    const tags: { text: string; line: number }[] = [];
    const start = /<(button|a|Button)(?=[\s>])/g;
    for (let m = start.exec(src); m; m = start.exec(src)) {
        let depth = 0;
        let quote = "";
        let i = m.index + m[0].length;
        for (; i < src.length; i++) {
            const c = src[i];
            if (quote) {
                if (c === quote && src[i - 1] !== "\\") quote = "";
            } else if (c === '"' || c === "'" || c === "`") quote = c;
            else if (c === "{") depth++;
            else if (c === "}") depth--;
            else if (c === ">" && depth === 0) break;
        }
        tags.push({ text: src.slice(m.index, i + 1), line: src.slice(0, m.index).split("\n").length });
    }
    return tags;
}

describe("no hover growth/lift on buttons and anchor-buttons", () => {
    it("openingTags handles arrow functions and multi-line attributes", () => {
        const t = openingTags('<button onClick={() => go()} className={`a ${x ? "b" : ""}`}>x</button><a\n href="#"\n className="hover:scale-105"\n>y</a>');
        expect(t).toHaveLength(2);
        expect(t[1]?.text).toContain("hover:scale-105");
    });

    it("finds none outside the allowlist", () => {
        const offenders: string[] = [];
        for (const abs of walk(SRC)) {
            const file = path.relative(SRC, abs).split(path.sep).join("/");
            if (ALLOW.some((a) => a.file === file)) continue;
            for (const t of openingTags(fs.readFileSync(abs, "utf8"))) {
                if (BANNED.test(t.text)) offenders.push(`${file}:${t.line}`);
            }
        }
        expect(offenders).toEqual([]);
    });

    it("allowlist entries still exist and still use the banned classes", () => {
        for (const a of ALLOW) {
            expect(BANNED.test(fs.readFileSync(path.join(SRC, a.file), "utf8")), a.file).toBe(true);
        }
    });
});
