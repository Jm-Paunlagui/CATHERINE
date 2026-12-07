/**
 * @fileoverview Request body size limits. DEFAULT is the global JSON and
 * urlencoded limit (env `BODY_LIMIT` overrides it at BodyParserMiddleware
 * construction). ROUTES lists per-route exceptions; the effective limit for a
 * matching request is max(global, route). Multipart uploads use multer and are
 * not governed by these. Frozen. No imports.
 *
 * @author senior-nodejs-engineer
 */

/** One per-route body-limit exception. */
interface BodyLimitRoute {
    readonly method: string;
    readonly path: RegExp;
    readonly limit: string;
}

const BODY_LIMITS = Object.freeze({
    DEFAULT: "100kb",
    ROUTES: Object.freeze<BodyLimitRoute[]>([
        { method: "POST", path: /^\/api\/v1\/changelog\/?$/, limit: "1mb" },
        { method: "PUT", path: /^\/api\/v1\/changelog\/[^/]+\/?$/, limit: "1mb" },
        { method: "POST", path: /^\/api\/v1\/client\/errors\/?$/, limit: "256kb" },
    ]),
});

export { BODY_LIMITS };
export type { BodyLimitRoute };
