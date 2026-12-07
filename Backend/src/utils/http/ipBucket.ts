/**
 * @fileoverview Per-client key normalisation. IPv6 clients are keyed on their
 * /64 (a single subscriber routinely owns a whole /64, so keying on the full
 * address lets one host rotate through 2^64 keys). IPv4 and non-IP values are
 * returned unchanged. The result is itself a valid IP address, so schema
 * validators (`isIp`) and cluster sync payloads still accept it.
 *
 * Complexity: O(len) time, O(1) extra space.
 */

import net from "net";

const MAPPED_PREFIX = "::ffff:";

/**
 * Expands an IPv6 address to 8 numeric hextets, or null when not parseable.
 *
 * @param {string} ip - A syntactically valid IPv6 address (zone already removed).
 * @returns {number[] | null}
 */
function expandV6(ip: string): number[] | null {
    let addr = ip;
    // Embedded IPv4 tail (e.g. ::ffff:1.2.3.4 or 64:ff9b::1.2.3.4) becomes two hextets.
    const lastColon = addr.lastIndexOf(":");
    const tail = addr.slice(lastColon + 1);
    if (tail.includes(".")) {
        if (!net.isIPv4(tail)) return null;
        const o = tail.split(".").map(Number);
        const hi = ((o[0] << 8) | o[1]).toString(16);
        const lo = ((o[2] << 8) | o[3]).toString(16);
        addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
    }
    const dbl = addr.indexOf("::");
    let head: string[];
    let rest: string[];
    if (dbl === -1) {
        head = addr.split(":");
        rest = [];
    } else {
        head = addr.slice(0, dbl) === "" ? [] : addr.slice(0, dbl).split(":");
        rest = addr.slice(dbl + 2) === "" ? [] : addr.slice(dbl + 2).split(":");
    }
    const missing = dbl === -1 ? 0 : 8 - head.length - rest.length;
    if (missing < 0 || (dbl === -1 && head.length !== 8)) return null;
    const parts = [...head, ...new Array<string>(missing).fill("0"), ...rest];
    if (parts.length !== 8) return null;
    const nums = parts.map((p) => parseInt(p, 16));
    return nums.some((n) => Number.isNaN(n)) ? null : nums;
}

/**
 * Shared body of `ipBucket` / `ipBucket48`: IPv4-mapped unwrapped, IPv6 cut to its
 * first `hextets` groups (`h1:h2::`-style, lower case, no leading zeros), anything
 * else unchanged.
 *
 * @param {string} ip - Raw client address.
 * @param {number} hextets - Prefix length in 16-bit groups (4 = /64, 3 = /48).
 * @returns {string}
 */
function prefixBucket(ip: string, hextets: number): string {
    if (typeof ip !== "string" || ip === "") return ip;
    let v = ip;
    if (v.length > MAPPED_PREFIX.length && v.slice(0, MAPPED_PREFIX.length).toLowerCase() === MAPPED_PREFIX) {
        const rest = v.slice(MAPPED_PREFIX.length);
        if (net.isIPv4(rest)) return rest;
    }
    const pct = v.indexOf("%");
    if (pct !== -1) v = v.slice(0, pct);
    if (!net.isIPv6(v)) return ip;
    const groups = expandV6(v);
    if (groups === null) return ip;
    return `${groups.slice(0, hextets).map((h) => h.toString(16)).join(":")}::`;
}

/**
 * Normalises a client address to its rate-limit / strike bucket.
 *
 * - `::ffff:a.b.c.d` (IPv4-mapped) becomes `a.b.c.d`.
 * - IPv6 becomes its /64 as `h1:h2:h3:h4::` (lower case, no leading zeros).
 * - Anything else (IPv4, "unknown", garbage) is returned unchanged.
 *
 * @param {string} ip - Raw client address.
 * @returns {string} Bucket key.
 * @example
 * ipBucket("2001:db8:1:2:aaaa::1"); // "2001:db8:1:2::"
 * ipBucket("::ffff:10.0.0.5");      // "10.0.0.5"
 * ipBucket("10.0.0.5");             // "10.0.0.5"
 */
function ipBucket(ip: string): string {
    return prefixBucket(ip, 4);
}

/**
 * Coarser bucket for the login-failure tier: an IPv6 address becomes its /48 as
 * `h1:h2:h3::` (a site allocation holds 65 536 /64s, so keying on the /64 lets its
 * owner rotate through fresh budgets). IPv4 keeps its own address and IPv4-mapped
 * IPv6 (`::ffff:a.b.c.d`) becomes `a.b.c.d`, exactly as in `ipBucket`.
 *
 * Complexity: O(len) time, O(1) extra space.
 *
 * @param {string} ip - Raw client address.
 * @returns {string} Bucket key.
 * @example
 * ipBucket48("2001:db8:1:2:aaaa::1"); // "2001:db8:1::"
 * ipBucket48("10.0.0.5");             // "10.0.0.5"
 */
function ipBucket48(ip: string): string {
    return prefixBucket(ip, 3);
}

export { ipBucket, ipBucket48 };
