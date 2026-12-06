

/**
 * @fileoverview Request traceability middleware.
 * Injects unique X-Request-ID per request, logs incoming and completed
 * requests with structured messages.
 */

import type { NextFunction, Request, Response } from "express";
import { logger } from "../../utils/logger";
import { snowflake } from "../../utils/snowflake";
import { requestContext } from "../../utils/requestContext";
import { RequestWatchdog } from "../../utils/progress/RequestWatchdog";

const SENSITIVE_PATTERNS = [
    "password",
    "passwd",
    "pwd",
    "token",
    "secret",
    "apikey",
    "auth",
    "otp",
    "pin",
    "cvv",
    "cvc",
    "ssn",
    "privatekey",
    "creditcard",
    "cardnumber",
    // L4: PII fields — redact to prevent personal data from appearing in logs
    "email",
    "firstname",
    "lastname",
    "fullname",
    "phonenumber",
    "phone",
    "address",
    "dateofbirth",
    "dob",
];

function isSensitiveKey(key: string) {
    const norm = key.toLowerCase().replace(/[-_\s]/g, "");
    return SENSITIVE_PATTERNS.some((p) => norm.includes(p));
}

function redactValue(key: string, value: unknown) {
    return isSensitiveKey(key) ? "[REDACTED]" : value;
}

/**
 * Deep-redact sensitive keys anywhere inside a request body value (F5).
 *
 * `isSensitiveKey` was applied to TOP-LEVEL `req.body` keys only, and any
 * object-valued key was then written out with a bare `JSON.stringify` — so
 * `{ credentials: { password } }` printed the password in full, untruncated,
 * because `credentials` is not itself a sensitive key name. No route in this
 * codebase currently posts a nested body object (verified by grep across
 * `src/controllers/` — the only `req.body.x.y` hits are `.slice()` on a
 * top-level string), so this is a guard against the NEXT such route rather
 * than a live leak. It is here precisely because the failure is silent: the
 * leak appears the moment someone adds a nested payload, with nothing to warn
 * them.
 *
 * Truncation is still deliberately NOT applied — cutting a body defeats
 * traceability, which is the whole point of this log line. Only sensitive
 * VALUES are replaced; structure and every other value stay intact.
 *
 * ⚠ CIRCULAR BODIES MUST KEEP DEGRADING TO THE `[Complex Object]`
 * PLACEHOLDER. Before this function existed, a cycle made `JSON.stringify`
 * throw and the caller's catch printed that placeholder. A depth cap alone
 * silently changes that: the walk terminates, `JSON.stringify` then SUCCEEDS,
 * and a self-referential body prints eight levels of duplicated structure
 * instead of one short marker. So a cycle is detected and rethrown as the same
 * TypeError `JSON.stringify` would have raised, which lands in the existing
 * catch and reproduces the old output exactly. Pinned by TRC-26.
 *
 * @param {*} value - Any body value.
 * @param {number} [depth=0] - Current recursion depth.
 * @param {WeakSet<object>} [seen] - Ancestors on the current path.
 * @returns {*} A redacted copy. Primitives are returned unchanged.
 * @throws {TypeError} On a circular reference.
 */
function deepRedact(value: unknown, depth: number = 0, seen: WeakSet<object> = new WeakSet()): unknown {
    // Depth cap: a malicious or accidental deeply-nested payload must not turn
    // a log line into a stack overflow. 8 is far past any real request shape.
    if (depth > 8) return "[MAX_DEPTH]";
    if (value === null || typeof value !== "object") return value;

    if (seen.has(value)) {
        throw new TypeError("Converting circular structure to JSON");
    }
    seen.add(value);

    try {
        if (Array.isArray(value)) {
            return value.map((v) => deepRedact(v, depth + 1, seen));
        }

        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(value)) {
            out[k] = isSensitiveKey(k)
                ? "[REDACTED]"
                : deepRedact(v, depth + 1, seen);
        }
        return out;
    } finally {
        // Drop on the way back up: `seen` tracks ANCESTORS, not every node
        // visited. The same object appearing twice as siblings is repetition,
        // not a cycle, and must not be rejected as one.
        seen.delete(value);
    }
}

class TraceabilityMiddleware {
    declare _excludedUrls: string[];
    constructor(options: { excludedUrls?: string[] } = {}) {
        this._excludedUrls = options.excludedUrls ?? [
            ...(process.env.LOG_EXCLUDE_HEALTH === "true" ? ["/health"] : []),
            ...(process.env.LOG_EXCLUDE_URLS
                ? process.env.LOG_EXCLUDE_URLS.split(",")
                : []),
        ];

        this.handle = this.handle.bind(this);
        this.logIncoming = this.logIncoming.bind(this);
    }

    /**
     * Whether this request should produce log lines at all.
     * @param {import('express').Request} req
     * @returns {boolean}
     */
    _shouldLog(req: import('express').Request): boolean {
        if (req.method === "OPTIONS") return false;
        const url = req.originalUrl || req.url;
        return !this._excludedUrls.some((u) => url.includes(u.trim()));
    }

