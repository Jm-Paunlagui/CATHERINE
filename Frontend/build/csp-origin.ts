/**
 * csp-origin.ts — single source of truth for the CSP `connect-src` origin.
 *
 * `next.config.ts` runs inside `next build`, whose env loader reads `.env.production`
 * (it validates NEXT_PUBLIC_API_BASE_URL there), so it writes the resolved origin to
 * CSP_ORIGIN_FILE at config load. `verify-export.ts` runs as a separate Bun process
 * that loads `.env` but never `.env.production`, so it reads the artefact instead of
 * process.env and can no longer drift from the origin baked into the bundle (CWE-16).
 *
 * The artefact lives in build/ (git-ignored), never in out/, so it is not served.
 * Pure helpers (no process.env access) so they are unit-testable.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

export const CSP_ORIGIN_FILE = path.resolve(import.meta.dirname, ".csp-origin.json");

export type OriginResult = { ok: true; origin: string } | { ok: false; reason: string };

/** Origin ("https://host:2108") of an absolute http(s) API base URL, or a reason it cannot be derived. */
export function resolveApiOrigin(raw: string | undefined): OriginResult {
    const value = (raw ?? "").trim();
    if (!value) return { ok: false, reason: "NEXT_PUBLIC_API_BASE_URL is empty" };
    let url: URL;
    try {
        url = new URL(value);
    } catch {
        return { ok: false, reason: `NEXT_PUBLIC_API_BASE_URL="${value}" is not a parseable absolute URL` };
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, reason: `NEXT_PUBLIC_API_BASE_URL="${value}" must use http: or https:` };
    return { ok: true, origin: url.origin };
}

/** Parse the artefact body; returns the origin or a reason. */
export function parseCspOriginArtefact(body: string): OriginResult {
    let data: unknown;
    try {
        data = JSON.parse(body);
    } catch {
        return { ok: false, reason: "csp-origin artefact is not valid JSON" };
    }
    const origin = typeof data === "object" && data !== null && "origin" in data ? (data as { origin: unknown }).origin : undefined;
    if (typeof origin !== "string") return { ok: false, reason: "csp-origin artefact has no string `origin`" };
    return resolveApiOrigin(origin);
}

/** Called from next.config.ts. Idempotent; an unresolvable origin removes any stale artefact so verify-export fails loudly. */
export function writeCspOriginArtefact(raw: string | undefined, file: string = CSP_ORIGIN_FILE): void {
    const result = resolveApiOrigin(raw);
    if (!result.ok) {
        rmSync(file, { force: true });
        return;
    }
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify({ origin: result.origin })}\n`, "utf8");
}

/** Called from verify-export.ts. Consumes (deletes) the artefact so a stale one can never satisfy a later run. */
export function consumeCspOriginArtefact(file: string = CSP_ORIGIN_FILE): OriginResult {
    let body: string;
    try {
        body = readFileSync(file, "utf8");
    } catch {
        return { ok: false, reason: `${file} not found — next.config.ts writes it during \`next build\`. Run the build via \`bun run build\`, not verify-export alone` };
    }
    rmSync(file, { force: true });
    return parseCspOriginArtefact(body);
}
