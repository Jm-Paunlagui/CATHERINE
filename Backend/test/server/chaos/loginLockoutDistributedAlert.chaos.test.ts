/**
 * QA item 12 - LOGIN_FAILURES_DISTRIBUTED on the CLUSTER path.
 *
 * In a cluster worker the hard-lock counters live on the primary
 * (recordFailureAsync -> clusterRpc.call returns the primary's verdict), but the
 * per-username spread (soft delay + distributed alert) is per worker and must
 * still be fed on that path. The unit suite covers only the local path
 * (loginLockout.hardening.test.ts). Here the primary answers normally (non-null),
 * and the critical line must fire exactly once per spread window, then again
 * once in the next window.
 */
import { LoginLockoutMiddleware } from "../../../src/middleware/authentication/LoginLockoutMiddleware";
import { LoginFailureSpread } from "../../../src/middleware/authentication/LoginFailureSpread";
import { CacheStore } from "../../../src/middleware/cache/CacheStore";
import { clusterRpc } from "../../../src/utils/cluster/ClusterRpcClient";
import { CLUSTER_RPC_METHODS as M } from "../../../src/constants/clusterIpc";
import { logger } from "../../../src/utils/logger";

const WINDOW_MS = 60_000;
const DISTINCT = 3;

/** A primary verdict for a counted, non-locking failure. */
const counted = { ignored: false, failCount: 1, currentMax: 5, engaged: false, lockDurationMs: null, cycles: 0 };

let seq = 0;
const mk = () =>
    new LoginLockoutMiddleware({
        maxAttempts: 5,
        lockoutMode: "fixed",
        lockoutDurationMs: 10_000,
        retryDecrement: 0,
        store: new CacheStore(`dist-alert-${++seq}`, { ttl: 86400 }),
        spread: new LoginFailureSpread({ windowMs: WINDOW_MS, alertDistinctIps: DISTINCT }),
    });

describe("distributed-failure alert on the cluster path", () => {
    let call: ReturnType<typeof vi.spyOn>;
    let critical: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(1_700_000_000_000);
        vi.spyOn(clusterRpc, "active", "get").mockReturnValue(true);
        call = vi.spyOn(clusterRpc, "call").mockResolvedValue(counted);
        critical = vi.spyOn(logger, "critical").mockResolvedValue(undefined);
        vi.spyOn(logger, "warning").mockResolvedValue(undefined);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    const alerts = () => critical.mock.calls.map((c) => String(c[0])).filter((m) => m.includes("distinct client networks"));

    it("fires once when the threshold is crossed, not again for later networks in the same window", async () => {
        const l = mk();
        const ips = ["10.0.1.1", "10.0.2.1", "10.0.3.1", "10.0.4.1", "10.0.5.1", "2001:db8:9::1"];
        for (const ip of ips) await l.recordFailureAsync("target.user", ip);

        // every failure went to the primary (non-null verdict -> cluster path, no local fallback)
        expect(call).toHaveBeenCalledTimes(ips.length);
        for (const c of call.mock.calls) expect(c[1]).toBe(M.LOCKOUT_FAIL);
        expect(l._readState("target.user", "10.0.1.1").failCount).toBe(0);

        expect(alerts()).toHaveLength(1);
        expect(alerts()[0]).toContain("target.user");
        expect(alerts()[0]).toContain(`${DISTINCT} distinct`);
    });

    it("the same network repeating never alerts", async () => {
        const l = mk();
        for (let i = 0; i < 20; i++) await l.recordFailureAsync("target.user", "10.0.1.1");
        expect(alerts()).toHaveLength(0);
    });

    it("fires again, once, in the next window", async () => {
        const l = mk();
        for (const ip of ["10.0.1.1", "10.0.2.1", "10.0.3.1", "10.0.4.1"]) await l.recordFailureAsync("target.user", ip);
        expect(alerts()).toHaveLength(1);

        vi.advanceTimersByTime(WINDOW_MS);
        for (const ip of ["10.1.1.1", "10.1.2.1", "10.1.3.1", "10.1.4.1", "10.1.5.1"]) await l.recordFailureAsync("target.user", ip);
        expect(alerts()).toHaveLength(2);
    });

    it("an ignored-while-locked verdict from the primary still feeds the spread (one alert)", async () => {
        call.mockResolvedValue({ ...counted, ignored: true });
        const l = mk();
        for (const ip of ["10.0.1.1", "10.0.2.1", "10.0.3.1"]) await l.recordFailureAsync("target.user", ip);
        expect(alerts()).toHaveLength(1);
    });
});
