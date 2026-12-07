/**
 * B2 - CWE-645 (overly restrictive account lockout) / CWE-307.
 *
 * An UNAUTHENTICATED attacker who only knows a username used to be able to push
 * that account into a permanent "HR reset" state (423) with 6 wrong passwords,
 * locking the real owner out for the 24 h store TTL. Now:
 *   - the hard lock is keyed on (user, client network),
 *   - no lock exceeds 15 minutes and none is permanent (no 423 exists),
 *   - a soft per-username delay slows, but never refuses, the owner.
 *
 * Real code under test: app chain, login limiters, AuthController.login,
 * AuthService.login, LoginLockoutMiddleware + Policy + FailureSpread. Stubbed:
 * the two Oracle model lookups and the hash compare (no DB in tests).
 */
import request from "supertest";
import app from "../../../src/app";
import AdminModel from "../../../src/models/admin.model";
import UserModel from "../../../src/models/user.model";
import AuthService from "../../../src/services/AuthService";
import { CryptoVault } from "../../../src/utils/encryption/CryptoVault";
import { authRateLimiters } from "../../../src/middleware/security/authRateLimiters";
import { loginLockout } from "../../../src/middleware/authentication/LoginLockoutMiddleware";

const VICTIM = "victim.user";
const GOOD = "Correct#Pass1";
const BAD = "Wrong#Pass1";

function stubAccounts() {
    vi.spyOn(AdminModel, "findByUsername").mockResolvedValue(null);
    vi.spyOn(UserModel, "findByUsername").mockImplementation((async (u: string) =>
        u === VICTIM ? { USERNAME: VICTIM, PASSWORD: "$argon2id$stub", IS_ACTIVE: "Y", ID: 1, FIRST_NAME: "V", LAST_NAME: "U" } : null) as never);
    vi.spyOn(CryptoVault, "verifyPassword").mockImplementation((async (p: string) => p === GOOD) as never);
    vi.spyOn(AuthService, "_persistSession").mockResolvedValue(undefined as never);
}

describe("lockout DoS: an anonymous attacker cannot lock out the owner", () => {
    let agent: ReturnType<typeof request.agent>;
    let csrf = "";
    const t0 = Date.now();

    beforeEach(async () => {
        authRateLimiters.flushAll();
        loginLockout._store.flush(); // the singleton keeps state across tests
        loginLockout._spread._entries.clear();
        stubAccounts();
        agent = request.agent(app);
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    const login = (pw: string, userId = VICTIM) =>
        agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId, password: pw });

    it("6 anonymous failures leave the owner able to sign in once the (15 min max) lock ends; no 423 ever appears", async () => {
        vi.useFakeTimers({ toFake: ["Date"], now: t0 });
        const statuses: number[] = [];
        for (let i = 0; i < 3; i++) statuses.push((await login(BAD)).status); // cycle 1: 3 failures -> 30 s lock
        vi.setSystemTime(t0 + 31_000);
        for (let i = 0; i < 2; i++) statuses.push((await login(BAD)).status); // cycle 2: 2 failures -> 60 s lock
        vi.setSystemTime(t0 + 16 * 60_000); // past the 15-min (ip,user) limiter window so ONE IP suffices
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
        statuses.push((await login(BAD)).status); // cycle 3: 1 failure -> 120 s lock
        vi.setSystemTime(t0 + 16 * 60_000 + 130_000); // after the 120 s lock
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
        const owner = await login(GOOD);

        expect(statuses).toEqual([401, 401, 401, 401, 401, 401]);
        expect(owner.status).toBe(200);
        expect([...statuses, owner.status]).not.toContain(423);
    });

    it("while the attacker's lock holds, the same address is refused 429 but never 423", async () => {
        vi.useFakeTimers({ toFake: ["Date"], now: t0 });
        const seen: number[] = [];
        for (let i = 0; i < 4; i++) seen.push((await login(BAD)).status);
        expect(seen.slice(0, 3)).toEqual([401, 401, 401]);
        expect(seen[3]).toBe(429);
        expect(seen).not.toContain(423);
    });

    it("an unknown username is locked exactly like a real one (no enumeration)", async () => {
        const known: number[] = [];
        const ghost: number[] = [];
        for (let i = 0; i < 4; i++) known.push((await login(BAD, VICTIM)).status);
        authRateLimiters.flushAll();
        loginLockout._store.flush();
        loginLockout._spread._entries.clear();
        for (let i = 0; i < 4; i++) ghost.push((await login(BAD, "nobody.such")).status);
        expect(ghost).toEqual(known);
    });
});

describe("lockout DoS at the service: the owner from ANOTHER address", () => {
    beforeEach(() => {
        loginLockout._store.flush();
        loginLockout._spread._entries.clear();
        stubAccounts();
        vi.spyOn(loginLockout, "softDelayAsync").mockResolvedValue(0);
    });
    afterEach(() => vi.restoreAllMocks());

    it("is not blocked while the attacker's (user, IP) lock holds", async () => {
        const ATTACKER = "203.0.113.66";
        const OWNER = "198.51.100.10";
        for (let i = 0; i < 3; i++) await AuthService.login(VICTIM, BAD, ATTACKER).catch(() => undefined);
        const blocked = await AuthService.login(VICTIM, GOOD, ATTACKER).catch((e) => e);
        expect(blocked.statusCode).toBe(429); // the attacker's own address is locked
        const owner = await AuthService.login(VICTIM, GOOD, OWNER).catch((e) => e);
        expect(owner.statusCode).toBeUndefined();
        expect(typeof owner.accessToken).toBe("string");
    });
});

describe("the soft delay slows a spraying attack but never refuses the owner", () => {
    afterEach(() => vi.restoreAllMocks());

    it("every attempt on the username waits the same delay, whatever the password", async () => {
        const sleep = vi.fn().mockResolvedValue(undefined);
        const { LoginLockoutMiddleware } = await import("../../../src/middleware/authentication/LoginLockoutMiddleware");
        const { LoginFailureSpread } = await import("../../../src/middleware/authentication/LoginFailureSpread");
        const l = new LoginLockoutMiddleware({ sleep, spread: new LoginFailureSpread({ freeFailures: 2, baseMs: 100, maxMs: 300, alertDistinctIps: 99 }) });
        for (let i = 0; i < 8; i++) l.recordFailure("sprayed", `10.0.${i}.1`); // 8 networks, one failure each: no hard lock anywhere
        for (let i = 0; i < 8; i++) expect(l.check("sprayed", `10.0.${i}.1`).locked).toBe(false);
        const right = await l.softDelayAsync("sprayed");
        const wrong = await l.softDelayAsync("sprayed");
        expect(right).toBe(300);
        expect(wrong).toBe(right);
    });
});
