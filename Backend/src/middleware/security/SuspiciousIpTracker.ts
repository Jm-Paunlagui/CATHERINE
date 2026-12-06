

/**
 * @fileoverview Suspicious-IP strike/block bookkeeping, extracted unchanged
 * from `SecurityFilterMiddleware`. In single-process mode it is the source of
 * truth; in a cluster the primary owns the strikes and every worker holds a
 * mirror of the blocks (`applyBlock`) so the per-request check stays local.
 *
 * Keys are normalised with `ipBucket` (IPv6 clients share their /64) and the
 * record map is capped at `maxKeys` (CWE-400): a new offender at the cap evicts
 * the oldest NON-blocked record; if every record is blocked the new offender is
 * not tracked and a warning is logged at most once per `REJECT_LOG_GAP_MS`.
 *
 * A block MIRRORED FROM THE PRIMARY (`applyBlock`) is different: the primary
 * owns the decision and a worker that drops it would let a blocked offender
 * through on that worker, so it ALWAYS applies. At the cap it evicts a
 * non-blocked record first, otherwise the block expiring soonest (it protects
 * for the shortest remaining time), and logs `SUSPICIOUS_IP_BLOCK_EVICTED` at
 * most once per `REJECT_LOG_GAP_MS`. The O(records) scan runs only on that path.
 *
 * Complexity: O(1) per strike / check (amortised; the eviction scan is O(records)
 * and rate-limited to once per second when every record is blocked); the cleanup sweep is O(tracked IPs) once
 * an hour on an unref'd timer.
 *
 * @author senior-nodejs-engineer
 */

import { logger } from "../../utils/logger";
import { middlewareMessages } from "../../constants/messages/middleware.messages";
import { RATE_LIMIT_DEFAULTS } from "../../constants/rateLimits";
import { CLUSTER_RPC_LIMITS } from "../../constants/clusterIpc";
import { ipBucket } from "../../utils/http/ipBucket";

const DEFAULT_THRESHOLD = 10;
const DEFAULT_BLOCK_MS = 60 * 60 * 1000;
const CLEANUP_EVERY_MS = 60 * 60 * 1000;
const STALE_AFTER_MS = 24 * 60 * 60 * 1000;
/** Minimum gap between full eviction scans when every record is blocked. */
const FULL_SCAN_GAP_MS = 1000;

/**
 * @class SuspiciousIpTracker
 * @description Holds the per-IP record map and the hourly cleanup timer.
 */
class SuspiciousIpTracker {
    static DEFAULT_THRESHOLD = DEFAULT_THRESHOLD;
    static DEFAULT_BLOCK_MS = DEFAULT_BLOCK_MS;
    declare _cleanupTimer: Timer;
    declare _blockMs: number;
    declare _threshold: number;
    declare _maxKeys: number;
    declare _lastFullScan: number;
    declare _lastFullWarn: number;
    declare _lastEvictWarn: number;
    declare records: Map<string, { count: number; blockedUntil: number; lastSeen: number; }>;

    /**
     * @param {object} [opts]
     * @param {number} [opts.threshold=10]
     * @param {number} [opts.blockMs=3600000]
     * @param {Map<string, {count: number, blockedUntil: number, lastSeen: number}>} [opts.records]
     * @param {number} [opts.maxKeys] record cap (default RATE_LIMIT_DEFAULTS.SUSPICIOUS_IP_MAX_KEYS)
     */
    constructor({ threshold = DEFAULT_THRESHOLD, blockMs = DEFAULT_BLOCK_MS, records = new Map(), maxKeys = RATE_LIMIT_DEFAULTS.SUSPICIOUS_IP_MAX_KEYS }: { threshold?: number; blockMs?: number; records?: Map<string, { count: number; blockedUntil: number; lastSeen: number; }>; maxKeys?: number; } = {}) {
        this.records = records;
        this._maxKeys = maxKeys;
        this._lastFullScan = -Infinity;
        this._lastFullWarn = -Infinity;
        this._lastEvictWarn = -Infinity;
        this._threshold = threshold;
        this._blockMs = blockMs;
        this._cleanupTimer = setInterval(() => {
            const cutoff = Date.now() - STALE_AFTER_MS;
            for (const [ip, r] of this.records) {
                if (r.lastSeen < cutoff) this.records.delete(ip);
            }
        }, CLEANUP_EVERY_MS);
        if (this._cleanupTimer.unref) this._cleanupTimer.unref();
    }

    /**
     * @param {string} ip
     * @param {number} [now=Date.now()]
     * @returns {boolean} the IP is inside an active block
     */
    isBlocked(ip: string, now: number = Date.now()): boolean {
        const record = this.records.get(ipBucket(ip));
        return Boolean(record && record.blockedUntil > now);
    }