    /**
     * Emit the "[Incoming Request]" line exactly once per request.
     *
     * @param {import('express').Request} req
     */
    _emitIncoming(req: import('express').Request) {
        if (req._incomingLogged) return;
        // The message costs O(body); skip building it when the level filter would drop it.
        if (!logger.isLevelEnabled("INFO")) return;
        req._incomingLogged = true;
        logger.logIncomingRequest(req, this._requestMessage(req));
    }

    /**
     * The request message, built once per request and reused by the Incoming and
     * Complete lines. The memo is valid only while `req.body` is the same object:
     * multer replaces `req.body` on multipart routes, which must rebuild.
     *
     * @param {import('express').Request} req
     * @returns {string}
     */
    _requestMessage(req: import('express').Request): string {
        const memo = req._traceMessage;
        if (memo && memo.body === req.body) return memo.text;
        const text = TraceabilityMiddleware.createRequestMessage(req);
        req._traceMessage = { body: req.body, text };
        return text;
    }

    /** Placeholder when no copy of the response body is available. */
    static BODY_NOT_CAPTURED = "[response body not captured]";

    /**
     * The response body text for the `[RESPONSE @ ...]` suffix of a >= 400
     * Complete line. Never truncated. Sources, in order:
     *   1. `res.locals.body` (captureResponseBody, step 10) - the full,
     *      uncapped error body;
     *   2. the chunk handed to `res.end` (a Buffer or string is the complete
     *      single-chunk body, e.g. `res.json`; also covers refusals raised before
     *      step 10, which have no `locals.body`);
     *   3. the JSON text stashed by this middleware's own `res.json` wrapper
     *      (compression, mounted between here and the socket, can swallow the end
     *      chunk of a large body);
     *   4. `[response body not captured]`.
     *
     * @param {import('express').Response} res
     * @param {unknown} endChunk - first argument `res.end` was called with
     * @returns {string}
     */
    static responseBodyText(res: import('express').Response, endChunk: unknown): string {
        const captured = res.locals?.body;
        if (typeof captured === "string") return captured;
        if (Buffer.isBuffer(endChunk)) return endChunk.toString("utf8");
        if (typeof endChunk === "string" && endChunk.length > 0) return endChunk;
        const json = res.locals?.__traceResponseJson;
        if (typeof json === "string") return json;
        return TraceabilityMiddleware.BODY_NOT_CAPTURED;
    }

    /**
     * Emits the "[Incoming Request]" trace line — MOUNT THIS IMMEDIATELY AFTER
     * THE BODY PARSERS, never with `handle`.
     *
     * WHY IT IS A SEPARATE MIDDLEWARE
     * `handle` must run near the top of the stack: it mints `req.id`, sets the
     * X-Request-ID header, and opens the AsyncLocalStorage context every
     * downstream `logger.*` call reads its `[Request ID]` from. But the body
     * parsers necessarily run LATER, so at `handle` time `req.body` does not
     * exist yet — and `createRequestMessage` therefore printed
     * `[BODY @ req.body is undefined]` on every POST/PUT/PATCH while the
     * "[Request Complete]" line, built from the same helper after parsing, showed
     * the real body. The pair looked like the body had appeared out of nowhere
     * mid-request.
     *
     * Moving `handle` itself below the parsers is NOT the fix: a malformed-JSON
     * 400 is raised BY the parser, so every such request would lose its request
     * id, its ALS context, and its audit row (AuditLogMiddleware is mounted above
     * the parsers and reads `req.id`).
     *
     * Splitting the log line out costs nothing: `handle` calls `next()` from
     * INSIDE `requestContext.run()`, so this middleware — and everything after it
     * — still executes within that context and the line still carries `[req_id]`.
     *
     * @param {import('express').Request} req
     * @param {import('express').Response} res
     * @param {Function} next
     */
    logIncoming(req: import('express').Request, res: import('express').Response, next: ((...args: unknown[]) => unknown)) {
        if (this._shouldLog(req)) this._emitIncoming(req);
        next();
    }

