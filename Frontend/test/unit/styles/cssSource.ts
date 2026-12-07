/**
 * cssSource.ts — tiny helpers for style tests that parse src/assets/styles/index.css
 * as text (jsdom resolves neither custom properties nor @layer).
 */
import { readFileSync } from "node:fs";
import path from "node:path";

export const css: string = readFileSync(path.resolve(process.cwd(), "src/assets/styles/index.css"), "utf8");

/** Brace-matched body of the first block whose header starts at `header`, searching from `from`. */
export function block(header: string, from = 0): string {
    const start = css.indexOf(header, from);
    if (start < 0) throw new Error(`block not found: ${header}`);
    const open = css.indexOf("{", start);
    let depth = 0;
    for (let i = open; i < css.length; i++) {
        if (css[i] === "{") depth++;
        else if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
    }
    throw new Error(`unterminated block: ${header}`);
}

/** Body of a plain rule `selector { … }` at the start of a line (exact selector match). */
export function rule(selector: string): string {
    const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = new RegExp(`^${esc}\\s*\\{`, "m").exec(css);
    if (!m) throw new Error(`rule not found: ${selector}`);
    return block(m[0], m.index);
}

/** Every `animation:` shorthand value found inside the rules whose selector contains `animate-` / the named classes. */
export function declarations(body: string, prop: string): string[] {
    return [...body.matchAll(new RegExp(`(?:^|[\\s;{])${prop}:\\s*([^;]+);`, "g"))].map((m) => (m[1] ?? "").trim());
}
