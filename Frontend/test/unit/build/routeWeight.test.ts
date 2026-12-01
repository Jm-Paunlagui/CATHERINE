/**
 * build/route-weight — per-route first-load weight of the export.
 * Fixture out/ in a tmp dir: a chunk referenced twice counts once; a missing chunk throws;
 * jsGzipModern drops chunks loaded only via <script noModule>.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CONTROL_ROUTE, measureRoute, PUBLIC_ROUTES, toMarkdownTable } from "../../../build/route-weight";

let out: string;

function writeRoute(locale: string, route: string, html: string, txt: Record<string, string> = {}): void {
    const dir = path.join(out, locale, route);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "index.html"), html);
    for (const [name, body] of Object.entries(txt)) writeFileSync(path.join(dir, name), body);
}

function writeChunk(rel: string, body: string): void {
    const file = path.join(out, rel);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, body);
}

beforeEach(() => {
    out = mkdtempSync(path.join(tmpdir(), "route-weight-"));
});
afterEach(() => {
    rmSync(out, { recursive: true, force: true });
});

describe("measureRoute", () => {
    it("counts a chunk referenced twice once, and sums raw + gzip bytes", () => {
        const a = "console.log('a');".repeat(50);
        const b = "console.log('b');".repeat(80);
        writeChunk("_next/static/chunks/a.js", a);
        writeChunk("_next/static/chunks/b.js", b);
        const html =
            '<html><head><script src="/_next/static/chunks/a.js" async=""></script></head><body>' +
            '<script src="/_next/static/chunks/b.js?dpl=1" async=""></script>' +
            '<script src="/_next/static/chunks/a.js" async=""></script>' +
            "<script>self.__next_f.push([1,\"x\"])</script><script></script></body></html>";
        writeRoute("en-US", "home", html, { "index.txt": "12345", "__next._tree.txt": "123" });
        writeRoute("en-US", "ignored", "<html></html>", { "x.bin": "zzzz" });

        const w = measureRoute(out, "en-US", "home");
        expect(w.scripts).toBe(2);
        expect(w.jsRaw).toBe(a.length + b.length);
        expect(w.jsGzip).toBe(gzipSync(Buffer.from(a)).length + gzipSync(Buffer.from(b)).length);
        expect(w.inlineScripts).toBe(1);
        expect(w.inlineBytes).toBe('self.__next_f.push([1,"x"])'.length);
        expect(w.htmlBytes).toBe(Buffer.byteLength(html));
        expect(w.rscTxtBytes).toBe(8);
        expect(w).toMatchObject({ locale: "en-US", route: "home" });
    });

    it("jsGzipModern excludes noModule-only chunks; jsGzip still counts them", () => {
        const app = "console.log('app');".repeat(60);
        const poly = "/* polyfills */ var p = 1;".repeat(90);
        const both = "console.log('both');".repeat(40);
        writeChunk("_next/static/chunks/app.js", app);
        writeChunk("_next/static/chunks/polyfills.js", poly);
        writeChunk("_next/static/chunks/both.js", both);
        const html =
            '<html><body><script src="/_next/static/chunks/polyfills.js" noModule=""></script>' +
            '<script src="/_next/static/chunks/app.js" async=""></script>' +
            '<script nomodule src="/_next/static/chunks/both.js"></script>' +
            '<script src="/_next/static/chunks/both.js" async=""></script></body></html>';
        writeRoute("en-US", "auth", html);

        const gz = (s: string) => gzipSync(Buffer.from(s)).length;
        const w = measureRoute(out, "en-US", "auth");
        expect(w.scripts).toBe(3);
        expect(w.jsGzip).toBe(gz(app) + gz(poly) + gz(both));
        expect(w.jsGzipModern).toBe(gz(app) + gz(both));
    });

    it("throws a stale-out hint when a referenced chunk is missing", () => {
        writeRoute("en-US", "home", '<script src="/_next/static/chunks/gone.js"></script>');
        expect(() => measureRoute(out, "en-US", "home")).toThrow("route-weight: /_next/static/chunks/gone.js missing — out/ is stale, run bun run build");
    });
});

describe("PUBLIC_ROUTES / table", () => {
    it("lists 18 unique public routes and excludes the protected control", () => {
        expect(PUBLIC_ROUTES).toHaveLength(18);
        expect(new Set(PUBLIC_ROUTES).size).toBe(18);
        expect(PUBLIC_ROUTES).not.toContain(CONTROL_ROUTE);
    });

    it("renders one markdown row per measurement", () => {
        const row = { locale: "en-US", route: CONTROL_ROUTE, scripts: 1, jsRaw: 2, jsGzip: 3, jsGzipModern: 3, inlineScripts: 4, inlineBytes: 5, htmlBytes: 6, rscTxtBytes: 7 };
        const lines = toMarkdownTable([row]).split("\n");
        expect(lines).toHaveLength(3);
        expect(lines[2]).toContain("dashboard (protected control)");
    });
});
