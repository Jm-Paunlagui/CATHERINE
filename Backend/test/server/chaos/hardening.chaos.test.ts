/**
 * Chaos for the hardening changes: a full limiter store fails open with ONE
 * warning; the primary clears both windows of a client; a primary that is down
 * leaves lockout keyed on (user, IP) locally; the pre-parse limiter never
 * touches the primary; a hung audit insert does not stall shutdown.
 */
import type { Request, Response } from "express";
import { RateLimiterMiddleware } from "../../../src/middleware/security/RateLimiterMiddleware";
import { LoginLockoutMiddleware, lockKey } from "../../../src/middleware/authentication/LoginLockoutMiddleware";
import { CacheStore } from "../../../src/middleware/cache/CacheStore";
import { PrimaryStateServices } from "../../../src/utils/cluster/PrimaryStateServices";
import { LoginLockoutPolicy } from "../../../src/middleware/authentication/LoginLockoutPolicy";
import { clusterRpc } from "../../../src/utils/cluster/ClusterRpcClient";
import { CLUSTER_RPC_METHODS as M } from "../../../src/constants/clusterIpc";
import { logger } from "../../../src/utils/logger";
import AuditLogService from "../../../src/services/AuditLogService";
import AuditLogModel from "../../../src/models/audit.log.model";

const mkReq = (ip: string) => ({ ip, path: "/api/v1/x", method: "GET", headers: {} }) as unknown as Request;
const mkRes = () => {
    const res = { statusCode: 200, locals: {}, headersSent: false, setHeader() {}, status() { return res; }, json() { return res; }, once() {} };
    return res as unknown as Response;
};

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("A4: store full -> fail open + one warning", () => {
    it("never refuses and warns once per gap", () => {
        const warn = vi.spyOn(logger, "warning").mockImplementation((() => Promise.resolve()) as never);
        const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, maxKeys: 3, label: "chaos:full" });
        let passed = 0;
        for (let i = 0; i < 40; i++) l.handle(mkReq(`10.0.0.${i}`), mkRes(), () => passed++);
        expect(passed).toBe(40);
        expect(warn.mock.calls.filter((c) => String(c[0]).includes("store is full"))).toHaveLength(1);
        l._counter.close();
    });
});

describe("A6: the primary clears both windows", () => {
    it("a clear request frees a client that was counted in two consecutive windows", () => {
        const hub = { handlers: new Map<string, (a: never, c: never) => unknown>(), register(m: string, fn: (a: never, c: never) => unknown) { this.handlers.set(m, fn); }, addListeningHook() {}, broadcast() {}, sendTo() {} };
        const clock = { t: 1_700_000_040_000 };
        const svc = new PrimaryStateServices({ logger: { notice: vi.fn(), error: vi.fn() }, now: () => clock.t, lockoutPolicy: new LoginLockoutPolicy() });
        svc.attach(hub as never);
        const run = (m: string, args: Record<string, unknown>) => hub.handlers.get(m)!(args as never, { worker: { id: 1 } } as never) as Record<string, unknown>;
        const args = { label: "rl", key: "rl:ip:1.2.3.4", max: 1, windowMs: 60_000 };
        run(M.RL_HIT, args);
        clock.t += 60_000; // next window: the previous one is still weighted in
        expect(run(M.RL_HIT, args).allowed).toBe(false);
        run(M.RL_CLEAR, { label: "rl", key: "rl:ip:1.2.3.4" });
        expect(run(M.RL_HIT, args).allowed).toBe(true);
    });

    it("the worker tells the primary the BASE key (so the primary can clear both windows)", () => {
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        const notify = vi.spyOn(clusterRpc, "notify").mockReturnValue(true);
        const l = new RateLimiterMiddleware({ max: 1, windowMs: 60_000, label: "chaos:clear" });
        l.clearKey("rl:ip:9.9.9.9");
        expect(notify).toHaveBeenCalledWith("rl.clear", { label: "chaos:clear", key: "rl:ip:9.9.9.9" });
        l._counter.close();
    });
});

