

/**
 * @fileoverview Primary-side owner of the cluster shared state: rate-limit
 * counters, security-filter strikes/blocks, login lockout, session revocations
 * and the scheduler snapshot copy. `attach(hub)` registers the RPC handlers and
 * the sync-on-listening / release-on-exit hooks.
 *
 * Holds state, so a class. Pure data structures live in their own classes
 * (`SlidingWindowCounter`, `SuspiciousIpTracker`).
 *
 * @author senior-nodejs-engineer
 */

import { CLUSTER_RPC_METHODS, CLUSTER_TOPICS, CLUSTER_RPC_LIMITS, CLUSTER_RL_FALLBACK_REASONS } from "../../constants/clusterIpc";
import { clusterMessages } from "../../constants/messages/cluster.messages";
import { SlidingWindowCounter } from "../../middleware/security/SlidingWindowCounter";
import { SuspiciousIpTracker } from "../../middleware/security/SuspiciousIpTracker";
import { LoginLockoutPolicy } from "../../middleware/authentication/LoginLockoutPolicy";
import { LoginLockoutState } from "../../middleware/authentication/LoginLockoutState";
import { middlewareMessages } from "../../constants/messages/middleware.messages";
import { RevokedSessionSet } from "../auth/RevokedSessionSet";
import { ACCESS_REVOCATION_LIMITS } from "../../constants/authTokens";

/** Logger methods this module uses. */
type PrimaryLogger = Pick<import("../logger").Logger, "notice" | "error">;
// Validated arg shapes, one per method (see ARG_VALIDATORS in ipcSchemas.ts).
type RlHitArgs = { label: string; key: string; max: number; windowMs: number };
type RlRefundArgs = { label: string; key: string; windowMs: number; bucket: number };
type RlClearArgs = { label: string; key: string | null };
type LockoutKeyArgs = { key: string };
type AuthRevokeArgs = { entries: Array<{ fid: string; untilMs: number }> };
type SchedRecordArgs = { job: string; outcome: { label: string; status: string; detail: string | null; at: string } };

const M = CLUSTER_RPC_METHODS;
const TOPIC = CLUSTER_TOPICS;

/**
 * @class PrimaryStateServices
 */
class PrimaryStateServices {
    declare _hub: import("./ClusterRpcHub").ClusterRpcHub;
    declare _revoked: RevokedSessionSet;
    declare _counters: Map<string, SlidingWindowCounter>;
    declare _lockout: LoginLockoutState;
    declare _ipTracker: SuspiciousIpTracker;
    declare _sched: Map<unknown, unknown>;
    declare _lastStoreFullLog: number;
    declare _now: () => number;
    declare _logger: PrimaryLogger;
    /**
     * @param {object} deps
     * @param {object} deps.logger
     * @param {() => number} [deps.now=Date.now]
     * @param {LoginLockoutPolicy} [deps.lockoutPolicy] - default `LoginLockoutPolicy.fromEnv()`
     */
    constructor({ logger, now = Date.now, lockoutPolicy = LoginLockoutPolicy.fromEnv() }: { logger: PrimaryLogger; now?: () => number; lockoutPolicy?: LoginLockoutPolicy; }) {
        this._logger = logger;
        this._now = now;
        this._lastStoreFullLog = -Infinity;
        /** @type {Map<string, object>} job -> latest outcome (`at` as ISO string) */
        this._sched = new Map();
        this._ipTracker = new SuspiciousIpTracker();
        this._lockout = new LoginLockoutState({
            policy: lockoutPolicy,
            maxKeys: CLUSTER_RPC_LIMITS.MAX_LOCKOUT_KEYS,
        });
        /** @type {Map<string, SlidingWindowCounter>} `${label}|${windowMs}` -> counter */
        this._counters = new Map();
        /** Ended session families, replayed to a worker that starts later. */
        this._revoked = new RevokedSessionSet({ now });
    }

    /**
     * Registers every primary-side method and hook on the hub.
     *
     * @param {import("./ClusterRpcHub").ClusterRpcHub} hub
     */
    attach(hub: import("./ClusterRpcHub").ClusterRpcHub) {
        this._hub = hub;
        this.#attachScheduler(hub);
        this.#attachSecurityFilter(hub);
        this.#attachRateLimiter(hub);
        this.#attachLoginLockout(hub);
        this.#attachRecipients(hub);
        this.#attachAccessRevocation(hub);
    }

    // ── Access-token revocation ──────────────────────────────────────────────

