/**
 * @fileoverview Strict parser for the `TRUST_PROXY` env var, shared by `app.ts`
 * and `bootGuard`.
 *
 * Express `trust proxy = true` trusts EVERY hop and reads the LEFTMOST
 * X-Forwarded-For entry, which the client controls: a forged header becomes
 * `req.ip` (CWE-348), so per-IP limits, strikes and lockouts can be dodged or
 * aimed at a victim. This parser refuses it.
 *
 * Accepted: unset / `false` / `0` (off); an integer hop count 1..10; a comma
 * list where each token is `loopback`, `linklocal`, `uniquelocal`, an IP
 * address, or a CIDR with IPv4 prefix >= 8 or IPv6 prefix >= 32.
 * Refused: `true`, `/0` or other wide CIDRs, anything else.
 *
 * Complexity: O(len).
 */

import net from "net";

/** Parsed Express `trust proxy` value. */
type TrustProxySetting = false | number | string[];

/** Parse outcome. */
type TrustProxyResult = { ok: true; value: TrustProxySetting } | { ok: false; reason: string };

const NAMED = new Set(["loopback", "linklocal", "uniquelocal"]);
const MAX_HOPS = 10;
const MIN_V4_PREFIX = 8;
const MIN_V6_PREFIX = 32;

/**
 * Validates one list token.
 *
 * @param {string} token - Trimmed token.
 * @returns {string | null} A refusal reason, or null when acceptable.
 */
function checkToken(token: string): string | null {
    if (token === "") return "empty list entry";
    if (NAMED.has(token)) return null;
    const slash = token.indexOf("/");
    if (slash === -1) return net.isIP(token) !== 0 ? null : `unrecognised entry "${token}"`;
    const addr = token.slice(0, slash);
    const prefixText = token.slice(slash + 1);
    if (!/^\d{1,3}$/.test(prefixText)) return `invalid CIDR prefix in "${token}"`;
    const prefix = Number(prefixText);
    const family = net.isIP(addr);
    if (family === 4) {
        if (prefix > 32) return `invalid CIDR prefix in "${token}"`;
        return prefix >= MIN_V4_PREFIX ? null : `CIDR "${token}" is too wide (IPv4 prefix must be >= ${MIN_V4_PREFIX})`;
    }
    if (family === 6) {
        if (prefix > 128) return `invalid CIDR prefix in "${token}"`;
        return prefix >= MIN_V6_PREFIX ? null : `CIDR "${token}" is too wide (IPv6 prefix must be >= ${MIN_V6_PREFIX})`;
    }
    return `unrecognised entry "${token}"`;
}

/**
 * Parses the raw `TRUST_PROXY` value.
 *
 * @param {string | undefined} raw - `process.env.TRUST_PROXY`.
 * @returns {TrustProxyResult} `{ ok: true, value }` (false, a hop count, or a
 *   token list for `app.set("trust proxy", …)`), or `{ ok: false, reason }`.
 *   Never throws.
 * @example
 * parseTrustProxy(undefined);             // { ok: true, value: false }
 * parseTrustProxy("1");                   // { ok: true, value: 1 }
 * parseTrustProxy("loopback, 10.0.0.0/8"); // { ok: true, value: ["loopback", "10.0.0.0/8"] }
 * parseTrustProxy("true");                // { ok: false, reason: "`true` trusts every hop …" }
 * parseTrustProxy("0.0.0.0/0");           // { ok: false, reason: "CIDR … is too wide …" }
 */
function parseTrustProxy(raw: string | undefined): TrustProxyResult {
    if (raw === undefined) return { ok: true, value: false };
    const text = raw.trim();
    const lower = text.toLowerCase();
    if (text === "" || lower === "false" || text === "0") return { ok: true, value: false };
    if (lower === "true") return { ok: false, reason: "`true` trusts every hop and the client-forged leftmost X-Forwarded-For entry" };
    if (/^\d+$/.test(text)) {
        const n = Number(text);
        return n >= 1 && n <= MAX_HOPS
            ? { ok: true, value: n }
            : { ok: false, reason: `hop count must be 1..${MAX_HOPS}` };
    }
    const tokens = text.split(",").map((t) => t.trim());
    for (const t of tokens) {
        const bad = checkToken(t);
        if (bad !== null) return { ok: false, reason: bad };
    }
    return { ok: true, value: tokens };
}

export { parseTrustProxy };
export type { TrustProxySetting, TrustProxyResult };