    handle(req: Request, res: Response, next: NextFunction) {
        // Inject unique Snowflake request ID — time-sortable, deconstructable,
        // collision-free across distributed instances, PKG-compatible (pure JS).
        // Format: "0078812966528-0448-0000" (Timestamp-MachineID-Sequence).
        req.id = snowflake.nextId();
        res.setHeader("X-Request-ID", req.id);

        const startTime = Date.now();
        const url = req.originalUrl || req.url;
        const isOptions = req.method === "OPTIONS";
        const shouldLog = !this._excludedUrls.some((u) =>
            url.includes(u.trim()),
        );

        // Inject requestId into every JSON response body so the frontend can
        // display it in error alerts and the ErrorBoundary. This covers both
        // sendSuccess() and ErrorHandlerMiddleware responses without requiring
        // any controller changes. The header X-Request-ID is still set above
        // for non-JSON consumers (curl, load balancers, log correlation).
        const originalJson = res.json.bind(res);
        res.json = function (body) {
            if (body && typeof body === "object" && !Buffer.isBuffer(body)) {
                body.requestId = req.id;
            }
            // Error bodies are logged in full on the Complete line; keep their JSON
            // text so it survives compression swallowing the end chunk.
            if (res.statusCode >= 400 && logger.isLevelEnabled("ERROR")) {
                try {
                    res.locals.__traceResponseJson = JSON.stringify(body);
                } catch {
                    // Unserialisable body: res.json itself will fail the same way.
                }
            }
            return originalJson(body);
        };

        // Run the entire request inside an AsyncLocalStorage context so every
        // downstream logger.info() call automatically includes [req_id].
        // `progress` is the request's ProgressScope (created by
        // RequestWatchdog.attach on the server's "request" event, which runs
        // BEFORE this middleware). Undefined under supertest / no server.ts, so
        // every touch() downstream is a no-op there.
        requestContext.run({ requestId: req.id, progress: RequestWatchdog.scopeOf(req) }, () => {
            // The "[Incoming Request]" line is NOT emitted here — `logIncoming`
            // does it after the body parsers, so the body is populated. See that
            // method's docblock for why.

            const originalEnd = res.end;
            const emitIncoming = () => this._emitIncoming(req);
            const requestMessage = (r: import('express').Request) => this._requestMessage(r);
            res.end = function (this: unknown, ...args: unknown[]) {
                const duration = Date.now() - startTime;
                const failed = res.statusCode >= 400;
                if (shouldLog && !isOptions && logger.isLevelEnabled(failed ? "ERROR" : "INFO")) {
                    // Safety net for requests that never reach `logIncoming`:
                    // a malformed-JSON 400 is raised by the body parser itself,
                    // which sits BELOW `handle` and ABOVE `logIncoming`. Without
                    // this, such a request would log only "[Request Complete]"
                    // and its trace would open with no Incoming line at all.
                    // Idempotent — a no-op on the normal path.
                    emitIncoming();
                    let message = requestMessage(req);
                    if (failed) message += ` [RESPONSE @ ${TraceabilityMiddleware.responseBodyText(res, args[0])}]`;
                    logger.logCompletedRequest(req, res, duration, message);
                }
                (originalEnd as (...a: unknown[]) => unknown).apply(this, args);
            } as typeof res.end;

            next();
        });
    }

    /**
     * Re-enter the request's AsyncLocalStorage context.
     *
     * Stream-driven middleware (multer/busboy) invokes its completion callback
     * from socket-level 'data'/'end' events whose async resource was created
     * BEFORE requestContext.run() — so the ALS store is lost and every
     * logger.* call downstream of an upload middleware drops the [Request ID]
     * from its [FUNC] line. Mount this immediately AFTER any multer middleware
     * to restore the context for the controller/service/email chain.
     *
     * @example router.post("/upload", auth, upload.any(), TraceabilityMiddleware.restoreContext, Controller.method)
     */
    static restoreContext(req: Request, res: Response, next: NextFunction) {
        if (requestContext.getStore()?.requestId === req.id) return next();
        requestContext.run(
            { requestId: req.id, progress: RequestWatchdog.scopeOf(req) },
            next,
        );
    }

    static createRequestMessage(req: import("express").Request) {
        const url = req.originalUrl || req.url;
        let message = `[${req.method} @ ${url}]`;

        if (Object.keys(req.query).length > 0) {
            const params = Object.entries(req.query)
                .map(([k, v]) => `${k}=${redactValue(k, v)}`)
                .join("&");
            message += ` [PARAMS @ ${params}]`;
        }

        if (["POST", "PUT", "PATCH"].includes(req.method)) {
            let bodyContent = "";
            if (!req.body) {
                bodyContent = "req.body is undefined";
            } else if (typeof req.body !== "object") {
                bodyContent = `req.body is ${typeof req.body}`;
            } else if (Object.keys(req.body).length === 0) {
                bodyContent = "req.body is empty object";
            } else {
                bodyContent = Object.entries(req.body)
                    .map(([key, value]) => {
                        if (isSensitiveKey(key)) return `${key}=[REDACTED]`;
                        if (value === null) return `${key}=null`;
                        if (value === undefined) return `${key}=undefined`;
                        if (typeof value === "object") {
                            try {
                                // Full value — never truncated. Cutting the body
                                // defeats traceability; disk space is cheaper
                                // than an unreproducible incident.
                                // Nested sensitive keys ARE redacted (F5) —
                                // see deepRedact.
                                return `${key}=${JSON.stringify(deepRedact(value))}`;
                            } catch {
                                return `${key}=[Complex Object]`;
                            }
                        }
                        return `${key}=${value}`;
                    })
                    .join(", ");
            }
            message += ` [BODY @ ${bodyContent}]`;
        }

        return message;
    }
}

const defaultTraceability = new TraceabilityMiddleware();
export { TraceabilityMiddleware, defaultTraceability, isSensitiveKey, redactValue, deepRedact };
