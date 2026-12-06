import { afterEach, vi } from "vitest";

const ENV_KEYS = [
    "RATE_LIMIT_MAX_KEYS",
    "PRE_PARSE_RATE_LIMIT_MAX",
    "PRE_PARSE_RATE_LIMIT_WINDOW_MS",
    "PRE_PARSE_REFUSAL_LOG_GAP_MS",
    "LOGIN_LOCKOUT_MAX_DURATION_MS",
    "LOGIN_SOFT_DELAY_BASE_MS",
    "LOGIN_SOFT_DELAY_MAX_MS",
    "LOGIN_FAILURE_ALERT_DISTINCT_IPS",
];

async function load(env: Record<string, string | undefined>) {
    const saved: Record<string, string | undefined> = {};
    for (const k of ENV_KEYS) saved[k] = process.env[k];
    for (const k of ENV_KEYS) delete process.env[k];
    for (const [k, v] of Object.entries(env)) if (v !== undefined) process.env[k] = v;
    vi.resetModules();
    const rate = await import("../../../../src/constants/rateLimits");
    const lock = await import("../../../../src/constants/loginLockout");
    const body = await import("../../../../src/constants/bodyLimits");
    const cluster = await import("../../../../src/constants/clusterIpc");
    for (const k of ENV_KEYS) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
    }
    return { rate, lock, body, cluster };
}

afterEach(() => vi.resetModules());

describe("rateLimits / loginLockout / bodyLimits constants", () => {
    it("defaults", async () => {
        const { rate, lock, body, cluster } = await load({});
        expect(rate.RATE_LIMIT_DEFAULTS.MAX_KEYS).toBe(200_000);
        expect(rate.RATE_LIMIT_DEFAULTS.PRE_PARSE).toMatchObject({ MAX: 600, WINDOW_MS: 60_000, LABEL: "RateLimit:pre-parse" });
        expect(rate.RATE_LIMIT_DEFAULTS.PRE_PARSE.REFUSAL_LOG_GAP_MS).toBe(cluster.CLUSTER_RPC_LIMITS.REJECT_LOG_GAP_MS);
        expect(rate.RATE_LIMIT_DEFAULTS.SUSPICIOUS_IP_MAX_KEYS).toBe(100_000);
        expect(rate.RATE_LIMIT_DEFAULTS.IDEMPOTENCY_MAX_KEYS).toBe(50_000);
        expect(rate.SECURITY_FILTER_MAX_URL_CHARS).toBe(4096);
        expect(lock.LOGIN_LOCKOUT_LIMITS).toMatchObject({
            MAX_LOCK_MS: 900_000,
            SOFT_DELAY_FREE_FAILURES: 3,
            SOFT_DELAY_BASE_MS: 250,
            SOFT_DELAY_MAX_MS: 3000,
            SOFT_DELAY_MAX_CEILING_MS: 5000,
            SPREAD_WINDOW_MS: 900_000,
            ALERT_DISTINCT_IPS: 5,
            IPS_PER_USER_MAX: 32,
            MAX_KEYS: 100_000,
        });
        expect(body.BODY_LIMITS.DEFAULT).toBe("100kb");
        expect(body.BODY_LIMITS.ROUTES.map((r) => [r.method, r.limit])).toEqual([["POST", "1mb"], ["PUT", "1mb"], ["POST", "256kb"]]);
    });

    it("applies env overrides", async () => {
        const { rate, lock } = await load({
            RATE_LIMIT_MAX_KEYS: "1234",
            PRE_PARSE_RATE_LIMIT_MAX: "7",
            PRE_PARSE_RATE_LIMIT_WINDOW_MS: "5000",
            PRE_PARSE_REFUSAL_LOG_GAP_MS: "0",
            LOGIN_SOFT_DELAY_BASE_MS: "10",
            LOGIN_SOFT_DELAY_MAX_MS: "40",
            LOGIN_FAILURE_ALERT_DISTINCT_IPS: "9",
            LOGIN_LOCKOUT_MAX_DURATION_MS: "60000",
        });
        expect(rate.RATE_LIMIT_DEFAULTS.MAX_KEYS).toBe(1234);
        expect(rate.RATE_LIMIT_DEFAULTS.PRE_PARSE).toMatchObject({ MAX: 7, WINDOW_MS: 5000, REFUSAL_LOG_GAP_MS: 0 });
        expect(lock.LOGIN_LOCKOUT_LIMITS).toMatchObject({ SOFT_DELAY_BASE_MS: 10, SOFT_DELAY_MAX_MS: 40, ALERT_DISTINCT_IPS: 9, MAX_LOCK_MS: 60_000 });
    });

    it("falls back to the default on invalid values", async () => {
        const { rate, lock } = await load({ RATE_LIMIT_MAX_KEYS: "abc", PRE_PARSE_RATE_LIMIT_MAX: "-4", PRE_PARSE_REFUSAL_LOG_GAP_MS: "-1", LOGIN_SOFT_DELAY_BASE_MS: "0", LOGIN_FAILURE_ALERT_DISTINCT_IPS: "" });
        expect(rate.RATE_LIMIT_DEFAULTS.MAX_KEYS).toBe(200_000);
        expect(rate.RATE_LIMIT_DEFAULTS.PRE_PARSE.MAX).toBe(600);
        expect(rate.RATE_LIMIT_DEFAULTS.PRE_PARSE.REFUSAL_LOG_GAP_MS).toBe(60_000);
        expect(lock.LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_BASE_MS).toBe(250);
        expect(lock.LOGIN_LOCKOUT_LIMITS.ALERT_DISTINCT_IPS).toBe(5);
    });

    it("clamps the lock ceiling to 15 minutes and the soft delay ceiling to 5 s", async () => {
        const { lock } = await load({ LOGIN_LOCKOUT_MAX_DURATION_MS: "99999999", LOGIN_SOFT_DELAY_MAX_MS: "999999" });
        expect(lock.LOGIN_LOCKOUT_LIMITS.MAX_LOCK_MS).toBe(900_000);
        expect(lock.LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS).toBe(5000);
    });

    it("freezes the tables", async () => {
        const { rate, lock, body } = await load({});
        expect(Object.isFrozen(rate.RATE_LIMIT_DEFAULTS)).toBe(true);
        expect(Object.isFrozen(rate.RATE_LIMIT_DEFAULTS.PRE_PARSE)).toBe(true);
        expect(Object.isFrozen(lock.LOGIN_LOCKOUT_LIMITS)).toBe(true);
        expect(Object.isFrozen(body.BODY_LIMITS.ROUTES)).toBe(true);
    });
});