    /**
     * Records one suspicious request. A lapsed block resets the counter (see the
     * ratchet note in SecurityFilterMiddleware history); an active block is a no-op.
     *
     * @param {string} ip
     * @param {number} [now=Date.now()]
     * @returns {{blocked: boolean, blockedUntil: number, justBlocked: boolean}}
     */
    strike(rawIp: string, now: number = Date.now()): { blocked: boolean; blockedUntil: number; justBlocked: boolean; } {
        const ip = ipBucket(rawIp);
        const existing = this.records.get(ip);
        if (existing === undefined && this.records.size >= this._maxKeys && !this.#makeRoom(now)) {
            return { blocked: false, blockedUntil: 0, justBlocked: false };
        }
        const record = existing || { count: 0, blockedUntil: 0, lastSeen: now };

        if (record.blockedUntil > now) {
            return { blocked: true, blockedUntil: record.blockedUntil, justBlocked: false };
        }

        // A LAPSED block resets the counter. Without this the counter is a
        // one-way ratchet: once an IP reaches the threshold its count stays at or
        // above it forever, so the FIRST suspicious request after each block
        // expires immediately arms another full block - permanently, with a
        // service restart as the only remedy. There is no reverse proxy in front
        // of this API, so `req.ip` is a real workstation and the realistic victim
        // is a legitimate user behind a misconfigured tool. Serving the block is
        // unchanged; this only restores the SECOND offence budget after the
        // penalty has been served.
        if (record.blockedUntil !== 0) {
            record.count = 0;
            record.blockedUntil = 0;
            logger.notice(middlewareMessages.SUSPICIOUS_IP_BLOCK_EXPIRED(ip));
        }

        record.count++;
        record.lastSeen = now;

        let justBlocked = false;
        if (record.count >= this._threshold) {
            record.blockedUntil = now + this._blockMs;
            justBlocked = true;
            logger.warning(
                middlewareMessages.SUSPICIOUS_IP_BLOCKED(ip, new Date(record.blockedUntil).toISOString()),
                { requestCount: record.count },
            );
        }

        // delete+set keeps Map insertion order = least-recently-struck first.
        this.records.delete(ip);
        this.records.set(ip, record);
        return { blocked: record.blockedUntil > now, blockedUntil: record.blockedUntil, justBlocked };
    }

    /**
     * Clears a block and its counter.
     *
     * @param {string} ip
     * @returns {boolean} a record existed
     */
    unblock(ip: string): boolean {
        return this.records.delete(ipBucket(ip));
    }

    /**
     * Frees one slot by deleting the oldest record whose block has lapsed.
     * When every record is blocked, scans at most once per second and warns at
     * most once per REJECT_LOG_GAP_MS.
     *
     * @param {number} now
     * @returns {boolean} a slot is free
     */
    #makeRoom(now: number): boolean {
        if (now - this._lastFullScan < FULL_SCAN_GAP_MS) return false;
        for (const [key, r] of this.records) {
            if (r.blockedUntil <= now) {
                this.records.delete(key);
                return true;
            }
        }
        this._lastFullScan = now;
        if (now - this._lastFullWarn >= CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS) {
            this._lastFullWarn = now;
            logger.warning(middlewareMessages.SUSPICIOUS_IP_STORE_FULL(this._maxKeys));
        }
        return false;
    }

    /**
     * Makes room for a block mirrored from the primary, which must never be
     * dropped: evicts a non-blocked record if any, else the block that expires
     * soonest. Warns (throttled) when a live block had to go. O(records).
     *
     * @param {number} now
     */
    #evictForMirroredBlock(now: number): void {
        let soonestKey: string | undefined;
        let soonest = Infinity;
        for (const [key, r] of this.records) {
            if (r.blockedUntil <= now) {
                this.records.delete(key);
                return;
            }
            if (r.blockedUntil < soonest) {
                soonest = r.blockedUntil;
                soonestKey = key;
            }
        }
        if (soonestKey === undefined) return;
        this.records.delete(soonestKey);
        if (now - this._lastEvictWarn >= CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS) {
            this._lastEvictWarn = now;
            logger.warning(middlewareMessages.SUSPICIOUS_IP_BLOCK_EVICTED(soonestKey, this._maxKeys));
        }
    }

    /**
     * Mirrors a block decided elsewhere (the primary) without logging a new alert.
     * Always applies: at the cap it evicts to make room (see the file header).
     *
     * @param {string} ip
     * @param {number} blockedUntil
     * @param {number} [now=Date.now()]
     */
    applyBlock(rawIp: string, blockedUntil: number, now: number = Date.now()) {
        const ip = ipBucket(rawIp);
        if (!this.records.has(ip) && this.records.size >= this._maxKeys) this.#evictForMirroredBlock(now);
        this.records.set(ip, { count: this._threshold, blockedUntil, lastSeen: now });
    }

    /**
     * @param {number} [now=Date.now()]
     * @param {number} [limit=Infinity]
     * @returns {{ip: string, blockedUntil: number}[]} active blocks
     */
    blocksSnapshot(now: number = Date.now(), limit: number = Infinity): { ip: string; blockedUntil: number; }[] {
        const out: { ip: string; blockedUntil: number; }[] = [];
        if (limit <= 0) return out;
        for (const [ip, r] of this.records) {
            if (r.blockedUntil > now) {
                out.push({ ip, blockedUntil: r.blockedUntil });
                if (out.length >= limit) break;
            }
        }
        return out;
    }

    /**
     * Same shape `SecurityFilterMiddleware.getStats()` has always returned.
     *
     * @param {number} [now=Date.now()]
     * @returns {object}
     */
    stats(now: number = Date.now()): Record<string, unknown> {
        const blocked: { ip: string; count: number; blockedUntil: string; }[] = [];
        const suspicious: { ip: string; count: number; lastSeen: string; }[] = [];
        for (const [ip, r] of this.records) {
            if (r.blockedUntil > now) {
                blocked.push({ ip, count: r.count, blockedUntil: new Date(r.blockedUntil).toISOString() });
            } else if (r.count > 0) {
                suspicious.push({ ip, count: r.count, lastSeen: new Date(r.lastSeen).toISOString() });
            }
        }
        return {
            totalTracked: this.records.size,
            blocked: blocked.length,
            suspicious: suspicious.length,
            blockedIPs: blocked,
            suspiciousIPs: suspicious,
        };
    }

    /** Stops the cleanup timer (tests). */
    dispose() {
        clearInterval(this._cleanupTimer);
    }
}

export { SuspiciousIpTracker };
