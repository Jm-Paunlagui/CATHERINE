/**
 * A7 - CWE-204 (observable response discrepancy) / CWE-307.
 *
 * AuthService used to check "is the account deactivated" BEFORE the password
 * compare and never recorded a failure there, so any password revealed that an
 * account exists and is deactivated (403 vs 401) and those probes never fed the
 * lockout. Now: a deactivated account answers exactly like an unknown one until
 * the CORRECT password is given.
 */
import request from "supertest";
import app from "../../../src/app";
import AdminModel from "../../../src/models/admin.model";
import UserModel from "../../../src/models/user.model";
import { CryptoVault } from "../../../src/utils/encryption/CryptoVault";
import { authRateLimiters } from "../../../src/middleware/security/authRateLimiters";
import { loginLockout } from "../../../src/middleware/authentication/LoginLockoutMiddleware";

const GOOD = "Correct#Pass1";

describe("deactivated-account enumeration", () => {
    let agent: ReturnType<typeof request.agent>;
    let csrf = "";
    let verify: ReturnType<typeof vi.spyOn>;
    beforeEach(async () => {
        authRateLimiters.flushAll();
        loginLockout._store.flush(); // the singleton keeps state across tests
        loginLockout._spread._entries.clear();
        vi.spyOn(AdminModel, "findByUsername").mockResolvedValue(null);
        vi.spyOn(UserModel, "findByUsername").mockImplementation((async (u: string) =>
            u === "former.staff" ? { USERNAME: u, PASSWORD: "$argon2id$stub", IS_ACTIVE: "N" } : null) as never);
        verify = vi.spyOn(CryptoVault, "verifyPassword").mockImplementation((async (p: string) => p === GOOD) as never);
        agent = request.agent(app);
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
    });
    afterEach(() => vi.restoreAllMocks());

    const login = (userId: string, password: string) =>
        agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId, password });

    it("wrong password: a deactivated user is indistinguishable from an unknown one (same status, body and error type)", async () => {
        const unknown = await login("nobody.here", "Wrong#Pass1");
        const inactive = await login("former.staff", "Wrong#Pass1");
        expect(unknown.status).toBe(401);
        expect(inactive.status).toBe(unknown.status);
        expect(inactive.body.message).toBe(unknown.body.message);
        expect(inactive.body.error?.type).toBe(unknown.body.error?.type);
    });

    it("the password IS compared for the deactivated account and the failure feeds the lockout", async () => {
        const record = vi.spyOn(loginLockout, "recordFailureAsync");
        await login("former.staff", "Wrong#Pass1");
        expect(verify).toHaveBeenCalledWith("Wrong#Pass1", "$argon2id$stub");
        expect(record).toHaveBeenCalledWith("former.staff", expect.any(String));
    });

    it("the CORRECT password for a deactivated account -> 403 (state revealed only after proof)", async () => {
        const r = await login("former.staff", GOOD);
        expect(r.status).toBe(403);
        expect(r.body.error?.type).toBe("AuthorizationError");
    });

    it("repeated wrong-password probes of a deactivated account engage the same lock as any account", async () => {
        const statuses: number[] = [];
        for (let i = 0; i < 4; i++) statuses.push((await login("former.staff", "Wrong#Pass1")).status);
        expect(statuses.slice(0, 3)).toEqual([401, 401, 401]);
        expect([401, 429]).toContain(statuses[3]);
        expect(statuses.every((s) => s !== 403)).toBe(true);
    });
});
