/**
 * Prevent raw semantic shades and opacity-diluted semantic foregrounds from
 * returning to ordinary TSX text. Documented icon/button and E7 preview uses
 * remain outside this rule.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(process.cwd(), "src");
const RAW_SHADE = /\b(?:[a-z-]+:)*text-(?:success|warn|danger)-\d{3}(?:\/\d{1,3})?\b/g;
const SEMANTIC_FOREGROUND = /\btext-\(--(?:success|warn|danger)-foreground(?:-\d{3})?\)(?:\/\d{1,3})?/g;
const REDUCED_OPACITY = /\bopacity-(?:[1-9]\d?|[1-9]\d{2})\b/;

interface Violation {
    file: string;
    line: number;
    token: string;
    reason: string;
}

function tsxFiles(directory: string): string[] {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) return tsxFiles(full);
        return entry.isFile() && entry.name.endsWith(".tsx") ? [full] : [];
    });
}

const MAX_TAG_LINES = 15;

/** The (possibly multi-line) JSX opening tag around line `index`, so attribute checks survive formatter line breaks. */
function openingTag(lines: string[], index: number): string {
    let start = index;
    while (start > 0 && index - start < MAX_TAG_LINES && !/<[A-Za-z]/.test(lines[start] ?? "")) start--;
    let end = index;
    while (end < lines.length - 1 && end - index < MAX_TAG_LINES && !/>\s*$/.test(lines[end] ?? "")) end++;
    return lines.slice(start, end + 1).join("\n");
}

function allowedException(relativeFile: string, line: string, token: string, source: string, offset: number, tag: string = line): boolean {
    // E7: fixed semantic shades remain only inside LiveDemoPanel's always-dark code preview.
    if (relativeFile.endsWith("features/home/components/LiveDemoPanel.tsx") && /^(text-success-400|text-warn-400|text-danger-300)$/.test(token) && /(?:GET: "text-success-400"|PUT: "text-warn-400"|(?:DELETE|TRACE|TRACK|PROPFIND): "text-danger-300"|SEARCH: "text-warn-400"|className="text-warn-400 break-all")/.test(line)) return true;
    // Decorative glyphs and hidden arrows are not semantic text.
    if (/\b(?:aria-hidden(?:="true")?|FontAwesomeIcon|LuCopyCheck|LuCopy)\b/.test(tag)) return true;
    // Buttons have separate contrast ownership; do not treat their labels as ordinary text.
    const before = source.slice(0, offset);
    if (/<button\b/i.test(line) || before.lastIndexOf("<button") > before.lastIndexOf("</button>") || /\b(?:DANGER_BUTTON|WARNING_BUTTON|BTN_DANGER|BTN_SUCCESS|BTN_WARNING)\b/.test(line)) return true;
    // Mira ORM status dots are icon-only and the token is applied to FontAwesome glyph.
    if (relativeFile.endsWith("features/other/miraorm/MiraOrm.page.tsx") && line.includes("const dot =")) return true;
    return false;
}

function findViolations(source: string, relativeFile: string): Violation[] {
    const violations: Violation[] = [];
    let offset = 0;
    const lines = source.split(/\r?\n/);
    lines.forEach((line, index) => {
        for (const match of line.matchAll(RAW_SHADE)) {
            const token = match[0];
            if (!allowedException(relativeFile, line, token, source, offset, openingTag(lines, index))) {
                violations.push({ file: relativeFile, line: index + 1, token, reason: "raw semantic shade" });
            }
        }
        for (const match of line.matchAll(SEMANTIC_FOREGROUND)) {
            const token = match[0];
            if (allowedException(relativeFile, line, token, source, offset, openingTag(lines, index))) continue;
            const diluted = /\/(?:[1-9]\d?|100)\b/.test(token) || REDUCED_OPACITY.test(line);
            if (diluted) violations.push({ file: relativeFile, line: index + 1, token, reason: "opacity-diluted semantic foreground" });
        }
        offset += line.length + 1;
    });
    return violations;
}

describe("semantic text source guard", () => {
    it("detects raw semantic shades and reduced-opacity foregrounds", () => {
        expect(findViolations('<p className="text-danger-400">Error</p>', "example.tsx")).toEqual([{ file: "example.tsx", line: 1, token: "text-danger-400", reason: "raw semantic shade" }]);
        expect(findViolations('<p className="text-(--danger-foreground) opacity-70">Error</p>', "example.tsx")).toEqual([{ file: "example.tsx", line: 1, token: "text-(--danger-foreground)", reason: "opacity-diluted semantic foreground" }]);
        expect(findViolations('<button className="text-danger-400">Delete</button>', "example.tsx")).toEqual([]);
        expect(findViolations('className="text-warn-400 break-all"', "features/home/components/LiveDemoPanel.tsx")).toEqual([]);
        // Attribute checks span a formatter-split opening tag.
        expect(findViolations('<div\n    className="text-danger-400/50"\n    aria-hidden="true"\n>', "example.tsx")).toEqual([]);
        expect(findViolations('<div\n    className="text-danger-400/50"\n    title="x"\n>\n<span aria-hidden="true" />', "example.tsx")).toEqual([{ file: "example.tsx", line: 2, token: "text-danger-400/50", reason: "raw semantic shade" }]);
    });

    it("keeps all TSX source free of unapproved semantic shades and opacity dilution", () => {
        const violations = tsxFiles(SRC).flatMap((file) => findViolations(readFileSync(file, "utf8"), path.relative(SRC, file).replaceAll("\\", "/")));
        const report = violations.map(({ file, line, token, reason }) => `${file}:${line} ${token} (${reason})`).join("\n");
        expect(violations, report || "no forbidden semantic text classes found").toEqual([]);
    });
});
