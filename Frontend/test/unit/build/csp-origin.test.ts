/**
 * build/csp-origin — one source of truth for the CSP connect-src origin (CWE-16).
 * next.config.ts writes the artefact; verify-export.ts consumes it instead of process.env.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { consumeCspOriginArtefact, parseCspOriginArtefact, resolveApiOrigin, writeCspOriginArtefact } from "../../../build/csp-origin";

describe("resolveApiOrigin", () => {
    it.each([
        ["https://api.example.com:2108/api/v1/", "https://api.example.com:2108"],
        ["http://localhost:2108/api/v1/", "http://localhost:2108"],
        ["https://api.example.com/api/v1?x=1#h", "https://api.example.com"],
        ["  https://api.example.com/v1/  ", "https://api.example.com"],
    ])("%s -> %s", (raw, origin) => {
        expect(resolveApiOrigin(raw)).toEqual({ ok: true, origin });
    });

    it.each([undefined, "", "   ", "/api/v1/", "not a url", "javascript:alert(1)", "ftp://host/x"])("rejects %s", (raw) => {
        const r = resolveApiOrigin(raw);
        expect(r.ok).toBe(false);
    });
});

describe("artefact round trip", () => {
    let dir: string;
    let file: string;
    beforeEach(() => {
        dir = mkdtempSync(path.join(tmpdir(), "csp-origin-"));
        file = path.join(dir, "nested", ".csp-origin.json");
    });
    afterEach(() => rmSync(dir, { recursive: true, force: true }));

    it("write then consume yields the production origin and deletes the file", () => {
        writeCspOriginArtefact("https://prod.example.com:2108/api/v1/", file);
        expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ origin: "https://prod.example.com:2108" });
        expect(consumeCspOriginArtefact(file)).toEqual({ ok: true, origin: "https://prod.example.com:2108" });
        expect(existsSync(file)).toBe(false);
    });

    it("a second consume fails (no stale artefact satisfies a later run)", () => {
        writeCspOriginArtefact("https://prod.example.com/api/", file);
        consumeCspOriginArtefact(file);
        const again = consumeCspOriginArtefact(file);
        expect(again.ok).toBe(false);
        if (!again.ok) expect(again.reason).toMatch(/not found/);
    });

    it("an unresolvable base removes a stale artefact so verify-export fails loudly", () => {
        writeCspOriginArtefact("https://old.example.com/api/", file);
        writeCspOriginArtefact("garbage", file);
        expect(existsSync(file)).toBe(false);
        expect(consumeCspOriginArtefact(file).ok).toBe(false);
    });

    it("rejects a tampered artefact", () => {
        writeCspOriginArtefact("https://a.example.com/", file);
        writeFileSync(file, "{ nope", "utf8");
        expect(consumeCspOriginArtefact(file).ok).toBe(false);
        expect(parseCspOriginArtefact('{"origin":42}').ok).toBe(false);
        expect(parseCspOriginArtefact('{"origin":"javascript:1"}').ok).toBe(false);
    });
});
