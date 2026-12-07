/**
 * QA item 10 - the per-username soft delay slows the owner but never refuses:
 * a CORRECT-password login while the delay is active succeeds within
 * LOGIN_SOFT_DELAY_MAX_MS + 500 ms, and the success does NOT reset the failure
 * spread (an attacker cannot launder the delay by logging in once).
 *
 * Budget: setupEnv sets LOGIN_SOFT_DELAY_MAX_MS=20, so the bound is 520 ms for
 * a request that sleeps 20 ms; the 500 ms margin absorbs CI scheduling noise and
 * the in-process request, it is not a latency claim.
 *
 * Real app; the failures are seeded from four OTHER networks (distinct buckets,
 * below the distributed-alert threshold of 5) so the hard lock of the caller's
 * own (user, address) pair stays clear. Only Oracle reads/writes and the
 * password compare are faked.
 */
import request from "supertest";
import app from "../../../src/app";
import AdminModel from "../../../src/models/admin.model";
import UserModel from "../../../src/models/user.model";
import type { UserRow } from "../../../src/models/user.model";
import AuthRefreshTokenModel from "../../../src/models/auth.refresh.token.model";
import { CryptoVault } from "../../../src/utils/encryption/CryptoVault";
import { authRateLimiters } from "../../../src/middleware/security/authRateLimiters";
import { loginLockout, lockoutKey } from "../../../src/middleware/authentication/LoginLockoutMiddleware";
import { LOGIN_LOCKOUT_LIMITS } from "../../../src/constants/loginLockout";
import { refreshTokenRegistry } from "../../../src/utils/auth/RefreshTokenRegistry";

const USER = "owner.user";
const GOOD = "Correct#Pass1";

const userRow = (): UserRow => ({
    ID: 9, USERNAME: USER, PASSWORD: "$argon2id$stub", FIRST_NAME: null, LAST_NAME: null, EMAIL: null, IS_ACTIVE: "Y",
    CREATED_AT: new Date("2026-01-01T00:00:00Z"), UPDATED_AT: new Date("2026-01-01T00:00:00Z"),
});

describe("correct password during an active soft delay", () => {
    let agent: ReturnType<typeof request.agent>;
    let csrf = "";

    beforeEach(async () => {
        // a successful login invalidates the CSRF token: a fresh agent + token per test
        agent = request.agent(app);
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
        authRateLimiters.flushAll();
        loginLockout._store.flush();
        loginLockout._spread._entries.clear();
        refreshTokenRegistry.clear();
        vi.spyOn(AdminModel, "findByUsername").mockResolvedValue(null);
        vi.spyOn(UserModel, "findByUsername").mockImplementation(async (u: string) => (u === USER ? userRow() : null));
        vi.spyOn(CryptoVault, "verifyPassword").mockImplementation(async (p: string) => p === GOOD);
        vi.spyOn(CryptoVault, "needsRehash").mockReturnValue(false);
        vi.spyOn(AuthRefreshTokenModel, "insert").mockResolvedValue();
        vi.spyOn(AuthRefreshTokenModel, "purgeExpired").mockResolvedValue(0);
    });
    afterEach(() => vi.restoreAllMocks());

    /** Fails `n` times from `n` distinct other networks (one failure each: no hard lock anywhere). */
    const seedSpread = (n: number) => {
        for (let i = 0; i < n; i++) loginLockout.recordFailure(USER, `10.77.${i}.1`);
    };

    it("precondition: the suite runs with a small, bounded delay cap", () => {
        expect(LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS).toBe(20);
        expect(LOGIN_LOCKOUT_LIMITS.ALERT_DISTINCT_IPS).toBeGreaterThan(4);
    });

    it("succeeds (200) within SOFT_DELAY_MAX_MS + 500 ms while the delay is active", async () => {
        seedSpread(4);
        const now = Date.now();
        const expected = loginLockout._spread.delayMs(lockoutKey(USER), now);
        expect(expected).toBe(LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS); // the delay is ON

        const delay = vi.spyOn(loginLockout, "softDelayAsync");
        const t0 = performance.now();
        const r = await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: USER, password: GOOD });
        const elapsed = performance.now() - t0;

        expect(r.status).toBe(200);
        expect(r.body.data.user.userId).toBe(USER);
        expect(delay).toHaveBeenCalledTimes(1);
        await expect(delay.mock.results[0].value).resolves.toBe(expected); // the owner WAS slowed ...
        expect(elapsed).toBeLessThan(LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS + 500); // ... but only by the cap
    });

    it("the success does NOT reset the spread: the next attempt is delayed the same", async () => {
        seedSpread(4);
        const before = loginLockout._spread._entries.get(lockoutKey(USER));
        expect(before?.failures).toBe(4);

        const r = await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: USER, password: GOOD });
        expect(r.status).toBe(200);

        const after = loginLockout._spread._entries.get(lockoutKey(USER));
        expect(after?.failures).toBe(4);
        expect(after?.ips.size).toBe(4);
        expect(loginLockout._spread.delayMs(lockoutKey(USER), Date.now())).toBe(LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS);
    });

    it("right and wrong passwords pay the same delay (no timing oracle on the delay itself)", async () => {
        seedSpread(4);
        const delay = vi.spyOn(loginLockout, "softDelayAsync");
        const wrong = await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: USER, password: "Wrong#Pass1" });
        const right = await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: USER, password: GOOD });
        expect([wrong.status, right.status]).toEqual([401, 200]);
        const waited = await Promise.all(delay.mock.results.map((x) => x.value));
        expect(waited).toEqual([LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS, LOGIN_LOCKOUT_LIMITS.SOFT_DELAY_MAX_MS]);
    });
});
