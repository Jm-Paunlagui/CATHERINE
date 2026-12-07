/**
 * exceljs + jszip must stay out of every route's first-load JS (they are only needed on export/import
 * actions). Run against `out/` after `bun run build` (`bun run test:built`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { beforeAll, describe, expect, it } from "vitest";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");
const LOCALES = ["en", "it", "es", "fr", "de"] as const;
const SIGNATURES = { exceljs: /xl\/worksheets/, jszip: /JSZip/ } as const;
const MERMAID = /mermaid/i;
const MUST_COVER = ["en/system/logging-and-observability/index.html", "en/system/data-integrity/index.html"];

function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });
}

const relative = (file: string): string => path.relative(OUT, file).split(path.sep).join("/");

function firstLoadAssets(html: string): string[] {
    const assets: string[] = [];
    for (const match of html.matchAll(/<(?:script|link)\b[^>]*>/g)) {
        const url = /\b(?:src|href)="([^"]+\.js(?:[?#][^"]*)?)"/.exec(match[0])?.[1];
        if (url) assets.push(new URL(url, "https://static.example").pathname);
    }
    return assets;
}

let chunks: Map<string, string>;
let routes: Map<string, string[]>;

beforeAll(() => {
    const chunkDir = path.join(OUT, "_next/static/chunks");
    if (!existsSync(chunkDir)) throw new Error("out/_next/static/chunks missing — run bun run build first");
    const files = walk(OUT);
    chunks = new Map(
        files
            .filter((file) => relative(file).startsWith("_next/static/chunks/") && file.endsWith(".js"))
            .map((file) => [`/${relative(file)}`, readFileSync(file, "utf8")]),
    );
    routes = new Map(
        files
            .filter((file) => file.endsWith("/index.html") && LOCALES.some((locale) => relative(file).startsWith(`${locale}/`)))
            .map((file) => [relative(file), firstLoadAssets(readFileSync(file, "utf8"))]),
    );
});

describe("exceljs and jszip stay out of first-load JavaScript", () => {
    it("covers the two routes that export workbooks", () => {
        for (const route of MUST_COVER) expect(routes.has(route), `${route} missing from out/`).toBe(true);
    });

    for (const [lib, signature] of Object.entries(SIGNATURES)) {
        it(`${lib}: a lazy chunk exists and no route references it on first load`, () => {
            const libChunks = [...chunks].filter(([, body]) => signature.test(body)).map(([url]) => url);
            expect(libChunks.length, `${lib} missing from built chunks`).toBeGreaterThan(0);
            const offenders = [...routes].flatMap(([route, assets]) => assets.filter((a) => libChunks.includes(a)).map((a) => `${route} -> ${a}`));
            expect(offenders).toEqual([]);
        });
    }

    it("reports per-route first-load gzip", () => {
        const rows = [...routes]
            .map(([route, assets]) => {
                const unique = [...new Set(assets)];
                const gz = unique.reduce((sum, url) => sum + gzipSync(chunks.get(url) ?? "").length, 0);
                return { route, gz, scripts: unique.length };
            })
            .sort((a, b) => b.gz - a.gz);
        const lines = rows.map((r) => `${r.route.padEnd(56)} scripts=${String(r.scripts).padStart(2)} gz=${(r.gz / 1024).toFixed(0).padStart(4)}KiB`);
        process.stdout.write(`\n[route first-load gzip]\n${lines.join("\n")}\n`);
        expect(rows.length).toBeGreaterThan(0);
    });

    it("mermaid chunks stay lazy", () => {
        const eager = new Set([...routes.values()].flat());
        const big = [...chunks].filter(([, body]) => MERMAID.test(body) && body.length > 500 * 1024);
        expect(big.length).toBeGreaterThan(0);
        expect(big.every(([url]) => !eager.has(url))).toBe(true);
    });
});
