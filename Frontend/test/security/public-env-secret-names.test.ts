/**
 * NEXT_PUBLIC_* names must not look like secrets (CWE-200/615): the value is inlined into
 * the browser bundle. Guard lives in build/public-env-guard.ts, called from next.config.ts.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { findSecretLikePublicEnvNames, PUBLIC_ENV_ALLOW } from "../../build/public-env-guard";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
}

describe("public env secret-name guard", () => {
    it("flags secret-like NEXT_PUBLIC_ names", () => {
        expect(findSecretLikePublicEnvNames(["NEXT_PUBLIC_API_KEY", "NEXT_PUBLIC_JWT_SECRET", "NEXT_PUBLIC_AUTH_TOKEN", "NEXT_PUBLIC_DB_PASSWORD"])).toEqual(["NEXT_PUBLIC_API_KEY", "NEXT_PUBLIC_AUTH_TOKEN", "NEXT_PUBLIC_DB_PASSWORD", "NEXT_PUBLIC_JWT_SECRET"]);
    });

    it("matches the suffix case-insensitively", () => {
        expect(findSecretLikePublicEnvNames(["NEXT_PUBLIC_api_key", "next_public_token"])).toEqual(["NEXT_PUBLIC_api_key", "next_public_token"]);
    });

    it("ignores names without the NEXT_PUBLIC_ prefix", () => {
        expect(findSecretLikePublicEnvNames(["JWT_SECRET", "API_KEY", "PATH"])).toEqual([]);
    });

    it("allows the reviewed HRIS forgot-password URL", () => {
        expect(PUBLIC_ENV_ALLOW.has("NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL")).toBe(true);
        expect(findSecretLikePublicEnvNames(["NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL"])).toEqual([]);
    });

    it("passes every NEXT_PUBLIC_* name used in .env.example and src/**", () => {
        const names = new Set<string>();
        const re = /NEXT_PUBLIC_[A-Za-z0-9_]+/g;
        const sources = [fs.readFileSync(path.join(ROOT, ".env.example"), "utf8"), ...walk(path.join(ROOT, "src")).map((f) => fs.readFileSync(f, "utf8"))];
        for (const text of sources) for (const m of text.matchAll(re)) names.add(m[0]);
        expect(names.size).toBeGreaterThan(3);
        expect(findSecretLikePublicEnvNames(names)).toEqual([]);
    });
});