    /**
     * A worker ended some session families: keep a copy (for workers that start
     * later) and fan the entries out to every other live worker.
     */
    #attachAccessRevocation(hub: import("./ClusterRpcHub").ClusterRpcHub) {
        hub.register<AuthRevokeArgs>(M.AUTH_REVOKE, ({ entries }, { worker }: { worker: import("./ClusterRpcHub").HubWorker }) => {
            for (const { fid, untilMs } of entries) this._revoked.revoke(fid, untilMs);
            hub.broadcast(TOPIC.AUTH_REVOKED, { entries }, { exceptId: worker.id });
            return null;
        });
        hub.addListeningHook((worker) => {
            const entries = this._revoked.snapshot(this._now(), ACCESS_REVOCATION_LIMITS.MAX_SYNC_ENTRIES);
            if (entries.length > 0) hub.sendTo(worker, TOPIC.AUTH_SYNC, { entries });
        });
    }

    // ── Recipient cache ──────────────────────────────────────────────────────

    #attachRecipients(hub: import("./ClusterRpcHub").ClusterRpcHub) {
        hub.register(M.RECIPIENTS_INVALIDATE, (_args, { worker }: { worker: import("./ClusterRpcHub").HubWorker }) => {
            hub.broadcast(TOPIC.RECIPIENTS_INVALIDATE, {}, { exceptId: worker.id });
            return null;
        });
    }

    // ── Rate limiter ─────────────────────────────────────────────────────────

    #attachRateLimiter(hub: import("./ClusterRpcHub").ClusterRpcHub) {
        hub.register<RlHitArgs>(M.RL_HIT, ({ label, key, max, windowMs }) => {
            const id = `${label}|${windowMs}`;
            let counter = this._counters.get(id);
            if (!counter) {
                // At the counter cap the worker counts locally instead (fallback).
                if (this._counters.size >= CLUSTER_RPC_LIMITS.MAX_RL_COUNTERS) return { fallback: true };
                counter = new SlidingWindowCounter({ maxKeys: CLUSTER_RPC_LIMITS.MAX_RL_KEYS_PER_COUNTER });
                this._counters.set(id, counter);
            }
            try {
                return counter.hit(key, max, windowMs, this._now());
            } catch (err) {
                // Key cap reached: the worker decides (auth limiters fail closed on
                // `reason: "store-full"`, the rest fall back to their local count).
                const full = (err as { name?: string })?.name === "ECACHEFULL";
                return full ? { fallback: true, reason: CLUSTER_RL_FALLBACK_REASONS.STORE_FULL } : { fallback: true };
            }
        });
        hub.register<RlRefundArgs>(M.RL_REFUND, ({ label, key, windowMs, bucket }) => {
            const counter = this._counters.get(`${label}|${windowMs}`);
            if (counter) counter.refund(key, bucket, windowMs, this._now());
            return null;
        });
        hub.register<RlClearArgs>(M.RL_CLEAR, ({ label, key }) => {
            for (const [id, counter] of this._counters) {
                if (!id.startsWith(`${label}|`)) continue;
                if (key === null) counter.flushAll();
                else counter.clearKey(key, Number(id.slice(id.lastIndexOf("|") + 1)), this._now());
            }
            return null;
        });
    }

    // ── Login lockout ────────────────────────────────────────────────────────

    /**
     * Cluster-wide per-user login lockout. The primary is the single
     * writer, so a failure counted by any worker counts for all of them. At the
     * key cap the call answers `{ fallback: true }` and the asking worker counts
     * locally (fail open to today's per-worker behaviour, never a refusal).
     */
    #attachLoginLockout(hub: import("./ClusterRpcHub").ClusterRpcHub) {
        hub.register<LockoutKeyArgs>(M.LOCKOUT_CHECK, ({ key }) => {
            try {
                return this._lockout.check(key, this._now());
            } catch {
                return { fallback: true };
            }
        });
        hub.register<LockoutKeyArgs>(M.LOCKOUT_FAIL, ({ key }) => {
            try {
                const r = this._lockout.fail(key, this._now());
                if ("fallback" in r) this.#logStoreFull();
                return r;
            } catch {
                return { fallback: true };
            }
        });
        hub.register<LockoutKeyArgs>(M.LOCKOUT_CLEAR, ({ key }) => {
            this._lockout.clear(key);
            return null;
        });
    }

    /** Store full of LOCKED entries: error-level CLUSTER_LOCKOUT_FALLBACK, throttled. */
    #logStoreFull() {
        const now = this._now();
        if (now - this._lastStoreFullLog < CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS) return;
        this._lastStoreFullLog = now;
        this._logger.error(clusterMessages.CLUSTER_LOCKOUT_FALLBACK("store-full"));
    }

    // ── Security filter ──────────────────────────────────────────────────────

    #attachSecurityFilter(hub: import("./ClusterRpcHub").ClusterRpcHub) {
        hub.register<{ ip: string }>(M.SF_STRIKE, ({ ip }) => {
            const r = this._ipTracker.strike(ip, this._now());
            if (r.justBlocked) hub.broadcast(TOPIC.SF_BLOCK, { ip, blockedUntil: r.blockedUntil });
            return null;
        });
        hub.register<{ ip: string; actor: string | null }>(M.SF_UNBLOCK, ({ ip, actor }) => {
            const cleared = this._ipTracker.unblock(ip);
            if (cleared) this._logger.notice(middlewareMessages.SUSPICIOUS_IP_UNBLOCKED(ip, actor ?? "system"));
            hub.broadcast(TOPIC.SF_UNBLOCKED, { ip });
            return { cleared };
        });
        hub.addListeningHook((worker) => {
            const blocks = this._ipTracker.blocksSnapshot(this._now(), CLUSTER_RPC_LIMITS.SF_SYNC_MAX_ENTRIES);
            if (blocks.length > 0) hub.sendTo(worker, TOPIC.SF_SYNC, { blocks });
        });
    }

    // ── Scheduler state ──────────────────────────────────────────────────────

    #attachScheduler(hub: import("./ClusterRpcHub").ClusterRpcHub) {
        hub.register<SchedRecordArgs>(M.SCHED_RECORD, ({ job, outcome }, { worker }: { worker: import("./ClusterRpcHub").HubWorker }) => {
            this._sched.set(job, outcome);
            hub.broadcast(TOPIC.SCHED_STATE, { job, outcome }, { exceptId: worker.id });
            return null;
        });
        hub.addListeningHook((worker) => {
            if (this._sched.size === 0) return;
            hub.sendTo(worker, TOPIC.SCHED_SYNC, { state: Object.fromEntries(this._sched) });
        });
    }
}

export { PrimaryStateServices };
