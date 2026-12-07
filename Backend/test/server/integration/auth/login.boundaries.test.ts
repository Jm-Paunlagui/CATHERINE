/**
 * QA items 6, 7, 9 for POST /api/v1/auth/login, through the REAL app (real
 * BodyParser, CSRF, AuthMiddleware.validateRequiredFields, AuthService,
 * LoginLockoutMiddleware, ErrorHandler). Only the Oracle model lookups and the
 * password compare are faked.
 *
 *   6. invalid field types (number, array, object) never 500: arrays/objects ->
 *      400 ValidationError with a field-level issue; numbers are coerced to
 *      strings by design ("string or number") and reach the service as strings.
 *   7. the 100 KB global body limit: exactly at the limit is parsed, one byte over
 *      is 413 with the 6-key error envelope (login.test.ts keeps its 11 MB case).
 *   9. the lockout 429 envelope produced by the real lockout (not a stubbed
 *      AuthService).
 */
import request from "supertest";
import app from "../../../../src/app";
import AdminModel from "../../../../src/models/admin.model";
import UserModel from "../../../../src/models/user.model";
import type { UserRow } from "../../../../src/models/user.model";
import AuthService from "../../../../src/services/AuthService";
import { CryptoVault } from "../../../../src/utils/encryption/CryptoVault";
import { authRateLimiters } from "../../../../src/middleware/security/authRateLimiters";
import { loginLockout } from "../../../../src/middleware/authentication/LoginLockoutMiddleware";
import { parseByteLimit } from "../../../../src/middleware/parsing/BodyParserMiddleware";
import { BODY_LIMITS } from "../../../../src/constants/bodyLimits";

const ERROR_KEYS = ["code", "error", "message", "requestId", "status", "title"];
const LOGIN = "/api/v1/auth/login";

const userRow = (u: string): UserRow => ({
    ID: 5, USERNAME: u, PASSWORD: "$argon2id$stub", FIRST_NAME: null, LAST_NAME: null, EMAIL: null, IS_ACTIVE: "Y",
    CREATED_AT: new Date("2026-01-01T00:00:00Z"), UPDATED_AT: new Date("2026-01-01T00:00:00Z"),
});

