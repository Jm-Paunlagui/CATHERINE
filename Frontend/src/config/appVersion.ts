/**
 * appVersion.ts — Single source of truth for the application version & release stage.
 *
 * Two things drive what the version badge shows across the app (navbar, sidebar,
 * version history):
 *
 *   1. VERSION — the semantic version string, e.g. "1.23.4".
 *      Resolution order:
 *        a) process.env.NEXT_PUBLIC_APP_VERSION   (deployment override)
 *        b) process.env.NEXT_PUBLIC_PACKAGE_VERSION (package.json, inlined by next.config.ts)
 *        c) "0.0.0"                            (last-resort fallback)
 *
 *   2. STAGE — the release stage (developer preview → alpha → beta → rc → stable).
 *      Resolution order:
 *        a) process.env.NEXT_PUBLIC_APP_STAGE     (explicit override: dev|alpha|beta|rc|stable)
 *        b) the semver pre-release tag on the version (e.g. "1.2.0-beta.1" → beta)
 *        c) "stable" when the build is production (NODE_ENV === "production" or NEXT_PUBLIC_ENV=production)
 *        d) "dev" otherwise (you're running a development build)
 *
 * Standard release ladder (least → most stable):
 *   dev  →  alpha  →  beta  →  rc  →  stable
 */

// ── Stage metadata ──────────────────────────────────────────────────────────
// `variant` maps to a Badge colour; `dot` shows an animated pulse to signal an
// in-progress (non-production) build; `short` is for tight/collapsed spaces.

export type StageId = "dev" | "alpha" | "beta" | "rc" | "stable";

/** Badge colour variant used for a stage. */
export type StageVariant = "purple" | "red" | "amber" | "blue" | "green";

export interface StageMeta {
    id: StageId;
    label: string;
    short: string;
    variant: StageVariant;
    dot: boolean;
    order: number;
}

export const STAGE_META: Readonly<Record<StageId, StageMeta>> = {
    dev: { id: "dev", label: "Developer Preview", short: "DEV", variant: "purple", dot: true, order: 0 },
    alpha: { id: "alpha", label: "Alpha", short: "α", variant: "red", dot: true, order: 1 },
    beta: { id: "beta", label: "Beta", short: "β", variant: "amber", dot: true, order: 2 },
    rc: { id: "rc", label: "Release Candidate", short: "RC", variant: "blue", dot: true, order: 3 },
    stable: { id: "stable", label: "Stable", short: "", variant: "green", dot: false, order: 4 },
};

export const STAGE_IDS = Object.keys(STAGE_META) as StageId[];

function isStageId(value: string): value is StageId {
    return Object.prototype.hasOwnProperty.call(STAGE_META, value);
}

const PROD_FALLBACK_STAGE: StageId = "stable";
const DEV_FALLBACK_STAGE: StageId = "dev";

/**
 * Detects a release stage from a semver string's pre-release tag.
 * Recognises common conventions, e.g.:
 *   "1.2.0"            → null      (no pre-release tag — a final release)
 *   "1.2.0-beta.3"     → "beta"
 *   "1.2.0-alpha"      → "alpha"
 *   "1.2.0-rc.1"       → "rc"
 *   "1.2.0-dev.20240101" / "-nightly" / "-canary" → "dev"
 *
 * @param {string} version
 * @returns {("dev"|"alpha"|"beta"|"rc"|null)} the inferred stage, or null when none.
 */
export function parseStageFromVersion(version: string | null | undefined): Exclude<StageId, "stable"> | null {
    if (!version || typeof version !== "string") return null;
    const dash = version.indexOf("-");
    if (dash === -1) return null;
    const tag = version.slice(dash + 1).toLowerCase();
    if (/^(rc)/.test(tag)) return "rc";
    if (/^(beta|b\d)/.test(tag)) return "beta";
    if (/^(alpha|a\d)/.test(tag)) return "alpha";
    if (/^(dev|nightly|canary|snapshot|pre)/.test(tag)) return "dev";
    return null;
}

/**
 * Resolves the effective stage id, applying the documented precedence.
 *
 * @param {string} version
 * @param {string} [explicit] - NEXT_PUBLIC_APP_STAGE override
 * @param {boolean} [isProd]  - whether this is a production build
 * @returns {string} a valid key of STAGE_META
 */
export function resolveStage(version: string, explicit?: string, isProd?: boolean): StageId {
    const override = (explicit ?? "").trim().toLowerCase();
    if (override && isStageId(override)) return override;

    const inferred = parseStageFromVersion(version);
    if (inferred) return inferred;

    return isProd ? PROD_FALLBACK_STAGE : DEV_FALLBACK_STAGE;
}

// ── Resolved, app-wide values ─────────────────────────────────────────────────

// NEXT_PUBLIC_PACKAGE_VERSION is inlined at build time from package.json (see next.config.ts).
const PACKAGE_VERSION = process.env.NEXT_PUBLIC_PACKAGE_VERSION || "0.0.0";

const IS_PROD = process.env.NODE_ENV === "production" || (process.env.NEXT_PUBLIC_ENV ?? "").toLowerCase() === "production";

/** Resolved version string, e.g. "1.23.4". */
export const APP_VERSION = (process.env.NEXT_PUBLIC_APP_VERSION || PACKAGE_VERSION || "0.0.0").trim();

/** Resolved stage id — a key of STAGE_META. */
export const APP_STAGE = resolveStage(APP_VERSION, process.env.NEXT_PUBLIC_APP_STAGE, IS_PROD);

/** Convenience: the full metadata object for the resolved stage. */
export const APP_STAGE_META = STAGE_META[APP_STAGE] ?? STAGE_META.stable;

/** True when the running build is the production / stable release. */
export const IS_STABLE = APP_STAGE === "stable";
