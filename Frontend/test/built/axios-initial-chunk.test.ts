/**
 * Axios must stay out of first-load scripts and preloads after its runtime imports become lazy.
 * Run against `out/` after `bun run build` (`bun run test:built`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { beforeAll, describe, expect, it } from "vitest";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../out");
const LOCALES = ["en", "it", "es", "fr", "de"] as const;
const AXIOS_SENTINEL = "ERR_BAD_OPTION_VALUE";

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
let pages: string[];

beforeAll(() => {
    const chunkDir = path.join(OUT, "_next/static/chunks");
    if (!existsSync(chunkDir)) throw new Error("out/_next/static/chunks missing — run bun run build first");
    const files = walk(OUT);
    chunks = new Map(
        files
            .filter((file) => relative(file).startsWith("_next/static/chunks/") && file.endsWith(".js"))
            .map((file) => [`/${relative(file)}`, readFileSync(file, "utf8")]),
    );
    pages = files.filter((file) => file.endsWith(".html") && (LOCALES.some((locale) => relative(file).startsWith(`${locale}/`)) || relative(file) === "404.html" || relative(file) === "404/index.html"));
});

describe("Axios stays out of initial JavaScript", () => {
    it("keeps the Axios runtime in lazy chunks across locale routes and the global 404", () => {
        expect(pages.length).toBeGreaterThan(80);
        const axiosChunks = [...chunks].filter(([, body]) => body.includes(AXIOS_SENTINEL)).map(([url]) => url);
        expect(axiosChunks.length, "Axios runtime missing from built chunks").toBeGreaterThan(0);

        const initialAssets = new Set(pages.flatMap((file) => firstLoadAssets(readFileSync(file, "utf8"))));
        const initialAxiosAssets = [...initialAssets].filter((url) => axiosChunks.includes(url));
        expect(initialAxiosAssets.map((url) => `${url} referenced by a first-load asset`)).toEqual([]);
    });
});
