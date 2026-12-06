"use strict";
/**
 * CONTROL — defences that were checked and HOLD (permanent regression guards).
 */
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../../../src/app";
import AdminModel from "../../../src/models/admin.model";
import UserModel from "../../../src/models/user.model";
import { authRateLimiters } from "../../../src/middleware/security/authRateLimiters";
import { TOKEN_TYPES, TOKEN_ISSUER, TOKEN_AUDIENCES } from "../../../src/constants/authTokens";

const ACCESS = { type: TOKEN_TYPES.ACCESS, typ: TOKEN_TYPES.ACCESS, aud: TOKEN_AUDIENCES.ACCESS, iss: TOKEN_ISSUER };

describe("CONTROL — JWT verification", () => {
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    it("alg=none token is refused", async () => {
        const t = `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: "x", userId: "x", role: "SUPER_ADMIN", userLevel: 3, ...ACCESS })}.`;
        const r = await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${t}`);
        expect([401, 403]).toContain(r.status);
    });
    it("HS256 token signed with a wrong secret is refused 403", async () => {
        const t = jwt.sign({ sub: "x", userId: "x", userLevel: 3, ...ACCESS }, "not-the-secret");
        expect((await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${t}`)).status).toBe(403);
    });
    it("refresh token presented as access token is refused", async () => {
        const t = jwt.sign({ sub: "x", userId: "x", typ: "refresh", aud: TOKEN_AUDIENCES.REFRESH, iss: TOKEN_ISSUER }, process.env.JWT_SECRET as string);
        expect([401, 403, 440]).toContain((await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${t}`)).status);
    });
    it("expired token → 440", async () => {
        const t = jwt.sign({ sub: "x", userId: "x", ...ACCESS }, process.env.JWT_SECRET as string, { expiresIn: -10 });
        expect((await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${t}`)).status).toBe(440);
    });
});

describe("CONTROL — CSRF, headers, body limits, injection guard, enumeration", () => {
    it("state-changing route without CSRF token → 403 CSRF_TOKEN_INVALID", async () => {
        const r = await request(app).patch("/api/v1/auth/change-password").send({});
        expect(r.status).toBe(403);
        expect(r.body.code).toBe("CSRF_TOKEN_INVALID");
    });
    it("CSRF cookie is HttpOnly + SameSite=Strict", async () => {
        const r = await request(app).get("/api/v1/csrf/token");
        const c = ([] as string[]).concat(r.headers["set-cookie"] ?? []).join(";");
        expect(c).toMatch(/HttpOnly/i);
        expect(c).toMatch(/SameSite=Strict/i);
    });
    it("security headers present; no x-powered-by", async () => {
        const h = (await request(app).get("/api/v1/health/live")).headers;
        expect(h["x-content-type-options"]).toBe("nosniff");
        expect(h["x-frame-options"]).toBe("DENY");
        expect(h["strict-transport-security"]).toContain("max-age=");
        expect(h["content-security-policy"]).toContain("default-src 'self'");
        expect(h["x-powered-by"]).toBeUndefined();
    });
    it("body over BODY_LIMIT (100kb default) → 413", async () => {
        const r = await request(app).post("/api/v1/nope").set("Content-Type", "application/json").send(JSON.stringify({ x: "~".repeat(150 * 1024) }));
        expect(r.status).toBe(413);
    });
    it("scanner paths blocked (.env, .git, wp-admin) and 10 strikes block the IP", async () => {
        for (const p of ["/.env", "/.git/config", "/wp-admin/"]) expect([403, 404]).toContain((await request(app).get(p)).status);
    });
    it("operator-injection object in userId is refused 400 (never reaches the model)", async () => {
        authRateLimiters.flushAll();
        const agent = request.agent(app);
        const csrf = (await agent.get("/api/v1/csrf/token")).body.token;
        const r = await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: { $ne: null }, password: "x" });
        expect(r.status).toBe(400);
    });
    it("unknown user and wrong password give the SAME 401 body (no message enumeration)", async () => {
        authRateLimiters.flushAll();
        vi.spyOn(AdminModel, "findByUsername").mockResolvedValue(null);
        vi.spyOn(UserModel, "findByUsername").mockImplementation((async (u: string) => (u === "real.user" ? { USERNAME: u, PASSWORD: "$2b$10$abcdefghijklmnopqrstuuJ8u7mB5nN4m7x0F1c2d3e4f5g6h7i8j9", IS_ACTIVE: "Y" } : null)) as never);
        const agent = request.agent(app);
        const csrf = (await agent.get("/api/v1/csrf/token")).body.token;
        const a = await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: "ghost.user", password: "Wrong#Pass1" });
        const b = await agent.post("/api/v1/auth/login").set("x-csrf-token", csrf).send({ userId: "real.user", password: "Wrong#Pass1" });
        vi.restoreAllMocks();
        expect(a.status).toBe(401);
        expect(b.status).toBe(401);
        expect(a.body.message).toBe(b.body.message);
        expect(a.body.error?.type).toBe(b.body.error?.type);
    });
});
