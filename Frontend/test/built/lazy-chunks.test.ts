/**
 * Built-output lazy-chunk guard (E3): run against `out/` after `bun run build` (`bun run test:built`).
 *
 * The Help Assistant panel and the Personalize / Profile modals are `next/dynamic` imports
 * (HelpAssistant.tsx, components/layout/lazyModals.ts). Their code must exist in the export but must
 * never be referenced by any page's HTML (script tags + inline flight data), i.e. never be first-load JS.
 * Sentinels are string literals that occur in one src file only: the lazily-imported module. Translated copy and
 * palette ids also live in the i18n dictionaries, so use class strings or colour values, never copy or ids.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "../../out");
const SRC = path.resolve(HERE, "../../src");

const LAZY_MODULES = [
    { name: "HelpAssistantPanel", source: "components/shared/HelpAssistant/HelpAssistantPanel.tsx", sentinel: "help-assistant-subtitle" },
    { name: "PersonalizeModal", source: "features/personalize/PersonalizeModal.tsx", sentinel: "w-80 shrink-0 px-5 py-5 border-l" },
    { name: "ProfileModal", source: "components/feedback/ProfileModal.tsx", sentinel: "profile-header_1584x396" },
    { name: "PaletteRegistry", source: "features/personalize/personalize.palettes.ts", sentinel: "#0c1115" },
    { name: "ToastContainer", source: "components/ui/ToastContainerChunk.tsx", sentinel: "lazy-toast-container" },
] as const;

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = path.join(dir, e.name);
        return e.isDirectory() ? walk(full) : [full];
    });
}

const rel = (root: string, file: string): string => path.relative(root, file).split(path.sep).join("/");

let chunks: Map<string, string>;
let htmlFiles: string[];

beforeAll(() => {
    if (!existsSync(path.join(OUT, "_next/static/chunks"))) throw new Error("out/_next/static/chunks missing — run bun run build first");
    const files = walk(OUT);
    chunks = new Map(files.filter((f) => rel(OUT, f).startsWith("_next/static/chunks/") && f.endsWith(".js")).map((f) => [`/${rel(OUT, f)}`, readFileSync(f, "utf8")]));
    htmlFiles = files.filter((f) => f.endsWith(".html"));
});

describe("lazy chunks stay out of first-load JS", () => {
    it.each(LAZY_MODULES)("$name sentinel is unique to its module in src", ({ source, sentinel }) => {
        const hits = walk(SRC).filter((f) => readFileSync(f, "utf8").includes(sentinel));
        expect(hits.map((f) => rel(SRC, f))).toEqual([source]);
    });

    it.each(LAZY_MODULES)("$name is emitted as a chunk that no page references", ({ name, sentinel }) => {
        const lazy = [...chunks].filter(([, body]) => body.includes(sentinel)).map(([url]) => url);
        expect(lazy.length, `${name} code missing from out/_next/static/chunks`).toBeGreaterThan(0);

        expect(htmlFiles.length).toBeGreaterThan(80);
        const referencedBy = htmlFiles.flatMap((file) => {
            const html = readFileSync(file, "utf8");
            return lazy.filter((url) => html.includes(url)).map((url) => `${rel(OUT, file)} → ${url}`);
        });
        expect(referencedBy).toEqual([]);
    });
});
