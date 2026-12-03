"use strict";

/**
 * @fileoverview csrfSessionBinding: CSRF session identifier derived from the
 * verified signed access cookie, with IP fallback.
 */

import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import type { Request } from "express";
import {
    accessFamilyOf,
    resolveCsrfBinding,
    csrfSessionIdentifier,
    CSRF_BINDING_SOURCES,
} from "../../../../src/utils/auth/csrfSessionBinding";
import { COOKIE_NAMES, TOKEN_TYPES, TOKEN_ISSUER, TOKEN_AUDIENCES } from "../../../../src/constants/authTokens";

const ACCESS = { type: TOKEN_TYPES.ACCESS, aud: TOKEN_AUDIENCES.ACCESS, iss: TOKEN_ISSUER };
const secret = () => process.env.JWT_SECRET as string;

function accessJwt(claims: Record<string, unknown> = {}, opts: jwt.SignOptions = { expiresIn: "1h" }, key = secret()) {
    return jwt.sign({ sub: "u1", ...ACCESS, jti: randomUUID(), ...claims }, key, { algorithm: "HS256", ...opts });
}
function mkReq(over: Record<string, unknown> = {}) {
    return { ip: "9.9.9.9", socket: { remoteAddress: "8.8.8.8" }, ...over } as unknown as Request;
}
const withCookie = (value: unknown, over: Record<string, unknown> = {}) =>
    mkReq({ signedCookies: { [COOKIE_NAMES.ACCESS]: value }, ...over });

describe("csrfSessionBinding: session binding", () => {
    beforeAll(() => {
        expect(secret()).toBeTruthy();
    });

    it("binds to sha256(fid) of a valid access cookie, deterministically, without exposing the fid", () => {
        const fid = randomUUID();
        const b = resolveCsrfBinding(withCookie(accessJwt({ fid })));
        expect(b.source).toBe(CSRF_BINDING_SOURCES.SESSION);
        expect(b.identifier).toMatch(/^session:[0-9a-f]{64}$/);
        expect(b.identifier).not.toContain(fid);
        expect(csrfSessionIdentifier(withCookie(accessJwt({ fid })))).toBe(b.identifier);
        expect(accessFamilyOf(accessJwt({ fid }))).toBe(fid);
    });

    it("same fid with a different jti/iat yields the same identifier; a different fid does not", () => {
        const fid = randomUUID();
        const a = csrfSessionIdentifier(withCookie(accessJwt({ fid, jti: randomUUID(), iat: 1_900_000_000 }, { expiresIn: "1h" })));
        const b = csrfSessionIdentifier(withCookie(accessJwt({ fid, jti: randomUUID() })));
        const c = csrfSessionIdentifier(withCookie(accessJwt({ fid: randomUUID() })));
        expect(a).toBe(b);
        expect(c).not.toBe(a);
        expect(c).toMatch(/^session:/);
    });
});

describe("csrfSessionBinding: falls back to the IP binding", () => {
    const fid = randomUUID();
    const ipFallback = (req: Request) => {
        const b = resolveCsrfBinding(req);
        expect(b).toEqual({ source: CSRF_BINDING_SOURCES.IP, identifier: "ip:9.9.9.9" });
    };

    it("when signedCookies is missing or null", () => {
        ipFallback(mkReq());
        ipFallback(mkReq({ signedCookies: null }));
        ipFallback(mkReq({ signedCookies: {} }));
    });

    it("when the cookie is tampered (false), non-string, empty or oversized", () => {
        ipFallback(withCookie(false));
        ipFallback(withCookie(12345));
        ipFallback(withCookie({ fid }));
        ipFallback(withCookie(""));
        ipFallback(withCookie("a".repeat(8193)));
        expect(accessFamilyOf("a".repeat(8193))).toBeNull();
    });

    it("when a refresh token sits in the access slot", () => {
        const refresh = jwt.sign(
            { sub: "u1", type: TOKEN_TYPES.REFRESH, aud: TOKEN_AUDIENCES.REFRESH, iss: TOKEN_ISSUER, fid, jti: randomUUID() },
            secret(),
            { algorithm: "HS256", expiresIn: "1h" },
        );
        ipFallback(withCookie(refresh));
        // refresh type with the access audience still fails classification
        ipFallback(withCookie(accessJwt({ fid, type: TOKEN_TYPES.REFRESH })));
    });

    it("for a legacy token without type/aud/iss", () => {
        ipFallback(withCookie(jwt.sign({ sub: "u1", fid }, secret(), { algorithm: "HS256", expiresIn: "1h" })));
    });

    it("for a wrong secret, alg none and an expired token", () => {
        ipFallback(withCookie(accessJwt({ fid }, { expiresIn: "1h" }, "another-secret-another-secret-0123456789")));
        ipFallback(withCookie(jwt.sign({ sub: "u1", ...ACCESS, fid }, "", { algorithm: "none" } as jwt.SignOptions)));
        ipFallback(withCookie(accessJwt({ fid, exp: Math.floor(Date.now() / 1000) - 60 }, {})));
    });

    it("for a non-UUID or missing fid", () => {
        ipFallback(withCookie(accessJwt({ fid: "not-a-uuid" })));
        ipFallback(withCookie(accessJwt({ fid: 42 })));
        ipFallback(withCookie(accessJwt()));
    });

    it("when JWT_SECRET is unset", () => {
        const token = accessJwt({ fid });
        const prev = process.env.JWT_SECRET;
        delete process.env.JWT_SECRET;
        try {
            ipFallback(withCookie(token));
        } finally {
            process.env.JWT_SECRET = prev;
        }
        expect(resolveCsrfBinding(withCookie(token)).source).toBe(CSRF_BINDING_SOURCES.SESSION);
    });

    it("when the access JWT is only in unsigned cookies or the Authorization header", () => {
        const token = accessJwt({ fid });
        ipFallback(mkReq({ cookies: { [COOKIE_NAMES.ACCESS]: token } }));
        ipFallback(mkReq({ headers: { authorization: `Bearer ${token}` } }));
    });

    it("uses req.ip, then the socket address, then 'unknown'", () => {
        expect(csrfSessionIdentifier(mkReq())).toBe("ip:9.9.9.9");
        expect(csrfSessionIdentifier(mkReq({ ip: undefined }))).toBe("ip:8.8.8.8");
        expect(csrfSessionIdentifier(mkReq({ ip: undefined, socket: undefined }))).toBe("ip:unknown");
        expect(csrfSessionIdentifier(mkReq({ ip: undefined, socket: {} }))).toBe("ip:unknown");
    });

    it("never throws on garbage input", () => {
        const throwing = mkReq();
        Object.defineProperty(throwing, "signedCookies", { get() { throw new Error("boom"); } });
        expect(csrfSessionIdentifier(throwing)).toBe("ip:9.9.9.9");
        for (const v of [null, undefined, "x.y.z", "....", "\u0000", Symbol("s"), [], () => 1]) {
            expect(() => accessFamilyOf(v)).not.toThrow();
            expect(accessFamilyOf(v)).toBeNull();
            expect(() => resolveCsrfBinding(withCookie(v))).not.toThrow();
        }
    });
});
