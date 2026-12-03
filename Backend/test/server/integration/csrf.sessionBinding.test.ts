"use strict";

/**
 * CSRF token bound to the session family (sha256 of the access cookie's `fid`),
 * with an IP fallback when no valid access cookie is present.
 *
 * Contract (utils/auth/csrfSessionBinding + CsrfMiddleware):
 *   - A token minted under session A is refused for session B, even from the same IP.
 *   - A session token survives an IP change and an access-token rotation (same fid).
 *   - An anonymous (pre-login) token stays IP-bound.
 *   - Login (anonymous -> session) and logout (session -> none) invalidate the token;
 *     the client refetches GET /csrf/token.
 */

const { randomUUID } = require("crypto");
const request = require("supertest");
const cookieSignature = require("cookie-signature");
const app = require("../../../src/app").default;
const { signToken } = require("../helpers/auth");

// A CSRF-protected POST that never touches the database, so the outcome depends on CSRF alone.
const PROTECTED = "/api/v1/client/errors";
const BODY = { message: "csrf session-binding test", source: "test" };
const isCsrfRefusal = (res) => res.status === 403 && res.body?.code === "CSRF_TOKEN_INVALID";

/** Signed access-cookie pair, as the browser would send it back. */
function accessCookie(fid: string, secret = process.env.COOKIE_SECRET, claims: Record<string, unknown> = {}) {
    const jwtValue = signToken({ fid, jti: randomUUID(), ...claims });
    return `app.access-token=${encodeURIComponent("s:" + cookieSignature.sign(jwtValue, secret))}`;
}

/** GET /csrf/token with the given cookies/headers; returns the token and the csrf cookie pair. */
async function mint(cookies: (string | undefined)[] = [], headers: Record<string, string> = {}) {
    let req = request(app).get("/api/v1/csrf/token");
    if (cookies.length) req = req.set("Cookie", cookies.filter(Boolean).join("; "));
    for (const [k, v] of Object.entries(headers)) req = req.set(k, v);
    const res = await req;
    expect(res.status).toBe(200);
    const pair = (res.headers["set-cookie"] || []).map((c) => c.split(";")[0]).find((c) => c.includes("x-csrf-token"));
    return { token: res.body.token as string, csrfCookie: pair as string | undefined };
}

/** POST the protected route with a token header and cookies. */
function send(token: string | null, cookies: (string | undefined)[], headers: Record<string, string> = {}) {
    let req = request(app).post(PROTECTED).set("Cookie", cookies.filter(Boolean).join("; "));
    if (token !== null) req = req.set("x-csrf-token", token);
    for (const [k, v] of Object.entries(headers)) req = req.set(k, v);
    return req.send(BODY);
}

describe("CSRF session binding (integration)", function () {
    const originalTrustProxy = app.get("trust proxy");
    const FID_A = randomUUID();
    const FID_B = randomUUID();

    afterEach(function () {
        app.set("trust proxy", originalTrustProxy);
    });

    afterAll(function () {
        app.set("trust proxy", originalTrustProxy);
    });

    it("refuses session A's token with session B's access cookie on the same IP; accepts it with A", async function () {
        const accessA = accessCookie(FID_A);
        const a = await mint([accessA]);
        const crossed = await send(a.token, [a.csrfCookie, accessCookie(FID_B)]);
        expect(isCsrfRefusal(crossed)).toBe(true);
        const own = await send(a.token, [a.csrfCookie, accessA]);
        expect(isCsrfRefusal(own)).toBe(false);
    });

    it("a session token survives a client IP change", async function () {
        app.set("trust proxy", true);
        const accessA = accessCookie(FID_A);
        const a = await mint([accessA], { "X-Forwarded-For": "203.0.113.10" });
        const res = await send(a.token, [a.csrfCookie, accessA], { "X-Forwarded-For": "198.51.100.20" });
        expect(isCsrfRefusal(res)).toBe(false);
    });

    it("an anonymous token stays IP-bound", async function () {
        app.set("trust proxy", true);
        const anon = await mint([], { "X-Forwarded-For": "203.0.113.10" });
        const moved = await send(anon.token, [anon.csrfCookie], { "X-Forwarded-For": "198.51.100.20" });
        expect(isCsrfRefusal(moved)).toBe(true);
        const same = await send(anon.token, [anon.csrfCookie], { "X-Forwarded-For": "203.0.113.10" });
        expect(isCsrfRefusal(same)).toBe(false);
    });

    it("login invalidates the anonymous token; refetching with the access cookie heals", async function () {
        const anon = await mint();
        const accessA = accessCookie(FID_A);
        const stale = await send(anon.token, [anon.csrfCookie, accessA]);
        expect(isCsrfRefusal(stale)).toBe(true);

        const fresh = await mint([anon.csrfCookie, accessA]);
        expect(fresh.token).not.toBe(anon.token);
        const res = await send(fresh.token, [fresh.csrfCookie ?? anon.csrfCookie, accessA]);
        expect(isCsrfRefusal(res)).toBe(false);
    });

    it("accepts a rotated access JWT of the same family; refuses a different family", async function () {
        const a = await mint([accessCookie(FID_A)]);
        const rotated = await send(a.token, [a.csrfCookie, accessCookie(FID_A, undefined, { iat: Math.floor(Date.now() / 1000) - 60 })]);
        expect(isCsrfRefusal(rotated)).toBe(false);
        const other = await send(a.token, [a.csrfCookie, accessCookie(FID_B)]);
        expect(isCsrfRefusal(other)).toBe(true);
    });

    it("logout (access cookie dropped) invalidates the session token", async function () {
        const a = await mint([accessCookie(FID_A)]);
        const res = await send(a.token, [a.csrfCookie]);
        expect(isCsrfRefusal(res)).toBe(true);
    });

    it("attack scenarios stay refused", async function () {
        const accessA = accessCookie(FID_A);
        const a = await mint([accessA]);

        expect(isCsrfRefusal(await send("forged-token-abc123", [a.csrfCookie, accessA]))).toBe(true);
        expect(isCsrfRefusal(await send(null, [a.csrfCookie, accessA]))).toBe(true);
        // victim's token + csrf cookie replayed under the attacker's own session
        expect(isCsrfRefusal(await send(a.token, [a.csrfCookie, accessCookie(FID_B)]))).toBe(true);

        // a bad-signature access cookie is ignored at mint time (IP binding), so the token
        // does not carry over to a valid session
        const forged = await mint([accessCookie(FID_A, "not-the-cookie-secret")]);
        expect(isCsrfRefusal(await send(forged.token, [forged.csrfCookie, accessA]))).toBe(true);
    });
});