describe("B2: primary down -> local lockout stays keyed on (user, IP)", () => {
    it("falls back locally and keeps the attacker's lock off the owner's address", async () => {
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        vi.spyOn(clusterRpc, "call").mockRejectedValue(Object.assign(new Error("rpc"), { code: "TIMEOUT" }));
        vi.spyOn(logger, "warning").mockImplementation((() => Promise.resolve()) as never);
        const l = new LoginLockoutMiddleware({ maxAttempts: 2, lockoutMode: "fixed", lockoutDurationMs: 30_000, store: new CacheStore("chaos-lock", { ttl: 86400 }) });
        await l.recordFailureAsync("victim", "203.0.113.9");
        await l.recordFailureAsync("victim", "203.0.113.9");
        await expect(l.checkAsync("victim", "203.0.113.9")).resolves.toMatchObject({ locked: true });
        await expect(l.checkAsync("victim", "198.51.100.1")).resolves.toEqual({ locked: false });
        expect(lockKey("victim", "203.0.113.9")).not.toBe(lockKey("victim", "198.51.100.1"));
    });
});

describe("B1: the pre-parse limiter never asks the primary", () => {
    it("cluster active, primary dead: still limits locally, zero RPC", () => {
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        const call = vi.spyOn(clusterRpc, "call").mockRejectedValue(new Error("dead"));
        const notify = vi.spyOn(clusterRpc, "notify");
        vi.spyOn(logger, "warning").mockImplementation((() => Promise.resolve()) as never);
        const l = new RateLimiterMiddleware({ max: 2, windowMs: 60_000, clusterShared: false, stampRequestId: true });
        const codes: number[] = [];
        for (let i = 0; i < 4; i++) {
            const res = mkRes();
            l.handle(mkReq("10.5.5.5"), res, () => codes.push(200));
            if ((res as unknown as { statusCode: number }).statusCode === 200 && codes.length === i) codes.push(429);
        }
        expect(codes).toEqual([200, 200, 429, 429]);
        expect(call).not.toHaveBeenCalled();
        expect(notify).not.toHaveBeenCalled();
        l._counter.close();
    });
});

describe("A5: a hung audit insert cannot stall shutdown", () => {
    it("the final flush is bounded by its own timeout even while an insert is stuck", async () => {
        vi.useFakeTimers();
        vi.spyOn(logger, "warning").mockImplementation((async () => {}) as never);
        (AuditLogService.insertAsync as unknown as { mockRestore?: () => void }).mockRestore?.();
        AuditLogService._pending = [];
        AuditLogService._flushing = null;
        AuditLogService._stuckInsert = null;
        vi.spyOn(AuditLogModel, "insertBatch").mockImplementation((() => new Promise(() => {})) as never);
        vi.spyOn(AuditLogModel, "insert").mockImplementation((() => new Promise(() => {})) as never);
        for (let i = 0; i < 25; i++) void AuditLogService.insertAsync({ REQUEST_ID: `r${i}` } as never);
        await vi.advanceTimersByTimeAsync(AuditLogService.AUDIT_INSERT_TIMEOUT_MS + 1);
        expect(AuditLogService._stuckInsert).not.toBeNull();
        void AuditLogService.insertAsync({ REQUEST_ID: "last" } as never);
        const done = AuditLogService.flushPending({ final: true });
        await vi.advanceTimersByTimeAsync(AuditLogService.FINAL_FLUSH_TIMEOUT_MS + 1);
        await expect(done).resolves.toBeUndefined();
        AuditLogService._stuckInsert = null;
        AuditLogService._pending = [];
        if (AuditLogService._flushTimer) clearTimeout(AuditLogService._flushTimer);
        AuditLogService._flushTimer = null;
    });
});
