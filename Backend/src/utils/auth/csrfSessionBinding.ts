
/**
 * @fileoverview Session identifier for CSRF token binding (csrf-csrf
 * `getSessionIdentifier`). The token is bound to sha256(fid) of the verified
 * SIGNED access cookie, so it survives /auth/refresh rotation (the family id
 * is carried over) and IP changes, but not a different session (CWE-352).
 * Without a valid access cookie the binding falls back to the client IP
 * (pre-login tokens stay IP-bound).
 *
 * - Only `req.signedCookies[app.access-token]` is read: never the refresh
 *   cookie (path-scoped), the Authorization header, or unsigned cookies.
 * - The raw fid never leaves this module; only its sha256 is returned, and
 *   nothing is logged here (CWE-532).
 * - Pure functions: read `JWT_SECRET` per call, never throw. O(len) for the
 *   HMAC + hash.
 *
 * @author senior-nodejs-engineer
 */

import jwt from "jsonwebtoken";
import type { Request } from "express";
import { COOKIE_NAMES, TOKEN_ISSUER, TOKEN_AUDIENCES, FAMILY_ID_RE } from "../../constants/authTokens";
import { classifyAccessClaims, hashJti } from "./tokenClaims";

const MAX_TOKEN_LENGTH = 8192;

export const CSRF_BINDING_SOURCES = Object.freeze({ SESSION: "session", IP: "ip" } as const);

export type CsrfBindingSource = typeof CSRF_BINDING_SOURCES[keyof typeof CSRF_BINDING_SOURCES];

export interface CsrfBinding {
    source: CsrfBindingSource;
    identifier: string;
}

type BindingRequest = Pick<Request, "ip" | "socket"> & { signedCookies?: Record<string, unknown> | null };

/**
 * @param {unknown} token - raw access JWT (from the signed cookie)
 * @returns {string|null} the session family id, or null for anything unverifiable
 */
export function accessFamilyOf(token: unknown): string | null {
    if (typeof token !== "string" || token === "" || token.length > MAX_TOKEN_LENGTH) return null;
    const secret = process.env.JWT_SECRET;
    if (!secret) return null;
    try {
        const decoded = jwt.verify(token, secret, {
            algorithms: ["HS256"],
            audience: TOKEN_AUDIENCES.ACCESS,
            issuer: TOKEN_ISSUER,
        });
        if (typeof decoded !== "object" || decoded === null) return null;
        if (classifyAccessClaims(decoded as Record<string, unknown>) !== "access") return null;
        const { fid } = decoded as Record<string, unknown>;
        return typeof fid === "string" && FAMILY_ID_RE.test(fid) ? fid : null;
    } catch {
        return null;
    }
}

/**
 * @param {BindingRequest} req
 * @returns {CsrfBinding} `session:<sha256(fid)>` or `ip:<addr>`
 */
export function resolveCsrfBinding(req: BindingRequest): CsrfBinding {
    try {
        const fid = accessFamilyOf(req.signedCookies?.[COOKIE_NAMES.ACCESS]);
        if (fid) return { source: CSRF_BINDING_SOURCES.SESSION, identifier: `session:${hashJti(fid)}` };
    } catch {
        // fall through to the IP binding
    }
    const addr = req.ip ?? req.socket?.remoteAddress ?? "unknown";
    return { source: CSRF_BINDING_SOURCES.IP, identifier: `ip:${addr}` };
}

/**
 * @param {BindingRequest} req
 * @returns {string} the csrf-csrf session identifier
 */
export function csrfSessionIdentifier(req: BindingRequest): string {
    return resolveCsrfBinding(req).identifier;
}
