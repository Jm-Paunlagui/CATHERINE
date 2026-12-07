/**
 * QA item 14 - cluster clearKey across a window rollover.
 *
 * A client is counted on the PRIMARY in window N and again in window N+1 (both
 * window buckets hold hits), then gets refused. The worker's clearKey sends
 * RL_CLEAR with the BASE key; the primary must delete BOTH live window buckets,
 * so the client's next request passes with a FULL budget (if only the current
 * bucket were cleared, the weighted previous one would leave it at ~0 remaining).
 *
 * Wiring: a real express app with a clusterShared RateLimiterMiddleware, a real
 * ClusterRpcHub + PrimaryStateServices; clusterRpc.call/notify are bridged
 * in-process to the handlers the primary registered. The clock is faked
 * (Date only, so sockets and supertest keep real timers) and walked across the
 * window boundary.
 */
import express from "express";
import request from "supertest";
import { RateLimiterMiddleware } from "../../../src/middleware/security/RateLimiterMiddleware";
import { PrimaryStateServices } from "../../../src/utils/cluster/PrimaryStateServices";
import { ClusterRpcHub } from "../../../src/utils/cluster/ClusterRpcHub";
import { LoginLockoutPolicy } from "../../../src/middleware/authentication/LoginLockoutPolicy";
import { clusterRpc } from "../../../src/utils/cluster/ClusterRpcClient";
import { CLUSTER_RPC_METHODS as M } from "../../../src/constants/clusterIpc";
import { logger } from "../../../src/utils/logger";

const W = 60_000;
const MAX = 2;
const N_START = 1_700_000_040_000 - (1_700_000_040_000 % W); // a window boundary

type Handler = (args: Record<string, unknown>, ctx: { worker: { id: number; send(m: unknown): unknown } }) => unknown;

function primary() {
    const hub = new ClusterRpcHub({ logger: { warning: () => undefined }, getLiveWorkers: () => [], getLeader: () => null, now: () => Date.now() });
    const register = vi.spyOn(hub, "register");
    const svc = new PrimaryStateServices({ logger: { notice: vi.fn(), error: vi.fn() }, now: () => Date.now(), lockoutPolicy: new LoginLockoutPolicy() });
    svc.attach(hub);
    const handlers = new Map<string, Handler>(register.mock.calls.map(([m, fn]) => [m, fn as Handler]));
    const worker = { id: 1, send: () => true };
    const run = (m: string, args: Record<string, unknown>) => handlers.get(m)!(args, { worker });
    return { svc, run };
}

describe("cluster clearKey across a window rollover", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("clears both window buckets on the primary and the client passes with a full budget", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(N_START + W - 1_000); // late in window N
        vi.spyOn(logger, "warning").mockResolvedValue(undefined);

        const { svc, run } = primary();
        const sentKeys: string[] = [];
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        vi.spyOn(clusterRpc, "call").mockImplementation(async (_t, method, args = {}) => {
            if (method === M.RL_HIT) sentKeys.push(String(args.key));
            return run(method, args);
        });
        const notify = vi.spyOn(clusterRpc, "notify").mockImplementation((method, args = {}) => {
            run(method, args);
            return true;
        });

        const limiter = new RateLimiterMiddleware({ max: MAX, windowMs: W, label: "chaos:rollover" });
        const app = express();
        app.use(limiter.handle);
        app.get("/x", (_req, res) => res.json({ ok: true }));
        const agent = request(app);

        expect((await agent.get("/x")).status).toBe(200); // counted in window N
        vi.setSystemTime(N_START + W + 1_000); // rollover: window N+1, N still weighted ~59/60
        expect((await agent.get("/x")).status).toBe(200); // counted in window N+1
        expect((await agent.get("/x")).status).toBe(200); // estimate 0.98 + 1 < 2 -> counted
        expect((await agent.get("/x")).status).toBe(429); // refused

        const counter = svc._counters.get(`chaos:rollover|${W}`);
        expect(counter).toBeDefined();
        const key = sentKeys[0];
        expect(sentKeys.every((k) => k === key)).toBe(true);
        expect(counter!.store.get<number>(`${key}:${N_START}`)).toBe(1);
        expect(counter!.store.get<number>(`${key}:${N_START + W}`)).toBe(2);

        limiter.clearKey(key);
        expect(notify).toHaveBeenCalledWith(M.RL_CLEAR, { label: "chaos:rollover", key });
        expect(counter!.store.get<number>(`${key}:${N_START}`)).toBeUndefined();
        expect(counter!.store.get<number>(`${key}:${N_START + W}`)).toBeUndefined();
        expect(counter!.size).toBe(0);

        const after = await agent.get("/x");
        expect(after.status).toBe(200);
        expect(Number(after.headers["ratelimit-remaining"])).toBe(MAX - 1); // full budget, prev bucket gone too
        limiter._counter.close();
        counter!.close();
    });

    it("control: clearing only the current bucket would NOT give the full budget back", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(N_START + W - 1_000);
        const { svc, run } = primary();
        const hit = { label: "ctl", key: "rl:ip:9.9.9.9", max: MAX, windowMs: W };
        run(M.RL_HIT, hit);
        vi.setSystemTime(N_START + W + 1_000);
        run(M.RL_HIT, hit);
        const counter = svc._counters.get(`ctl|${W}`)!;
        counter.del(`rl:ip:9.9.9.9:${N_START + W}`); // current bucket only
        const r = run(M.RL_HIT, hit) as { remaining: number };
        expect(r.remaining).toBe(0); // the previous bucket still weighs in
        counter.close();
    });
});