describe("POST /api/v1/auth/login boundaries (real chain)", () => {
    let agent: ReturnType<typeof request.agent>;
    let csrf = "";

    beforeAll(async () => {
        agent = request.agent(app);
        csrf = (await agent.get("/api/v1/csrf/token")).body.token;
    });
    beforeEach(() => {
        authRateLimiters.flushAll();
        loginLockout._store.flush();
        loginLockout._spread._entries.clear();
        vi.spyOn(AdminModel, "findByUsername").mockResolvedValue(null);
        vi.spyOn(UserModel, "findByUsername").mockImplementation(async (u: string) => (u === "known.user" ? userRow(u) : null));
        vi.spyOn(CryptoVault, "verifyPassword").mockResolvedValue(false);
    });
    afterEach(() => vi.restoreAllMocks());

    const postRaw = (raw: string) =>
        agent.post(LOGIN).set("x-csrf-token", csrf).set("Content-Type", "application/json").send(raw);

    // ── 6. invalid field types ──────────────────────────────────────────────

    describe("invalid field types", () => {
        const NON_SCALARS: Array<[string, unknown]> = [
            ["array", ["a", "b"]],
            ["object", { $ne: null }],
            ["empty array", []],
            ["nested object", { a: { b: 1 } }],
        ];

        for (const field of ["userId", "password"] as const) {
            for (const [label, value] of NON_SCALARS) {
                it(`${field} as ${label} -> 400 ValidationError naming ${field}, service never called`, async () => {
                    const login = vi.spyOn(AuthService, "login");
                    const body = { userId: "known.user", password: "Pw#12345", [field]: value };
                    const r = await agent.post(LOGIN).set("x-csrf-token", csrf).send(body);
                    expect(r.status).toBe(400);
                    expect(Object.keys(r.body).sort()).toEqual(ERROR_KEYS);
                    expect(r.body.error.type).toBe("ValidationError");
                    const detail = r.body.error.details.find((d: { field: string }) => d.field === field);
                    expect(detail).toBeDefined();
                    expect(typeof detail.issue).toBe("string");
                    expect(detail.issue.length).toBeGreaterThan(0);
                    expect(login).not.toHaveBeenCalled();
                });
            }
        }

        it("both fields as objects -> one detail per field", async () => {
            const r = await agent.post(LOGIN).set("x-csrf-token", csrf).send({ userId: { a: 1 }, password: [1] });
            expect(r.status).toBe(400);
            const fields = r.body.error.details.map((d: { field: string }) => d.field).sort();
            expect(fields).toEqual(["password", "userId"]);
        });

        it("numbers are accepted by design and coerced: the service receives strings and answers 401, never 500", async () => {
            const login = vi.spyOn(AuthService, "login");
            const r = await agent.post(LOGIN).set("x-csrf-token", csrf).send({ userId: 12345, password: 67890123 });
            expect(r.status).toBe(401);
            expect(r.body.error.type).toBe("AuthenticationError");
            expect(login).toHaveBeenCalledWith("12345", "67890123", expect.any(String));
        });

        it("booleans are coerced the same way (never a 500)", async () => {
            const r = await agent.post(LOGIN).set("x-csrf-token", csrf).send({ userId: true, password: false });
            expect(r.status).toBe(401);
        });
    });

    // ── 7. 100 KB body boundary ─────────────────────────────────────────────

    describe("global body limit boundary", () => {
        const limit = parseByteLimit(BODY_LIMITS.DEFAULT); // 102400

        /** A JSON login body of exactly `size` bytes (ASCII), padded in an extra field (password is capped at 1024 bytes). */
        const bodyOfSize = (size: number) => {
            const head = '{"userId":"known.user","password":"Pw#12345","pad":"';
            const tail = '"}';
            return head + "p".repeat(size - head.length - tail.length) + tail;
        };

        it("precondition: setupEnv pins BODY_LIMIT to the 100 KB default", () => {
            expect(process.env.BODY_LIMIT).toBe("100kb");
            expect(limit).toBe(100 * 1024);
            expect(Buffer.byteLength(bodyOfSize(limit))).toBe(limit);
        });

        it("one byte over the limit -> 413 with the 6-key envelope and X-Request-ID", async () => {
            const login = vi.spyOn(AuthService, "login");
            const r = await postRaw(bodyOfSize(limit + 1));
            expect(r.status).toBe(413);
            expect(r.headers["content-type"]).toMatch(/application\/json/);
            expect(Object.keys(r.body).sort()).toEqual(ERROR_KEYS);
            expect(r.body.status).toBe("error");
            expect(r.body.code).toBe(413);
            expect(r.headers["x-request-id"]).toBe(r.body.requestId);
            expect(login).not.toHaveBeenCalled();
        });

        it("exactly at the limit -> parsed (not 413) and reaches the service", async () => {
            const login = vi.spyOn(AuthService, "login");
            const r = await postRaw(bodyOfSize(limit));
            expect(r.status).not.toBe(413);
            expect(r.status).toBe(401);
            expect(login).toHaveBeenCalledTimes(1);
        });
    });

    // ── 9. lockout 429 envelope (real lockout) ──────────────────────────────

    describe("lockout 429 envelope", () => {
        it("after the configured failures the real lockout answers 429 AccountLockedError with the full envelope", async () => {
            const maxAttempts = Number(loginLockout._maxAttempts);
            expect(maxAttempts).toBeGreaterThan(0);
            const send = () => agent.post(LOGIN).set("x-csrf-token", csrf).send({ userId: "known.user", password: "Wrong#Pw1" });
            for (let i = 0; i < maxAttempts; i++) expect((await send()).status).toBe(401);

            const r = await send();
            expect(r.status).toBe(429);
            expect(r.headers["content-type"]).toMatch(/application\/json/);
            expect(Object.keys(r.body).sort()).toEqual(ERROR_KEYS);
            expect(r.body).toMatchObject({ status: "error", code: 429, title: "Too Many Requests" });
            expect(typeof r.body.message).toBe("string");
            expect(r.body.message.length).toBeGreaterThan(0);
            expect(r.body.requestId).toBe(r.headers["x-request-id"]);
            expect(r.body.error.type).toBe("AccountLockedError");
            const retry = r.body.error.details.find((d: { field: string }) => d.field === "retryAfter");
            expect(Number(retry.issue)).toBeGreaterThan(0);
            expect(Number(retry.issue)).toBeLessThanOrEqual(900); // no lock exceeds 15 min
            // E2: the Retry-After header carries the same back-off as the body.
            expect(r.headers["retry-after"]).toBe(String(retry.issue));
        });

        it("a different username from the same address is still answered 401, not 429", async () => {
            const maxAttempts = Number(loginLockout._maxAttempts);
            for (let i = 0; i <= maxAttempts; i++) {
                await agent.post(LOGIN).set("x-csrf-token", csrf).send({ userId: "known.user", password: "Wrong#Pw1" });
            }
            const other = await agent.post(LOGIN).set("x-csrf-token", csrf).send({ userId: "someone.else", password: "Wrong#Pw1" });
            expect(other.status).toBe(401);
        });
    });
});
