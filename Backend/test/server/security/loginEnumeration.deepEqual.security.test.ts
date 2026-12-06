/**
 * QA item 5 - CWE-204 (observable response discrepancy).
 *
 * loginEnumeration.security.test.ts compares only `message` and `error.type`.
 * Here the WHOLE 401 body (every key except the per-request `requestId`) and the
 * response headers that could leak state must be identical between:
 *   - an unknown username, and
 *   - a deactivated account given a wrong password,
 * on BOTH lookup paths: the user table (T_USERS_DEV) and the admin table
 * (T_ADMINS_DEV, which also verifies the row signature first).
 *
 * Real app, real AuthMiddleware/AuthService/ErrorHandler, real CryptoVault
 * hashing and row signing. Only the two model lookups (Oracle) are faked.
 * ("Remove the defence, watch it fail": reordering _assertUserActive above the
 * password compare turns the deactivated 401 into a 403 and breaks these.)
 */
import request from "supertest";
import app from "../../../src/app";
import AdminModel from "../../../src/models/admin.model";
import UserModel from "../../../src/models/user.model";
import type { AdminRow } from "../../../src/models/admin.model";
import type { UserRow } from "../../../src/models/user.model";
import { CryptoVault } from "../../../src/utils/encryption/CryptoVault";
import { authRateLimiters } from "../../../src/middleware/security/authRateLimiters";
import { loginLockout } from "../../../src/middleware/authentication/LoginLockoutMiddleware";

const GOOD = "Correct#Pass1";
const WRONG = "Wrong#Pass1";

type Body = Record<string, unknown>;

const userRow = (u: string, hash: string): UserRow => ({
    ID: 12, USERNAME: u, PASSWORD: hash, FIRST_NAME: null, LAST_NAME: null, EMAIL: null, IS_ACTIVE: "N",
    CREATED_AT: new Date("2026-01-01T00:00:00Z"), UPDATED_AT: new Date("2026-01-01T00:00:00Z"),
});

/** The body minus the per-request id. */
function stable(body: Body): Body {
    const { requestId, ...rest } = body;
    expect(typeof requestId).toBe("string");
    return rest;
}

/** Headers that must not differ (excludes per-request ids, timings, dates, cookies of the CSRF flow). */
function stableHeaders(h: Record<string, unknown>): Record<string, unknown> {
    const keep = ["content-type", "content-length", "cache-control", "retry-after", "www-authenticate", "set-cookie"];
    return Object.fromEntries(keep.map((k) => [k, h[k]]));
}

describe("login 401 is byte-identical for unknown vs deactivated+wrong-password", () => {
    let userHash = "";
    let adminRow: AdminRow;
    let agent: ReturnType<typeof request.agent>;
    let csrf = "";

    beforeAll(async () => {
        userHash = await CryptoVault.hashPassword(GOOD);
        const now = new Date("2026-01-01T00:00:00Z");
        const row: AdminRow = {
            ID: 77,
            USERNAME: "retired.admin",
            PASSWORD: await CryptoVault.hashAdminPassword(GOOD),
            EMAIL: null,
            ROLE: "ADMIN",
            IS_ACTIVE: "N",
            CREATED_AT: now,
            UPDATED_AT: now,
        };
        row.SYSSIGNATURE = await CryptoVault.signRecord(AdminModel.SIGN_CONTEXT, AdminModel.buildSignedFields(row));
        adminRow = row;
    });

    beforeEach(async () => {
        authRateLimiters.flushAll();
        loginLockout._store.flush();
        loginLockout._spread._entries.clear();
        vi.spyOn(AdminModel, "findByUsername").mockImplementation(async (u: string) => (u === "retired.admin" ? adminRow : null));
        vi.spyOn(UserModel, "findByUsername").mockImplementation(async (u: string) =>
            u === "former.staff" ? userRow(u, userHash) : null);
        agent = request.agent(app);
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
    });
    afterEach(() => vi.restoreAllMocks());

    const login = (userId: string, password: string) =>
        agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId, password });

    it("precondition: the admin row signature verifies, so the admin path reaches the password compare", async () => {
        await expect(
            CryptoVault.verifyRecord(AdminModel.SIGN_CONTEXT, AdminModel.buildSignedFields(adminRow), adminRow.SYSSIGNATURE),
        ).resolves.toBe(true);
        // and the correct password proves the account is deactivated (403), so the 401s below are not an artefact
        expect((await login("retired.admin", GOOD)).status).toBe(403);
        expect((await login("former.staff", GOOD)).status).toBe(403);
    });

    it("user path: deep-equal body and identical headers", async () => {
        const unknown = await login("nobody.here", WRONG);
        const inactive = await login("former.staff", WRONG);
        expect(unknown.status).toBe(401);
        expect(inactive.status).toBe(401);
        expect(stable(inactive.body)).toEqual(stable(unknown.body));
        expect(stableHeaders(inactive.headers)).toEqual(stableHeaders(unknown.headers));
    });

    it("admin path: deep-equal body and identical headers", async () => {
        const unknown = await login("nobody.here", WRONG);
        const inactive = await login("retired.admin", WRONG);
        expect(unknown.status).toBe(401);
        expect(inactive.status).toBe(401);
        expect(stable(inactive.body)).toEqual(stable(unknown.body));
        expect(stableHeaders(inactive.headers)).toEqual(stableHeaders(unknown.headers));
    });

    it("the 401 body has the 6-key error envelope and nothing that names the account state", async () => {
        const r = await login("retired.admin", WRONG);
        expect(Object.keys(r.body).sort()).toEqual(["code", "error", "message", "requestId", "status", "title"]);
        expect(JSON.stringify(r.body)).not.toMatch(/inactive|deactivat|disabled|admin/i);
    });
});
