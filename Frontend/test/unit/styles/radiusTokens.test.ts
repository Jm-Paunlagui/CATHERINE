/**
 * radiusTokens.test.ts — core components use semantic radius tokens (WU-5/6).
 *
 * Source scan: no raw `rounded-sm|md|lg|xl|2xl|3xl` (any side/prefix variant) in the
 * scanned core files. Use `rounded-micro | -control | -control-lg | -surface | -overlay`.
 * Plain `rounded` and `rounded-full` stay allowed. Allowlist: art / device frames.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const SRC = path.resolve(process.cwd(), "src");

/** Directories scanned recursively (relative to src/) plus single files. */
const SCANNED_DIRS = ["components/ui", "components/forms", "components/layout", "components/feedback", "components/shared", "features", "views"];
const SCANNED_FILES = ["assets/styles/pre-set-styles.ts", "components/shared/HelpAssistant/HelpAssistantPanel.tsx"];

/** Files that legitimately keep Tailwind's raw radius scale (device art, image primitive, QR). */
const ALLOWLIST = new Set(["components/ui/DeviceMockup.tsx", "components/ui/typography/Image.tsx", "components/ui/QRCode.tsx", "components/ui/qr/qrGeometry.ts"]);

/**
 * Per-line allowlist for feature/shared/view files (WU-12): file -> line text fragments that
 * may keep a raw radius, with the reason. Error-page artwork draws illustration shapes, not UI chrome.
 */
const LINE_ALLOWLIST: Record<string, { fragments: string[]; reason: string }> = {
    "views/errors/ClientErrorResponses.tsx": { fragments: ['style={{ width: 110, height: 130 }}', "w-full h-4 border-b-2 rounded-b-lg"], reason: "error-page art: keyboard/stand illustration shapes" },
    "views/errors/art/queue.tsx": { fragments: ["rounded-xl"], reason: "error-page art: queue ticket illustration" },
    "views/errors/art/space.tsx": { fragments: ["rounded-b-lg"], reason: "error-page art: astronaut leg shape" },
    "views/errors/art/time.tsx": { fragments: ["rounded-t-lg", "rounded-b-lg"], reason: "error-page art: hourglass caps" },
    "views/errors/art/terminal.tsx": { fragments: ["rounded-xl"], reason: "error-page art: terminal window frame" },
    "views/errors/art/circuit.tsx": { fragments: ["rounded-md"], reason: "error-page art: circuit label chip" },
};

const RAW_RADIUS = /(?<![\w-])rounded(?:-(?:t|r|b|l|tl|tr|bl|br|s|e|ss|se|es|ee))?-(?:sm|md|lg|xl|2xl|3xl)(?![\w-])/;

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
}

function scanned(): string[] {
    const abs = [...SCANNED_DIRS.flatMap((d) => walk(path.join(SRC, d))), ...SCANNED_FILES.map((f) => path.join(SRC, f))];
    return abs.map((f) => path.relative(SRC, f).split(path.sep).join("/")).filter((rel) => !ALLOWLIST.has(rel));
}

describe("radius tokens in core components", () => {
    it("scans a non-empty file set", () => {
        expect(scanned().length).toBeGreaterThan(5);
    });

    it("has no raw rounded-sm/md/lg/xl/2xl/3xl class", () => {
        const hits: string[] = [];
        for (const rel of scanned()) {
            fs.readFileSync(path.join(SRC, rel), "utf8")
                .split("\n")
                .forEach((line, i) => {
                    // JSDoc/comment prose may name the legacy classes.
                    const code = line.trim();
                    if (code.startsWith("*") || code.startsWith("//") || code.startsWith("/*")) return;
                    if (RAW_RADIUS.test(line) && !LINE_ALLOWLIST[rel]?.fragments.some((frag) => line.includes(frag))) hits.push(`${rel}:${i + 1}: ${code.slice(0, 110)}`);
                });
        }
        expect(hits).toEqual([]);
    });
});
