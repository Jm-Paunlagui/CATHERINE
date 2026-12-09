# Project: CATHERINE Backend — Node.js Express API Template

Production-grade Node.js Express API template. Class-based OOP architecture, clean separation of concerns, maintainable by any developer.

---

## Features

- Express.js (v5) for building the API
- Helmet for securing HTTP headers
- CSRF protection (double-submit cookie via `csrf-csrf`)
- CORS with advanced network-aware pattern matching
- Compression middleware (gzip)
- Cookie-parser for signed cookie support
- Body-parser for JSON and URL-encoded payloads
- JWT-based authentication with dynamic, permission-based authorization
- Sliding Window Counter rate limiting (in-memory, no Redis)
- IP filtering middleware (CIDR-aware)
- Security filter (blocks scanners, path traversal, script injection, refuses GET/HEAD requests carrying a body (CVE-2026-123864 guard))
- Standardized API response shape (`sendSuccess` / `sendError`)
- Structured AppError class with operational error handling
- Global error handler — all errors funnel through one place
- Winston-style custom logger with daily file rotation, millisecond precision, and no truncation
- Request traceability (unique `X-Request-ID` per request, a Snowflake id)
- Response time tracking with slow-response detection
- Graceful shutdown with pool cleanup
- OracleDB dual-pool pattern on Mira (`@paunlagui/mira`): health monitor, circuit breaker, bounded calls and retry
- Console manager (ASCII art, daily clearing, process title for the compiled exe)
- Clustering support (master/worker, configurable via env)
- Mira, the MongoDB-style Oracle query library (`@paunlagui/mira`, imported through `src/config/db.ts`)
- Runs on Bun; compiles into a standalone `.exe` with `bun build --compile`

---

## Project Structure

```
Backend/
├── server.ts                          # Entry point (surface root, NOT src/) — HTTP/HTTPS, clustering, scheduler, graceful shutdown
├── package.json                       # catherine-backend; engines.bun; build → bun-windows-x64 exe
├── .env.example                       # All env vars documented with safe defaults
├── sql/                               # 01_schema, 02_seed_demo, 03_alter_admins_notification_columns, 04_platform_tables
├── scripts/                           # seed-template, seed-changelog, dump-changelog, build-devdocs-freshness, build (compile + stage)
├── deploy/                            # winsw/ (catherine-backend service), systemd/, runbooks
├── dev-docs/                          # Developer docs served at /api/v1/dev-docs
├── test/                              # Vitest: server/{unit,integration,security,performance,reliability}, unit/, encryption/
├── certs/                             # PFX for HTTPS (PFX_FILENAME)
├── logs/                              # Auto-created rotating log files (YYYY/MM/DD/level.log)
│
└── src/
    ├── app.ts                         # Express app — middleware chain + routes
    │
    ├── config/
    │   ├── index.ts                   # Adapter factory — exports active DB adapter
    │   ├── database.ts                # Connection registry: appDb + appDbBulk, POOL_NAMES, READINESS_GATING_POOLS
    │   ├── bootGuard.ts               # validateSecrets (weak secrets, bad TRUST_PROXY / BODY_LIMIT refused at boot)
    │   ├── trustProxy.ts              # parseTrustProxy — strict TRUST_PROXY parser shared by app.ts and bootGuard
    │   ├── demoMode.ts                # DEMO_MODE (no Oracle)
    │   ├── mira.ts                    # The Mira instance (pools from database.ts, driver, logger), created on first use
    │   ├── db.ts                      # Query library for models: Mira's API + createDb
    │   └── adapters/
    │       └── oracle.ts              # CATHERINE's db API on Mira (watchdog, probe, metrics feed)
    │
    ├── constants/
    │   ├── index.ts                   # Re-exports HTTP_STATUS + all sub-modules
    │   ├── authTokens.ts              # Cookie names, token types, issuer/audiences, revoke reasons
    │   ├── authRateLimits.ts          # Limits for the five auth rate limiters
    │   ├── rateLimits.ts              # RATE_LIMIT_DEFAULTS (store caps, step-2a PRE_PARSE), SECURITY_FILTER_MAX_URL_CHARS
    │   ├── loginLockout.ts            # LOGIN_LOCKOUT_LIMITS (lock ceiling, soft delay, alert thresholds, account budget)
    │   ├── bodyLimits.ts              # BODY_LIMITS (100kb default + per-route exceptions)
    │   ├── auditLog.ts                # AUDIT_SECURITY_ENDPOINT_RE (audit rows kept longest on overflow)
    │   ├── errors/                    # AppError class + error message strings
    │   ├── responses/                 # sendSuccess / sendError helpers + response strings
    │   └── messages/                  # One <namespace>.messages.ts per area (auth, admin, auditLog,
    │                                  #   cache, cluster, dataPurge, integrity, metrics, server, watchdog, ...)
    │
    ├── middleware/
    │   ├── security/                  # Helmet, SecurityFilter, ShutdownGate, Cors, Csrf, IpFilter,
    │   │                              #   RateLimiter (+ SlidingWindowCounter, SuspiciousIpTracker),
    │   │                              #   authRateLimiters, Idempotency, PreventRedirects
    │   ├── performance/               # Compression, ResponseTime
    │   ├── parsing/                   # BodyParser (json, urlencoded, defaultBodyHandler), CookieParser
    │   ├── authentication/            # AuthMiddleware, LoginLockout{Middleware,Policy,State}, LoginFailureSpread
    │   ├── traceability/              # Traceability (handle + logIncoming), AuditLog
    │   ├── metrics/                   # MetricsMiddleware, MetricsStore, metricsMerge
    │   ├── cache/                     # CacheStore, CacheRegistry, CacheMiddleware, CacheKeyBuilder,
    │   │                              #   ClusterCacheSync, SingleFlight
    │   └── errorHandling/             # ErrorHandlerMiddleware, OraCode, NjsCode
    │
    ├── routes/                        # index.ts + one *.route.ts per mount (see Route Table)
    ├── controllers/                   # One class per resource, thin HTTP layer
    ├── models/                        # admin, user, audit.log(.file), auth.refresh.token, backup-token,
    │                                  #   backup-vote, changelog, data-purge, integrity, serverAlertLog/Ack,
    │                                  #   system.config
    ├── services/                      # Business logic classes (Auth, AdminManagement, AuditLog, Metrics,
    │                                  #   Integrity, DataPurge/Restore, Backup*, Changelog, DevDocs, ...)
    └── utils/
        ├── logger.ts                  # Custom logger (daily rotation, no truncation)
        ├── logRedaction.ts            # GID / EMP_ID / USERID pseudonyms + email masking (linear time)
        ├── parseByteLimit.ts          # Body-size grammar shared by BodyParser and bootGuard
        ├── http/ipBucket.ts           # ipBucket (IPv6 /64) and ipBucket48 (IPv6 /48) client keys
        ├── catchAsync.ts              # Async error wrapper for controllers
        ├── consoleManager.ts          # Class: ASCII art, process title, daily clear
        ├── runtimePaths.ts            # IS_COMPILED / APP_ROOT / appPath — every on-disk path
        ├── formatUtcStamp.ts          # Engine-neutral "Nov 3, 2026, 2:32 PM" email stamps
        └── nanoidLoader.ts            # Nanoid with fallback chain
```

---

## Architecture Rules

### Class-Based OOP

**All modules that maintain state, manage resources, or encapsulate behavior MUST be classes.**
Pure transformation functions (no state, no side effects, no resource management) may remain as exported functions.

```
USE CLASS when:                        USE FUNCTION when:
- Holds internal state                 - Pure transformation (in → out)
- Manages a resource (pool, timer)     - No state, no side effects
- Has multiple related methods         - Single-purpose utility
- Lifecycle: init / start / stop       - Helper used in one place
- Wraps a third-party client
```

#### Middleware Pattern

Every middleware module exports **instantiated class** whose `handle()` method is Express middleware. Instantiation happens once at app startup.

```js
// ✅ CORRECT — Class-based middleware
class RateLimiterMiddleware {
    constructor(options = {}) {
        this._max = options.max ?? parseInt(process.env.RATE_LIMIT_MAX, 10);
        this._windowMs =
            options.windowMs ?? parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10);
        this._store = new NodeCache({ stdTTL: 3600, useClones: false });
    }

    handle(req, res, next) {
        // ... middleware logic
    }

    getStats() {
        return this._store.getStats();
    }
}

// Export a default instance + the class for custom instances
const defaultRateLimiter = new RateLimiterMiddleware();
module.exports = { RateLimiterMiddleware, defaultRateLimiter };
```

```js
// app.ts usage
const {
    defaultRateLimiter,
} = require("./middleware/security/RateLimiterMiddleware");
app.use(defaultRateLimiter.handle.bind(defaultRateLimiter));
```

#### Controller Pattern

Controllers are **classes** with static methods (or bound instance methods). One controller per resource. No DB calls or business logic in controllers.

```js
class UserController {
    static getById = catchAsync(async (req, res) => {
        const user = await UserService.getById(req.params.id);
        res.json(sendSuccess("User fetched", user));
    });

    static create = catchAsync(async (req, res) => {
        const user = await UserService.create(req.body);
        res.status(HTTP_STATUS.CREATED).json(sendSuccess("User created", user));
    });
}

module.exports = UserController;
```

#### Service Pattern

Services are **classes** owning all business logic for a domain. Talk to models/DB directly. Throw `AppError` on failure — never send HTTP responses.

```js
class UserService {
    static async getById(id) {
        const user = await UserModel.findById(id);
        if (!user)
            throw new AppError(
                AUTH_ERRORS.USER_NOT_FOUND,
                HTTP_STATUS.NOT_FOUND,
            );
        return user;
    }
}

module.exports = UserService;
```

---

## Constants — Detailed Structure

### Why Three Sub-Directories?

| Directory              | Purpose                       | Contents                                                                         |
| ---------------------- | ----------------------------- | -------------------------------------------------------------------------------- |
| `constants/errors/`    | Operational error definitions | `AppError` class, static error strings used in `throw` statements                |
| `constants/responses/` | Success response helpers      | `sendSuccess`, `sendError` formatting functions + success message strings        |
| `constants/messages/`  | Log message templates         | Functions/strings used **only in logger calls**, never thrown or sent to clients |

### The `messages/` Namespace — Breakdown

The original `messages.js` was a single large file mixing Oracle pool and Oracle wrapper messages. Now split by concern:

```
constants/messages/
├── index.ts                  # Re-exports all namespaces as named exports
├── oracle.messages.ts        # Pool lifecycle, health monitor, driver init
├── oracleWrapper.messages.ts # Oracle-Mongo-Wrapper parser/schema validation
├── auth.messages.ts          # JWT verify errors, permission denied details
├── middleware.messages.ts    # IP blocked, rate limit exceeded, CSRF, security filter
└── database.messages.ts      # Generic DB op failed, connection timeout
```

```js
// ✅ constants/messages/index.ts
module.exports = {
    ...require("./oracle.messages"), // { oracleMessages }
    ...require("./oracleWrapper.messages"), // { oracleMongoWrapperMessages }
    ...require("./auth.messages"), // { authMessages }
    ...require("./middleware.messages"), // { middlewareMessages }
    ...require("./database.messages"), // { databaseMessages }
};
```

**Rule:** String in `throw new AppError(...)` → `constants/errors/`. String in `res.json(sendSuccess(...))` → `constants/responses/`. String in `logger.info(...)` or `logger.error(...)` → `constants/messages/`.

---

## Authentication & Authorization — Dynamic Permissions

### Why predicates

Every project has a different permission model, so the gate is a **predicate**, not a hard-coded table of areas. The template ships three roles (`SUPER_ADMIN`, `ADMIN`, `USER`) because its own platform screens need them; project features add their own predicates.

### Dynamic Permission Model

Permissions are **data-driven**, not hardcoded. JWT payload carries `permissions` array (or `userLevel` number). `requireAccess` factory accepts **predicate function** receiving decoded user, returns `true/false`.

```js
// ✅ CORRECT — Dynamic access control
class AuthMiddleware {
    // Attach decoded JWT to req.user
    static authenticate(req, res, next) {
        /* ... */
    }

    // Factory: returns middleware that checks a predicate against req.user
    // predicate: (user) => boolean
    static requireAccess(predicate, options = {}) {
        return (req, res, next) => {
            if (!req.user)
                return next(new AppError(AUTH_ERRORS.USER_NOT_FOUND, 401));
            if (!predicate(req.user))
                return next(new AppError(AUTH_ERRORS.FORBIDDEN_ACCESS, 403));
            next();
        };
    }
}
```

**Usage in routes** — each project defines own access rules:

```js
// Project A: role-based only
router.get(
    "/report",
    AuthMiddleware.authenticate,
    AuthMiddleware.requireAccess((user) => user.userLevel >= 2),
    ReportController.get,
);

// Project B: area/permission-based
router.post(
    "/orders",
    AuthMiddleware.authenticate,
    AuthMiddleware.requireAccess((user) => {
        const areas = (user.area ?? "").split(",").map((a) => a.trim());
        return areas.includes("ORDERS_WRITE");
    }),
    OrderController.create,
);

// Project C: combined
router.delete(
    "/admin",
    AuthMiddleware.authenticate,
    AuthMiddleware.requireAccess(
        (user) =>
            user.userLevel >= 3 && user.permissions?.includes("DELETE_USERS"),
    ),
    AdminController.deleteUser,
);
```

**Why better:**

- Project-specific areas and permissions belong to the consuming application, not the template
- Template ships **mechanism** plus the three platform roles
- Each route documents own access requirement inline — no mystery
- `user.userLevel >= N` still works (`SUPER_ADMIN`=3, `ADMIN`=2, `USER`=1)

### Roles

| Role | `userLevel` | Source of truth |
| --- | --- | --- |
| `SUPER_ADMIN` | 3 | `T_ADMINS_DEV.ROLE` CHECK constraint (`sql/01_schema.sql`) |
| `ADMIN` | 2 | same |
| `USER` | 1 | same; frontend mirror is `ROLES` in `Frontend/src/types/auth.ts` |

No other roles exist. `AuthService` checks admins (`T_ADMINS_DEV`) first, then users (`T_USERS_DEV`).

### Tokens and cookies (`src/constants/authTokens.ts`)

| Constant | Value |
| --- | --- |
| `COOKIE_NAMES.ACCESS` / `.REFRESH` | `app.access-token` / `app.refresh-token` (signed cookies) |
| `TOKEN_TYPES` | `access`, `refresh` |
| `TOKEN_ISSUER` | `app-api` |
| `TOKEN_AUDIENCES` | `app-api:access`, `app-api:refresh` |
| `REFRESH_REVOKE_REASONS` | `LOGOUT`, `PASSWORD_CHANGE`, `PASSWORD_RESET`, `ADMIN_READD`, `REUSE` |
| `ACCESS_TOKEN_DEFAULT_EXPIRES_IN` | `30m` (env `JWT_EXPIRES_IN`; refresh default `7d`) |

### Authenticate flow (`AuthMiddleware._doAuthenticate`)

1. Verify the access token (`verifyToken`).
2. `utils/auth/tokenClaims.classifyAccessClaims` checks `typ`/`iss`/`aud`:
   - all three absent → `legacy` → **440** (session expired; client re-logs in)
   - present but wrong → `wrong-type` → **401** (e.g. a refresh token sent as access)
3. `AccessRevocationService.isRevoked(user.fid)` → **440** when the credential epoch moved (password change/reset, revoke).
4. `requiresPasswordChange` → **403** `PasswordChangeRequiredError`, except on routes mounted with `AuthMiddleware.authenticatePendingPasswordChange` (`POST /auth/logout`, `GET /auth/me`, `PATCH /auth/change-password`).

Variants: `authenticate`, `authenticateForDownload` (HTML error page for file downloads), `authenticatePendingPasswordChange`.

Refresh (`POST /auth/refresh`) reads **only** `req.signedCookies["app.refresh-token"]`. Rotation with reuse detection lives in `RefreshTokenService`; reuse revokes the family (`REUSE`). Logout clears the refresh cookie on path `/api/v1/auth/refresh`.

> Known wart: a missing refresh cookie throws `AUTH_ERRORS.USER_NOT_FOUND` (401) in `AuthControllers.refresh` (~lines 47-56). The status is right; the message is misleading. Tracked in `plans/template-reimport-handover.md`.

### Auth rate limiters (`src/middleware/security/authRateLimiters.ts`)

Limits live in `src/constants/authRateLimits.ts` (constants, no env override); all five are grouped in `authRateLimiters = new RateLimiterGroup([...])`. `<ip>` is the client bucket from `ipBucket`: the IPv4 address, or the IPv6 /64.

| Limiter | Key | Limit | Counts |
| --- | --- | --- | --- |
| `loginIpLimiter` | `rl:login:ip:<ip>` | 30 / 15 min | failures only |
| `loginIp48Limiter` | `rl:login:ip48:<IPv6 /48>` | 600 / 15 min | failures only; IPv6 clients only (IPv4 is skipped) |
| `loginUserLimiter` | `rl:login:u:<ip>:<canonical userId>` | 5 / 15 min | failures only |
| `refreshRateLimiter` | `rl:refresh:f:<hash(family)>`, else `rl:refresh:ip:<ip>` | 20 / 15 min | all requests |
| `changePasswordRateLimiter` | `rl:pwchange:<canonical sub>` | 5 / 15 min | all requests |

"Failures only" is reserve-then-refund: the hit is taken before the credential check and given back when the request succeeds. The login order is `/64` ceiling, then the `/48` tier, then the per-user key, so a refused request never creates per-user keys. The `/48` tier exists because one site allocation holds 65 536 `/64`s; without it an attacker rotating `/64`s gets 30 × 65 536 guesses per window instead of 600.

Every auth limiter caps its store at `AUTH_RATE_LIMITS.MAX_STORE_KEYS` (100 000) and fails **closed** when it is full (`onStoreFull: "closed"`): a client with no counter yet gets 429 with `Retry-After` (the next window boundary), and one `RATE_LIMIT_STORE_FULL_CLOSED` line is logged per window. Clients that already hold a counter keep being counted. The generic limiters stay **open** (see "Per-client state caps" under Middleware Stack).

### Login lockout and soft delay (`LoginLockoutMiddleware`, `LoginFailureSpread`)

Separate from the limiters above. Called from `AuthService.login` in this order: `checkAsync(userId, clientIp)` → `softDelayAsync(userId)` → credential check → `recordFailureAsync` / `recordSuccessAsync`.

| Control | Keyed on | Behaviour |
| --- | --- | --- |
| Hard lock | (canonical user, IP bucket) — `lockKey` | After `LOGIN_MAX_ATTEMPTS` failures from that bucket: lock for `LOGIN_LOCKOUT_DURATION_MS` (× `LOGIN_LOCKOUT_MULTIPLIER` per cycle in `incremental` mode), never longer than `LOGIN_LOCKOUT_MAX_DURATION_MS` (default and hard ceiling 900 000 ms = 15 min). Each cycle lowers the allowed attempts by `LOGIN_RETRY_DECREMENT` (minimum 1). No lock is permanent. Cluster-wide through the primary (`lockout.check|fail|clear`), local fallback if the primary is unreachable. |
| Soft delay | canonical user, any address | First 3 failures in 15 min are free; then `min(LOGIN_SOFT_DELAY_MAX_MS, LOGIN_SOFT_DELAY_BASE_MS × 2^(failures − 3))` (max clamped to 5000 ms). Applied to every attempt on that username, right or wrong password, so it is no timing oracle and the owner is slowed, never refused. |
| Distributed-failure alert | canonical user, distinct IP buckets | When failures on one username in 15 min come from ≥ `LOGIN_FAILURE_ALERT_DISTINCT_IPS` (default 5) buckets: one `logger.critical` `LOGIN_FAILURES_DISTRIBUTED` line per window (AlertNotifierService picks it up). |
| Account budget | canonical user, any address | `LOGIN_LOCKOUT_LIMITS.ACCOUNT_FAILURE_BUDGET` (30, no env) failures in 15 min: maximum soft delay plus one `LOGIN_FAILURES_ACCOUNT_BUDGET` critical line. **Never a block** — a stranger must not be able to lock a real user out. |

Rules that follow from this design:

- A locked attempt answers **429** `AccountLockedError` with a `Retry-After` header (`AppError.retryAfterSec`) and `details: [{ field: "retryAfter" }]`. **HTTP 423 and the administrator-reset state are gone**; `LOGIN_MAX_LOCKOUT_CYCLES` is retired and no longer read.
- A failure arriving while already locked is ignored (race fix). A success clears the (user, bucket) lock but does **not** reset the spread (delay / alert state).
- Unknown usernames take the identical path with the same hash cost; the password is verified before the active flag, so a deactivated account with a wrong password answers the same 401 as an unknown one (the 403 appears only after the correct password). Neither path enumerates accounts (CWE-204).
- Spread state is bounded (`MAX_KEYS` 100 000 users, 32 buckets per user). Entries that alerted or reached the account budget are **pinned**: spraying usernames evicts the oldest unpinned entry, and when everything is pinned a new username is simply not tracked. The lock store (24 h TTL, 100 000 keys) treats a full store as "not recorded" and logs `LOCKOUT_STORE_FULL` at most once a minute.
- The spread (soft delay, alert, account budget) is **per worker** (no IPC): in a cluster the effective budget and alert threshold scale with the worker count, and an alert can fire once per worker. Only the hard lock is cluster-wide.

---

## Logger — Usage Rules

`src/utils/logger.ts` is **only** logger in application. **Never use `console.log`, `console.error`, or any other logging mechanism in production code.**

> **v5.0.0 — 2026-05-21:** Logger upgraded from 4-level to RFC 5424 8-level hierarchy.
> `logger.warn(...)` was renamed to `logger.warning(...)` at all call sites.
> `logger.warn` is retained as a **deprecated alias** for backward compatibility — it still works
> but all new code must use `logger.warning(...)`. The alias will be removed in v6.

---

### RFC 5424 Level Hierarchy

| Priority | Level name | Method call           | When to use                                                                                            |
| -------- | ---------- | --------------------- | ------------------------------------------------------------------------------------------------------ |
| 0        | EMERG      | `logger.emerg(...)`   | System is unusable — unrecoverable panic. Should never occur in a running process.                     |
| 1        | ALERT      | `logger.alert(...)`   | Action must be taken immediately. E.g. DB pool completely down, critical dependency unreachable.       |
| 2        | CRIT       | `logger.crit(...)`    | Critical conditions. E.g. health check hard failure, certificate expiry, disk full.                    |
| 3        | ERROR      | `logger.error(...)`   | Recoverable error conditions. E.g. a request failed, a query threw, an external call timed out.        |
| 4        | WARNING    | `logger.warning(...)` | Warning conditions — something unexpected but non-fatal. E.g. slow pool, rate limit hit, CORS blocked. |
| 5        | NOTICE     | `logger.notice(...)`  | Normal but significant events. E.g. server startup complete, configuration change, admin action.       |
| 6        | INFO       | `logger.info(...)`    | Routine informational messages. E.g. request handled, cache hit, pool created.                         |
| 7        | DEBUG      | `logger.debug(...)`   | Verbose diagnostic detail. Only emitted when `LOG_LEVEL=DEBUG`.                                        |

**Priority rule:** A log at RFC 5424 level N is written when `N <= currentLevel`. Lower number = higher priority = always shown. `LOG_LEVEL=INFO` (default) shows levels 0–6 and suppresses 7.

**Backward-compat mapping:**

| Old call (pre-v5)   | New call (v5+)        | Notes                                |
| ------------------- | --------------------- | ------------------------------------ |
| `logger.error(...)` | `logger.error(...)`   | Same name, now priority 3            |
| `logger.warn(...)`  | `logger.warning(...)` | Renamed — `warn` is deprecated alias |
| `logger.info(...)`  | `logger.info(...)`    | Same name, now priority 6            |
| `logger.debug(...)` | `logger.debug(...)`   | Same name, now priority 7            |

---

### Log Format

```
[MACHINE_IDENTIFIER] [TIMESTAMP] [LEVEL] [PID:processId] [FUNCTION @ FILE:LINE] [REQUEST_PHASE?] [METHOD] - MESSAGE | META: {...}

Examples:

Server function call:
[JmPaunlagui (S) 192.168.100.92] [2025-08-22 19:43:03] [INFO] [PID:23632] [initializePool @ src/config/adapters/oracle.ts:234] [FUNC] - appDb pool created successfully

Client incoming request:
[paunlaguij@48022603 (C) 192.168.100.187] [2025-08-22 19:43:13] [INFO] [PID:23632] [handle @ src/middleware/traceability/TraceabilityMiddleware.ts:55] [Incoming Request] [POST] - [POST @ /api/v1/auth/login]

Client request complete:
[paunlaguij@48022603 (C) 192.168.100.187] [2025-08-22 19:43:13] [INFO] [PID:23632] [handle @ src/middleware/traceability/TraceabilityMiddleware.ts:80] [Request Complete] [POST] - [POST @ /api/v1/auth/login]
```

### Log Truncation Policy

**Logs NEVER truncated by default.** Truncation defeats traceability. `MAX_SAFESTR_LENGTH` configurable via `LOG_MAX_SAFESTR_LENGTH` env var (defaults to `Infinity`). Set limit only if disk I/O is specific concern.

```js
// logger.ts — safeStringify with configurable max
#safeStringify(value, maxLength = this._maxSafeStrLength) {
    // maxLength defaults to Infinity (no cut)
}
```

Never-truncate also covers the places a flood could tempt you to cut: the full over-long URL in a 414 line, every distinct client bucket in a rate-limit refusal summary, and the whole body of an error response (below). Bound the **volume** of lines instead (one line per gap, a summary line), never the **content** of a line.

### Error response bodies — the `[RESPONSE @ …]` suffix

A `[Request Complete]` line for a response with status ≥ 400 ends with ` [RESPONSE @ <body>]`. `TraceabilityMiddleware.responseBodyText` picks the body in this order:

1. `res.locals.body` — set by `ErrorHandlerMiddleware.captureResponseBody` (step 10), which buffers every `res.write` / `res.end` chunk of a ≥ 400 response with **no size cap** (error bodies are server-generated, so they are bounded by the application, not by client input). Step 10 is below compression, so it sees the uncompressed chunks.
2. The chunk handed to `res.end` (covers refusals raised before step 10, e.g. step 2 / 2a, which have no `locals.body`).
3. The JSON text stashed by Traceability's own `res.json` wrapper (compression can swallow the end chunk of a large body).
4. `[response body not captured]`.

Success bodies are never buffered. SSE (`Accept: text/event-stream`) is not wrapped at all, and an `attachment` download logs the marker `RESPONSE_BODY_ATTACHMENT_NOT_CAPTURED` instead of its bytes.

### Logger cost controls

- `logger.isLevelEnabled(level)` answers whether a record at that level would be written. Call it before building an O(body) message: Traceability skips building the Incoming line when INFO is off, and the Complete line when its level (ERROR for ≥ 400, else INFO) is off. The request message is built **once** per request and reused by both lines (re-built only if `req.body` is replaced, e.g. by multer).
- The logger caches the target file per level (`#fileState`): `stat` runs only for a new date or level, when the cached size reaches `MAX_FILE_SIZE` (50 MB), or every `FILE_RESYNC_MS` (5 s); `mkdir` only when the date directory changes. One `Intl.DateTimeFormat` is built per process.

### Log redaction must stay linear (`src/utils/logRedaction.ts`)

Every log line — including unauthenticated request bodies and full URLs — passes through `scrubString` before it is written, so a slow regex there freezes the worker for one request (CWE-1333; a padded `GID` once cost 1 s per 2000 characters). Rules for anyone touching it:

- **No two adjacent optional or repeated pieces that can match the same character.** `["']?\s*[:=#]?\s*` is cubic because the spaces can be split between the `\s*`s in many ways. Write each optional piece so it **starts with its own distinct delimiter and owns the whitespace after it**: `\s*(?:["']\s*)?(?:[:=#]\s*)?(?:["']\s*)?`. Any input then has exactly one way to be split.
- **Do not "fix" ReDoS with a length bound** (`\s{0,8}`): padding past the bound evades masking (CWE-532). Keep the pattern unbounded and unambiguous.
- Email addresses are found by the linear `@`-anchored scanner (`maskEmails`), not a regex: no bounded regex can both stay linear and mask domains > 253 or TLDs > 24 characters.
- A change ships with a parity test against the previous pattern and a timing test on a large padded input (see the existing logRedaction tests).

### Logger API

```js
const { logger } = require("../utils/logger");

// RFC 5424 levels — use the right level for the right condition
logger.emerg("Database cluster unreachable — process cannot continue");
logger.alert(
    "Connection pool completely exhausted — immediate action required",
);
logger.crit("Health check hard failure", {
    subsystem: "oracle",
    pool: "appDb",
});
logger.error("Query failed", { table: "T_USERS_DEV", err: err.message });
logger.warning("Slow pool response", { connectionName, elapsed }); // ← NOT logger.warn()
logger.notice("Server startup complete", { port: 3000, env: "production" });
logger.info("Request handled", { route: "/api/v1/health", ms: 12 });
logger.debug("Cache key resolved", { key: "users:page:1:limit:20" });

// HTTP request lifecycle (attaches client machine identifier automatically)
logger.logIncomingRequest(req);
logger.logHandlingRequest(req, { userId: 12345 });
logger.logCompletedRequest(req, res, durationMs);

// Specialized convenience methods (internally route to correct RFC level)
logger.cache("GET", "cache:users:42", "HIT", 3); // → DEBUG
logger.database("SELECT", "USERS", 12, 5); // → DEBUG
logger.performance("generateReport", 4200, { rows: 50000 }); // → WARNING if > 5 000ms, else INFO
logger.security("IP_BLOCKED", { ip: "10.0.0.1" }); // → WARNING
```

### Logger Integration in Classes

```js
// ✅ CORRECT — logger used in every class that logs
const { logger } = require("../../utils/logger");
const { oracleMessages } = require("../../constants/messages");

class OracleAdapter {
    async #createPool(name, config, attempt = 0) {
        logger.info(oracleMessages.POOL_CREATING(name));
        try {
            const pool = await oracledb.createPool(config);
            logger.info(oracleMessages.POOL_READY(name, pool));
            return pool;
        } catch (err) {
            logger.error(
                oracleMessages.POOL_FAILED(name, attempt + 1, 4, err.message),
            );
            throw err;
        }
    }
}
```

**Rule:** All log message template strings (e.g. `POOL_CREATING(name)`) live in `constants/messages/oracle.messages.ts` — never inline strings in class methods.

### Choosing the Right Level — Canonical Decision Rules

Apply in this priority order:

| #   | Condition                                                                                                      | Level                                    |
| --- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 1   | Server lifecycle events: process start, graceful shutdown begin/end, config loaded, pool initialised           | `notice`                                 |
| 2   | Catch block — Oracle adapter / DB pool / connection errors (all retries exhausted, pool marked unhealthy)      | `crit`                                   |
| 3   | Catch block — cert expiry, health-check hard fail, external payment gateway total failure                      | `crit`                                   |
| 4   | Catch block — expected business error (record not found, auth failed, validation rejected, email missing)      | `warning`                                |
| 5   | Catch block — unexpected application error (unhandled exception, null deref, contract violation)               | `error`                                  |
| 6   | Catch block inside retry logic — first attempt failed, retrying                                                | `warning`                                |
| 7   | Catch block inside retry logic — all retries exhausted                                                         | `error` or `crit` depending on subsystem |
| 8   | Routine mid-flow checkpoints ("fetching records", "found N rows", "cache hit", "processing request")           | `info`                                   |
| 9   | Deprecated API called, optional env var missing, optional config oddity, non-fatal config issue, fallback used | `warning`                                |
| 10  | Pool recovered after failures                                                                                  | `notice`                                 |

**Quick reference:**

```
System is unusable / process will die            →  emerg
Immediate human action required (pool gone)      →  alert
Critical subsystem failure (pool init, crit err) →  crit
Request or operation failed (unexpected)         →  error
Unexpected but recoverable / expected bad path   →  warning   ← always logger.warning(), NOT logger.warn()
Normal significant lifecycle event               →  notice
Routine operational trace                        →  info
Verbose diagnostic (local dev only)              →  debug
```

**Common patterns established in this codebase:**

- Oracle pool init/teardown events → `notice`
- Pool creation failure (all retries exhausted) → `crit`
- Individual pool retry failure → `warning`
- Pool health check failure → `warning`; pool marked unhealthy → `crit`
- DB connection operation failure → `crit` (infrastructure)
- DB rollback/close failure → `warning` (non-fatal secondary error)
- Batch operation per-item failure → `warning` (partial failure, not system failure)
- Auth failures (bad credentials, lockout, tampered signature) → `warning`
- CORS blocked, rate limit exceeded, IP blocked → `warning`
- Email send failed in fire-and-forget `.catch()` → `warning` (business op already succeeded)
- Email send failed in direct `.catch()` that rethrows → `error`
- Worker process died (cluster mode) → `warning`
- Server startup/shutdown → `notice`
- oracledb driver loaded → `notice`
- Nanoid fallback used → `warning`; crypto fallback used → `warning`
- Console manager init → `notice`

---

## Environment Variables

All env vars documented in `.env.example`. **Never import `dotenv` directly in feature files** — only `server.ts` and compiled-env bootstrap. **Never hardcode values** that belong in `.env.example`.

`.env.example` categories (the file is authoritative for order, defaults and comments). There are no product-specific variables (no `BILLING_*`, no per-product DB target switches); a project adds its own category with a safe default and a comment.

```
DEMO_MODE                 # true = no Oracle; in-memory demo data

# ── Server ──────────────────────────────────────────────────────────
PORT (2108), HOST, NODE_ENV, USE_HTTPS, APP_NAME (CATHERINE), FRONTEND_BASE_URL, TZ, APP_TZ,
DB_TIMEZONE_OFFSET_MINUTES
PFX_FILENAME, PFX_PASSPHRASE   # optional HTTPS certificate

# ── Clustering ──────────────────────────────────────────────────────
ENABLE_CLUSTERING, NUM_WORKERS   # CRON_LEADER is stamped by the primary — never set it
SNOWFLAKE_MACHINE_ID             # 0-1023; unset = derived from host IPv4 hash

# ── JWT ─────────────────────────────────────────────────────────────
JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN

# ── CSRF ────────────────────────────────────────────────────────────
CSRF_SECRET

# ── CORS ────────────────────────────────────────────────────────────
CORS_ORIGINS, CORS_ALLOW_BROAD_PATTERNS

# ── Cookies ─────────────────────────────────────────────────────────
COOKIE_SECRET

# ── Body Parsing ────────────────────────────────────────────────────
BODY_LIMIT                # default 100kb; route exceptions in constants/bodyLimits.ts; bootGuard refuses
                          #   an unparseable or zero value (blank = default)

# ── Rate Limiting ───────────────────────────────────────────────────
RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS   # step-12 default limiter (100 / 15 min)
TRUST_PROXY               # false | hop count 1-10 | list of loopback/linklocal/uniquelocal/IP/CIDR;
                          #   "true" and wide CIDRs REFUSED (bootGuard; trust proxy stays off)
PRE_PARSE_RATE_LIMIT_MAX, PRE_PARSE_RATE_LIMIT_WINDOW_MS   # step 2a (600 / 60 s, per worker)
PRE_PARSE_REFUSAL_LOG_GAP_MS   # min gap between step-2a refusal lines (60000; 0 = log every refusal)
RATE_LIMIT_MAX_KEYS       # counter keys per generic limiter store (200000)

# ── IP Filtering ────────────────────────────────────────────────────
ENABLE_IP_FILTER, ALLOWED_IPS

# ── Security filter ─────────────────────────────────────────────────
SECURITY_FILTER_REJECT_GET_BODY   # default true; only "false" disables the GET/HEAD body guard (CVE-2026-123864)

# ── Database (Oracle) ───────────────────────────────────────────────
DB_TYPE, DB_HOST, DB_PORT, DB_APP_SERVICE_NAME   # used as the SID in the TNS string
APP_DB_USERNAME, APP_DB_PASSWORD                 # shared by appDb and appDbBulk
APP_POOL_MIN, APP_POOL_MAX, APP_QUEUE_MAX, APP_POOL_TIMEOUT     # appDb (code defaults 5/20/40/30; .env.example 2/10/40/30)
APP_CALL_TIMEOUT                                # appDb per-call limit, ms (default 1800000; 0 = none)
APP_BULK_POOL_MIN, APP_BULK_POOL_MAX, APP_BULK_QUEUE_MAX,
APP_BULK_QUEUE_TIMEOUT, APP_BULK_CONNECT_TIMEOUT                # appDbBulk (defaults 1/6/24/30000/20000)
APP_BULK_CALL_TIMEOUT                           # appDbBulk per-call limit, ms (default 0 = none)
UV_THREADPOOL_SIZE
ORACLE_INSTANT_CLIENT                           # Thick mode from this dir; blank = system path, else Thin

# ── Logging ─────────────────────────────────────────────────────────
LOG_LEVEL, ENABLE_CONSOLE_LOGS, LOG_EXCLUDE_HEALTH, LOG_EXCLUDE_URLS
LOG_MAX_SAFESTR_LENGTH    # Defaults to Infinity (no truncation). Set a number only if needed.
LOG_CALLSITE              # true/false — capture function/file/line in logs (default: true)
LOG_RETENTION_DAYS, LOG_MAX_QUEUE_LENGTH

# ── Password Hashing ────────────────────────────────────────────────
PASSWORD_HASH_MODE        # argon2 (default) | bcrypt | tripledes | plain (dev only)
PASSWORD_KEY, PASSWORD_ENCRYPTION_MODE, BCRYPT_SALT_ROUNDS (10-31, default 12)
ARGON2_PEPPER, ARGON2_MEMORY_COST, ARGON2_TIME_COST, ARGON2_PARALLELISM,
ARGON2_HASH_LENGTH, ARGON2_MAX_PASSWORD_BYTES
DATA_SIGNING_SECRET       # ROW_HASH / SYSSIGNATURE HMAC
CHANGELOG_ENCRYPTION_KEY

# Audit / system logs / metrics
AUDIT_LOG_ENABLED, AUDIT_LOG_EXCLUDE_HEALTH, AUDIT_LOG_EXCLUDE_PATHS,
AUDIT_LOG_STORAGE (db | file | auto), AUDIT_LOG_TABLE
SYSTEM_LOG_MAX_READ_BYTES, SYSTEM_LOG_STREAM_POLL_MS, METRICS_EXCLUDE_PATHS

# Login lockout
LOGIN_MAX_ATTEMPTS, LOGIN_LOCKOUT_MODE, LOGIN_LOCKOUT_DURATION_MS, LOGIN_LOCKOUT_MULTIPLIER,
LOGIN_RETRY_DECREMENT
LOGIN_LOCKOUT_MAX_DURATION_MS   # longest single lock (default and hard ceiling 900000 = 15 min)
LOGIN_SOFT_DELAY_BASE_MS, LOGIN_SOFT_DELAY_MAX_MS   # per-username delay (250 / 3000; max clamped to 5000)
LOGIN_FAILURE_ALERT_DISTINCT_IPS   # distinct IP buckets failing one username before the critical alert (5)
LOGIN_MAX_LOCKOUT_CYCLES  # RETIRED — no permanent lock, no HTTP 423; commented out, never read
ADMIN_DEFAULT_PASSWORD    # retired, commented out — passwords are server-generated

# Email / notifications / alerts
SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_CA_FILE
EMAIL_POOL, EMAIL_CONCURRENCY, EMAIL_MAX_MESSAGES, EMAIL_RATE_LIMIT, EMAIL_RATE_DELTA_MS
ENABLE_SERVER_NOTIFICATIONS, SERVER_NOTIFY_TO, RECIPIENT_REFRESH_MIN
ALERT_POLL_INTERVAL_MS, ALERT_EMAIL_COOLDOWN_MIN, ALERT_NOTIFY_RECOVERY, ALERT_RECOVERY_CONFIRM_POLLS,
CRITICAL_DIGEST_WINDOW_MS, CRITICAL_MAX_EMAILS_PER_HOUR, ALERT_LOG_RETENTION_DAYS, ALERT_ACK_TTL_HOURS,
SERVER_ALERT_LOG_TABLE, SERVER_ALERT_ACK_TABLE

# Resilience
DB_ROW_RETRY_MAX, DB_RETRY_BASE_DELAY_MS, DB_RETRY_MAX_DELAY_MS
EMAIL_RETRY_ATTEMPTS, EMAIL_FALLBACK_RETRY_ATTEMPTS, EMAIL_RETRY_BASE_DELAY_MS
SERVER_REQUEST_TIMEOUT_MS

# Money (all optional)
MONEY_BASE_CURRENCY, MONEY_FX_TABLE, MONEY_LEDGER_TABLES,
MONEY_BASE_CURRENCY_PREVIOUS, MONEY_BASE_CURRENCY_MIGRATION

# Graceful shutdown / request watchdog
SERVER_RUN_MARKER_PATH (tests only), SHUTDOWN_FORCED_EXIT_MS (max 1834000)
REQUEST_IDLE_TIMEOUT_MS, REQUEST_IDLE_TIMEOUT_LONG_MS, DB_CALL_PROGRESS_CAP_MS,
WATCHDOG_ALERT_BURST, WATCHDOG_ALERT_WINDOW_MS, NOTIFY_DRAIN_MS

# Health
HEALTH_PROBE_TIMEOUT_MS, HEALTH_STREAM_HEARTBEAT_MS, HEALTH_STREAM_EVAL_MS,
HEALTH_STREAM_MAX_PER_IP, HEALTH_STREAM_MAX_TOTAL

# Data purge / backups
BACKUP_TOKEN_TTL_MINUTES, BACKUP_UPLOAD_MAX_MB, BACKUP_XLSX_ROW_CAP, RESTORE_BATCH_SIZE, PURGE_RATE_LIMIT_MAX
BACKUP_EMAIL_ENABLED      # purge-backup notification email (no attachment)
DB_BACKUP_ENABLED, DB_BACKUP_DIR, DB_BACKUP_IDLE_TIMEOUT_MS, DB_BACKUP_EVENT_DELAY_MS,
DB_BACKUP_LOCKOUT_WINDOW_MS, DB_BACKUP_CATCHUP_ON_BOOT, DB_BACKUP_CATCHUP_WINDOW_HOURS,
DB_BACKUP_FULL_EVERY, DB_BACKUP_RETENTION_DAYS

# Runtime environment
DOCKER_CONTAINER
```

---

## API Response Shape

Always use helpers from `constants/responses/`. **Never return raw data.**

Success carries **five** top-level keys — `requestId` is part of the contract, not
an optional extra. Error carries **six**: `title` is derived server-side from the
status code via `getStatusTitle(code)` and is what the frontend's
`ClientErrorResponses` / `ApiErrorAlert` fall back to. Anything typed, asserted,
or reviewed against a four-key success shape is wrong.

```json
// Success — sendSuccess(message, data, code, requestId)
{
  "status": "success",
  "code": 200,
  "message": "User fetched successfully",
  "requestId": "0078812966528-0448-0000",
  "data": { ... }
}

// Error — sendError(message, code, opts)
{
  "status": "error",
  "code": 400,
  "title": "Bad Request",
  "message": "Invalid request data",
  "requestId": "0078812966528-0448-0000",
  "error": {
    "type": "ValidationError",
    "details": [
      { "field": "email", "issue": "Invalid email format" }
    ],
    "hint": "Ensure the email is a valid address.",
    "stack": "ValidationError: ... (development only)"
  }
}
```

`title` comes from `HTTP_STATUS_TITLES` in `src/constants/responses/index.ts`, which
the frontend mirrors code-for-code in `Frontend/src/constants/httpStatus.ts`. That
parity is enforced by `Frontend/test/unit/constants/httpStatus.test.ts`, which reads
these backend files directly — changing a title on one side without the other fails
the suite.

```js
// In controllers
res.json(sendSuccess(RESPONSE_MESSAGES.USER_FETCHED, user));
res.status(HTTP_STATUS.CREATED).json(
    sendSuccess(RESPONSE_MESSAGES.USER_CREATED, user),
);

// In error handler (via AppError)
throw new AppError(AUTH_ERRORS.USER_NOT_FOUND, HTTP_STATUS.UNAUTHORIZED);
```

---

## Error Handling

- Services throw `new AppError(message, statusCode, { type, details, hint })`
- Global `ErrorHandlerMiddleware` catches everything — `AppError`, DB errors, unexpected crashes
- `catchAsync(fn)` wraps async controller methods — missing it crashes process on unhandled rejections
- **Never** `console.error` raw errors — always `logger.error(...)`
- Unhandled promise rejections and uncaught exceptions handled in `server.ts`

```js
// AppError usage
throw new AppError(AUTH_ERRORS.FORBIDDEN_ACCESS, HTTP_STATUS.FORBIDDEN, {
    type: "AuthorizationError",
    hint: "You do not have the required permission for this resource.",
});
```

---

## Middleware Stack (order matters — do not reorder)

**`src/app.ts` is the authority — read the numbered comments there, do not trust a
count from this file.** The chain is 13 numbered steps plus sub-steps `2a`, `3a`, `3b`,
`4a` and `5a`; step 4 mounts three handlers. A sub-step exists where a later addition had
to land *inside* an existing step's ordering constraint rather than after it.

Before the chain, `TRUST_PROXY` is parsed by `parseTrustProxy` (`src/config/trustProxy.ts`)
into `app.set("trust proxy", ...)`. Accepted: unset / `false` / `0` (off, the default), a
hop count `1`–`10`, or a comma list of `loopback`, `linklocal`, `uniquelocal`, IP addresses
and CIDRs (IPv4 prefix ≥ 8, IPv6 prefix ≥ 32). **`true` is refused**, as are `/0` and other
wide CIDRs: they trust every hop, so the client-forged leftmost `X-Forwarded-For` entry
becomes `req.ip` and every per-IP limit, strike and lock can be dodged or aimed at a victim
(CWE-348). A refused value leaves trust proxy **off** and logs `TRUST_PROXY_REFUSED`;
`bootGuard.validateTrustProxy` adds a violation, so production refuses to boot. Behind a
reverse proxy, set the hop count (usually `1`). The
request watchdog is **not** an `app.use` step: it attaches to the HTTP server's
`request` event in `server.ts`.

```js
// app.ts — numbered exactly as the file comments them
app.use(defaultHelmet.handle);            // 1.  Security headers
app.use(defaultSecurityFilter.handle);    // 2.  Block scanners / traversal EARLY; refuses GET/HEAD with a body (400 BodyNotAllowedError, no strike, `SECURITY_FILTER_REJECT_GET_BODY`);
                                          //     decoded URL > 4096 chars → 414 UriTooLongError (no strike, full URL logged)
app.use(preParseRateLimiter.handle);      // 2a. Pre-parse per-IP flood guard (600 / 60 s per IP bucket, per worker).
                                          //     BELOW SecurityFilter so scanners are struck first; ABOVE Traceability and the
                                          //     body parsers so a flood costs no log line, audit row or body parse.
app.use(defaultTraceability.handle);      // 3.  Request ID + request/response logging
app.use(defaultAuditLog.handle);          // 3a. Audit-log DB persistence (setImmediate after res.end)
app.use(defaultShutdownGate.handle);      // 3b. Refuse new work while draining (health paths stay reachable)
app.use(defaultBodyParser.jsonHandler);   // 4.  Body parsing — before route handlers (100kb default + per-route raises, see below)
app.use(defaultBodyParser.urlencodedHandler);
app.use(defaultBodyParser.defaultBodyHandler); //  req.body = {} when no parser ran (Express 5 leaves it undefined; API-REL-01)
app.use(defaultTraceability.logIncoming); // 4a. Incoming-request log line — AFTER body parsers so req.body is populated
app.use(defaultResponseTime.handle);      // 5.  X-Response-Time header + per-route metrics
app.use(defaultMetrics.handle);           // 5a. Metrics collection — after ResponseTime so both timings exist
app.use(defaultCompression.handle);       // 6.  Compression
app.use(defaultCors.handle);              // 7.  CORS
app.use(defaultCookieParser.handle);      // 8.  Cookie parsing
app.use(/* CSRF gate */);                 // 9.  CSRF — AFTER cookie-parser so the secret cookie is readable.
                                          //     /api/v1/csrf/* is exempt (catch-22: you cannot send a
                                          //     token header on the request that fetches the token).
                                          //     POST /api/v1/metrics/frontend is exempt (unauthenticated
                                          //     fetch keepalive telemetry sink with its own limiter).
                                          //     Token bound to sha256(access-cookie fid) via
                                          //     utils/auth/csrfSessionBinding; IP fallback when no valid
                                          //     access cookie. Login / change-password / logout invalidate
                                          //     the token; client refetches (HttpClient 403 retry).
app.use(defaultErrorHandler.captureResponseBody); // 10. Capture the full body of >= 400 responses for the
                                                  //     Complete line's [RESPONSE @ …] suffix (no cap; see Logger)
app.use(defaultIpFilter.handle);          // 11. IP allowlist (ENABLE_IP_FILTER)
app.use(defaultRateLimiter.handle);       // 12. Rate limiting — Sliding Window Counter over NodeCache
                                          //     OPTIONS and HEALTH_PATH_RE (/^\/api\/v\d+\/health(\/|$)/) exempt
app.use("/api", defaultPreventRedirects.handle); // 13. API-only redirect prevention

// Then, after the chain:
app.disable("x-powered-by");
app.use("/api/v1", routes);
app.use(defaultErrorHandler.notFoundHandler); // 404
app.use(defaultErrorHandler.handle);          // global error handler — everything funnels here
```

**Step 9 is a security step and must not be dropped when this list is summarised.**

`HEALTH_PATH_RE` (`/^\/api\/v\d+\/health(\/|$)/`) is declared separately in
`RateLimiterMiddleware.ts:43` and `ShutdownGateMiddleware.ts:27` — keep the two copies
identical. Rate limiting (steps 2a and 12) exempts health paths; the shutdown gate lets probes answer during
a drain so the orchestrator sees the state change. The request watchdog exempts health
paths through its own `EXEMPT_RULES`.

### Refusals above step 7 (steps 2 and 2a)

SecurityFilter (step 2) and the pre-parse limiter (step 2a) answer before Traceability,
the body parsers and CORS, so each refusal does three things itself:

- mints a request id from the same Snowflake generator (`X-Request-ID` header, `requestId`
  in the body) and logs **inside** that request context, so the log line and the response
  correlate;
- applies the CORS allow-list through `applyEarlyRefusalCors`, so a browser can read the
  403 / 414 / 429 and its `Retry-After` instead of seeing an opaque network error;
- for step 2a, logs at most one refusal line per `PRE_PARSE_REFUSAL_LOG_GAP_MS` (default
  60 s); refusals inside the gap are counted and summarised (`RATE_LIMIT_REFUSALS_SUPPRESSED`:
  count plus **every** distinct client bucket, never truncated).

Step 2a counts per worker (`clusterShared: false`, no IPC — a round trip per request would
cost more than the flood it guards), so the effective limit is `PRE_PARSE_RATE_LIMIT_MAX` ×
workers, and its `clearKey` / `flushAll` clear the local worker only. Step 12 is unchanged.

The 414 guard: a decoded URL longer than `SECURITY_FILTER_MAX_URL_CHARS` (4096) is refused
with **414** `UriTooLongError` before any path or injection scan. It gives **no strike** (a
long URL alone is not proof of a scanner) and the full URL is logged
(`URL_TOO_LONG_REFUSED`). The injection checks themselves are linear (`TwoStepPattern`).

### Body size limits (`src/constants/bodyLimits.ts`)

| Request | Limit |
| --- | --- |
| Every JSON / urlencoded body (`BODY_LIMITS.DEFAULT`, env `BODY_LIMIT`) | **100kb** |
| `POST /api/v1/changelog`, `PUT /api/v1/changelog/:id` | 1mb |
| `POST /api/v1/client/errors` | 256kb |

The effective limit of a matching route is `max(global, route)`, so raising `BODY_LIMIT`
never lowers a route exception. One json + urlencoded parser pair is built per distinct
limit at construction. Over the limit → **413**. Multipart uploads use multer and are not
governed by this table. `BODY_LIMIT` uses the `bytes` grammar (`parseByteLimit`: a number of
bytes, or `b`/`kb`/`mb`/`gb`/`tb`, 1024-based, case-insensitive); blank means the default,
and `bootGuard.validateBodyLimit` refuses anything that does not parse or is `0`. To let a
new route accept a bigger body, add a row to `BODY_LIMITS.ROUTES` — do not raise the
global limit, which applies before CSRF and authentication.

### Per-client state caps

Everything keyed on a client address uses `ipBucket`: IPv4 as-is, IPv4-mapped IPv6 unwrapped,
IPv6 cut to its **/64** (one subscriber owns a whole /64, so keying on the full address lets
one host rotate through 2^64 fresh budgets). The login tier `loginIp48Limiter` uses
`ipBucket48` (**/48**). Every store is capped (CWE-400):

| Store | Cap | When full |
| --- | --- | --- |
| Generic `RateLimiterMiddleware` counters (default, burst, perRoute, credential-email, step 2a) | `RATE_LIMIT_MAX_KEYS` (200 000) | **Fail open** (`onStoreFull: "open"`, the default): a client with no counter is admitted uncounted; `RATE_LIMIT_STORE_FULL` once a minute. Clients already counted stay counted. |
| Auth limiters | `AUTH_RATE_LIMITS.MAX_STORE_KEYS` (100 000) | **Fail closed** (`onStoreFull: "closed"`): 429 + `Retry-After`; `RATE_LIMIT_STORE_FULL_CLOSED` once per window. In a cluster the primary answers `{ fallback: true, reason: "store-full" }` and the worker refuses. |
| Cluster primary counters | `CLUSTER_RPC_LIMITS.MAX_RL_KEYS_PER_COUNTER` (200 000) | As above, per limiter mode |
| `SuspiciousIpTracker` (strikes / blocks) | `RATE_LIMIT_DEFAULTS.SUSPICIOUS_IP_MAX_KEYS` (100 000) | Evicts the oldest non-blocked record; if every record is blocked the new offender is not tracked (`SUSPICIOUS_IP_STORE_FULL`). A block mirrored from the primary always applies, evicting the block that expires soonest (`SUSPICIOUS_IP_BLOCK_EVICTED`). |
| `IdempotencyMiddleware` | `RATE_LIMIT_DEFAULTS.IDEMPOTENCY_MAX_KEYS` (50 000) | The outcome is not stored (warning logged); the request itself succeeds. |
| Login lockout / failure spread | `LOGIN_LOCKOUT_LIMITS.MAX_KEYS` (100 000 each) | See "Login lockout and soft delay". |

Choose the mode by asking what a full store buys an attacker: on an auth route, fresh keys
would buy free password guesses, so refuse; on the generic limiter, refusing would let a
key flood take the API down for everyone, and the auth limiters plus the lockout remain the
brute-force controls, so admit.

### Audit-log buffer (`AuditLogService`)

Audit rows are buffered and inserted in batches (`FLUSH_MAX` 25 rows or `FLUSH_INTERVAL_MS`
1 s). The buffer is bounded at `PENDING_MAX` (1000): past it the **oldest ordinary row** is
dropped first; security rows — `ENDPOINT` matching `AUDIT_SECURITY_ENDPOINT_RE`
(`/api/v<n>/auth`, `/admin-management`, `/data-purge`) — are dropped only when nothing else
is left. Drops are counted and logged once per flush (`PENDING_OVERFLOW_DROPPED`, and
`PENDING_OVERFLOW_SECURITY_DROPPED` when security rows went). A non-final batch insert is
abandoned after `AUDIT_INSERT_TIMEOUT_MS` (15 s, `BATCH_INSERT_TIMED_OUT`) and **not**
requeued (it may still commit); it blocks new inserts until it settles, so at most one audit
DB call is outstanding. A failed batch goes back to the front of the queue; the flush timer
always re-arms. The shutdown flush is one attempt capped at 2 s.

Cache stores are registered in `src/config/cacheStores.ts`, a side-effect module that
`app.ts` imports **above** `import routes from "./routes"` (routes call
`registry.resolve(name)` at module load), then `ClusterCacheSync.initWorker(registry)` runs:

| Store | TTL / check / max keys |
| --- | --- |
| `adminList` | 600 s / 120 s / 50 |
| `auditLog` | 120 s / 30 s / 200 |
| `authProfile` | 30 s / 15 s / 10000 |
| `integrity` | 180 s / 60 s / 500 |

---

## Auth Routes (Standard)

```
POST  /api/v1/auth/login            public    loginIpLimiter + loginIp48Limiter + loginUserLimiter
                                    + validateRequiredFields(["userId","password"]) + validatePasswordFields;
                                    lockout 429 (Retry-After) + soft delay in AuthService.login
POST  /api/v1/auth/refresh          public    refreshRateLimiter; signed refresh cookie only
POST  /api/v1/auth/logout           authenticatePendingPasswordChange
GET   /api/v1/auth/me               authenticatePendingPasswordChange
PATCH /api/v1/auth/change-password  authenticatePendingPasswordChange + changePasswordRateLimiter
                                    + adminList invalidation + validation
```

**There is no `/auth/register`.** Self-registration is deliberately absent: accounts
are provisioned through the admin-management router, and
`test/server/integration/auth/register.test.ts` locks that in — it asserts the route
returns 404 *intentionally*. Do not add one back without deciding who is allowed to
create accounts: that is an access-control decision, not a missing CRUD endpoint.

Note the login credential field is **`userId`**, not `username`.

---

## Route Conventions

- All routes prefixed with `/api/v1/`
- Group by resource; one `<resource>.route.ts` per mount, aggregated in `src/routes/index.ts`
- Project feature routes mount at the placeholder comment `Project feature routes mount here.` in `src/routes/index.ts`
- Inside a router: auth gates first, then cache reads, then validation, then the controller

### Route table (`src/routes/index.ts`)

| Mount | Access | Endpoints |
| --- | --- | --- |
| `/health` | public | `GET /`, `/live`, `/ready`, `/stream` |
| `/csrf` | public | `GET /token`, `/status` |
| `/auth` | see Auth Routes | `POST /login`, `/refresh`, `/logout`; `GET /me`; `PATCH /change-password` |
| `/admin-management` | ADMIN + SUPER_ADMIN (router-level) | see Admin Management |
| `/audit-logs` | admin | `GET /stats`, `/export/excel`, `/export/logs`, `/stream`, `/system-logs`, `/system-logs/stream`, `/`, `/:requestId/export/trace`, `/:requestId/logs`; `DELETE /` |
| `/metrics` | admin (except `POST /frontend`) | `GET /`, `/summary`, `/alerts`, `/notifications/status`, `/alerts/history`; `POST /frontend`, `/notifications/test`, `/alerts/ack`; `DELETE /alerts/ack` |
| `/client` | public | `POST /errors`, `/help-miss` |
| `/changelog` | public reads, admin writes | `GET /public`, `/public/latest`, `/`, `/release/current`; `POST /`; `PUT /:id`; `DELETE /:id` |
| `/dev-docs` | ADMIN + SUPER_ADMIN | `GET /tree`, `/search`, `/doc/:section/:name` |
| `/architecture` | SUPER_ADMIN | `GET /`, `/runtime` |
| `/integrity` | SUPER_ADMIN | `GET /tables`, `/stream`, `/:table/tamper`, `/:table/filter-options`, `/:table/browse`, `/:table/export`; `POST /:table/rescan` |
| `/data-purge` | SUPER_ADMIN | `GET /scopes`, `/backups`, `/backups/:id/download`; `POST /preview`, `/backup`, `/authorise`, `/execute`, `/restore/preview`, `/restore`, `/backups/run`, `/backups/:id/verify`, `/backups/:id/delete-request`, `/backups/:id/vote`; `DELETE /backups/:id/delete-request` |

Read the route file for exact per-endpoint gates; this table is a map, not a spec.

### Admin Management (`/api/v1/admin-management`)

Whole router: `AuthMiddleware.authenticate` + `requireAdmin` (ADMIN or SUPER_ADMIN).

| Endpoint | Gate | Notes |
| --- | --- | --- |
| `GET /search?q=` | router | Live, not cached |
| `GET /` | router | Cached (`adminList`) |
| `POST /` | router | Body `{ username, role }` → **201** `ADMIN_CREATED`. Password is server-generated and emailed; valid **72 h**; forced change on first login |
| `PUT /:username` | SUPER_ADMIN | Body `{ role }` |
| `PATCH /:username/reset-password` | router + `credentialEmailRateLimiter` | Emails a new temporary password |
| `PATCH /:username/reset-signature` | SUPER_ADMIN | Re-signs `SYSSIGNATURE` |
| `PATCH /:username/permissions` | SUPER_ADMIN | Body `{ flags }` (Y/N notification flags) |
| `POST /:username/revoke-backup` | SUPER_ADMIN | Streams a per-admin archive and issues a `backupToken` |
| `POST /:username/revoke` | SUPER_ADMIN | Body `{ backupToken }`; deactivates |
| `DELETE /:username` | SUPER_ADMIN | Body `{ backupToken }`; hard delete |
| `POST /security/unblock-ip` | SUPER_ADMIN | Body `{ ip }`; lifts a SecurityFilter block |

An ADMIN may create and reset only `USER` accounts (`AdminManagementService._assertCanManage`). Demoting, deactivating or deleting the last active SUPER_ADMIN fails with **409** `LAST_ACTIVE_SUPER_ADMIN` (`AdminModel.withLastSuperAdminGuard`).

---

## Validation

- **`zod` is NOT a dependency of this template.** The installed validator is
  `express-validator`; the auth routes use `AuthMiddleware.validateRequiredFields([...])`.
  Add `zod` deliberately if you want it — do not assume it is already there.
- `validateRequiredFields` is also an operator-injection guard, not just a presence
  check: it rejects objects and arrays and string-coerces survivors, so a JSON body
  like `{ "userId": { "$ne": null } }` cannot reach the query builder.
- Validation middleware sits **before** the controller in the route definition
- Reject early — never let invalid data reach the service layer
- Validation errors become `AppError` with a `details` array matching the error
  response shape above

---

## Database — OracleDB Adapter Rules

- **Dual-pool pattern**: `appDb` (interactive; the only entry in `READINESS_GATING_POOLS`) and `appDbBulk` (bulk/long-running work). Same credentials (`APP_DB_USERNAME`/`APP_DB_PASSWORD`) and connect string (`DB_HOST`, `DB_PORT`, `DB_APP_SERVICE_NAME` as SID); separate sizing (`APP_POOL_*`, `APP_BULK_*`). Names are exported as `POOL_NAMES`.
- `DEMO_MODE=true` skips Oracle entirely (`src/config/demoMode.ts`)
- New connection requires only new entry in `src/config/database.ts` — no other file changes
- **Mira (`@paunlagui/mira`) owns the pools.** `src/config/mira.ts` builds the one Mira instance from the registry, on first use (never at import: Mira validates credentials, and DEMO_MODE has none). Mira does pool creation and retry, the health monitor and circuit breaker (checks every 30 s, every 5 s while failing or watched; 3 failed checks open it; half-open recovery), per-call limits (`callTimeout`), the money-safe fetch handler, and the driver (Thick from `ORACLE_INSTANT_CLIENT`, else the system path, else Thin; `binaryDir` beside a compiled exe).
- `src/config/adapters/oracle.ts` is CATHERINE's API on top of Mira (`withConnection`, `withTransaction`, `initializePools`, `closeAll`, health hooks). It adds the request watchdog (a call in a request's scope counts as progress; a cut request `conn.break()`s its call), keeps readiness-probe failures off the critical-email tap, and feeds pool saturation to the metrics store after each health check (forwarding Mira's Thick `countsApproximate`, so utilization is measured against poolMax).
- Errors from a DB call are `MiraDbError` (`kind`: connectivity / timeout / saturation / statement …, `outcomeUnknown`, `originalError`); the message still embeds the driver's text, so the NJS/ORA classifiers in `ErrorHandlerMiddleware` work unchanged.
- **Never** use raw `oracledb` outside `src/config/adapters/oracle.ts` and `src/config/mira.ts`, and never call Mira's `createMira()` anywhere else (one instance per process)

```js
// Usage everywhere else in the app
const db = require("../config");
await db.withConnection("appDb", async (conn) => {
    const result = await conn.execute("SELECT 1 FROM DUAL");
    return result.rows;
});
```

---

## OracleDB Wrapper Library

The MongoDB-style API backed by Oracle SQL is **Mira**, the `@paunlagui/mira` package (it replaced the copy that lived in `src/utils/oracle-mongo-wrapper/`). Import it from `src/config/db.ts`, which re-exports Mira and adds CATHERINE's `createDb`:

```ts
import { createDb, OracleCollection } from "../config/db";
const db = createDb("appDb"); // a hardcoded registered pool name, never request-derived
const users = new OracleCollection("T_USERS_DEV", db);

const row = await users.findOne({ USERNAME: "jdoe" });
await users.updateOne({ ID: row.ID }, { $set: { IS_ACTIVE: "Y" } });
```

- `createDb(name)` routes every call through the adapter (watchdog). Never build a handle from `createMira()` yourself.
- A filter built from request input goes through `sanitizeFilter(input)` (equality only; `$` operators and nested objects refused); add operators in code.
- `$inSelect` takes a query, an array, or a ``sql`…` `` statement; a plain SQL string is refused.
- Tests fake the query layer with `vi.mock("<path>/src/config/db", …)` (see `test/server/helpers/modelsWrapperFake.ts`) or spy on `config.withConnection`; `test/server/helpers/freshOracleAdapter.ts` gives a test a fresh Mira instance over a stubbed `createPool`.

Full API: the package README (`node_modules/@paunlagui/mira/README.md`).

### Mira 4.1.0 — what changed for CATHERINE code

The backend is on `@paunlagui/mira` `^4.1.0`. In 4.1, queries that used to return wrong rows without an error now throw a `TypeError` before any SQL is sent. Rules for new and changed queries:

- **No ordering comparison with `null`.** `$gt`, `$gte`, `$lt`, `$lte` with `null`, or `$between` / `$notBetween` with a `null` bound, throw. Test for null with `$eq: null` / `$ne: null` or `$exists`. Check any comparison whose value can come in as `null`.
- **`$options` needs a `$regex` beside it.** `{ A: { $options: "i" } }` alone throws. Write `{ A: { $regex: "…", $options: "i" } }`.
- **A `$subquery` must be compared.** `{ A: { $subquery: … } }` alone throws. Write `{ A: { $gt: { $subquery: … } } }` (or `$eq`, `$in`, …).
- **Field-level `$not` works.** `{ AGE: { $not: { $gt: 30 } } }` builds `NOT (…)`. As with `$ne`, a row whose column is NULL does not match. `$not` on a JSON path is still refused.
- **`$having` values are operator objects.** `{ $having: { total: 5 } }` throws. Write `{ $having: { total: { $eq: 5 } } }`.
- **Pipeline conditions must be real conditions.** In `$cond.if`, a `$switch` case, a `$matchRecognize` define or a recursive `while`, a string, `false`, a number, `[]`, `{}` or a missing `if` throws (it used to match every row). Write `{ COL: value }`, `{ COL: { $op: value } }` or `{ $op: ["$COL", value] }`. `true` still means "always".
- **Recursive CTE anchors may be projected.** `withRecursiveCTE` accepts an anchor with `.project()`. The CTE carries only the projected columns plus `LVL`. `$prior.X`, `.sort()`, a `joinOn` parent column and a `set` column must name a carried column (or `LVL`).
- **The typed API is stricter.** A column value of the wrong primitive type (`{ NAME: 5 }`, `{ SALARY: "abc" }`) no longer compiles. Fix the value; cast only where the mismatch is intended.
- **Thick `stats()` counts are estimates.** `connectionsInUse` is exact (Mira's tally); `connectionsOpen` is max(inUse, poolMin) and `countsApproximate: true` is set. `src/config/adapters/oracle.ts` forwards the flag; `MetricsStore.recordPoolStats` then computes `poolUtilization = inUse / poolMax` (Thin: `inUse / open`, unchanged) and the snapshot / cluster merge carry `countsApproximate: true`. Never alert or chart on a Thick `connectionsOpen`; use `connectionsInUse`, `poolMax`, `queueLength`.

Search patterns and before/after tables: [MIGRATION-4.1](https://github.com/Jm-Paunlagui/Mira/blob/main/docs/MIGRATION-4.1.md) (also `node_modules/@paunlagui/mira/docs/MIGRATION-4.1.md`).

---

## SQL (`Backend/sql/`)

| File | Use |
| --- | --- |
| `01_schema.sql` | Fresh install. Section 0 drops, then creates: 1 `T_USERS_DEV`, 2 `T_ADMINS_DEV` (ROLE CHECK `SUPER_ADMIN`/`ADMIN`/`USER`, `EMAIL`, `CAN_RECEIVE_SRV_*`, `SYSSIGNATURE`, `IX_ADMINS_ACTIVE` on `IS_ACTIVE`), 3 `T_AUDIT_LOGS_DEV`, 4 `T_SERVER_ALERT_LOG_DEV`, 5 `T_SERVER_ALERT_ACK_DEV`, 6 `T_AUTH_REFRESH_TOKEN_DEV`, 7 `T_SERVER_BACKUP_TOKEN_CONSUMED_DEV`, 8 `T_SERVER_BACKUP_DELETE_VOTE_DEV`, 9 `T_SYSTEM_CONFIG_DEV` |
| `02_seed_demo.sql` | Optional demo rows |
| `03_alter_admins_notification_columns.sql` | Existing DB: adds the admin notification columns |
| `04_platform_tables.sql` | Existing DB: additively creates the section 6-9 tables |

Seed template accounts with `bun run db:seed:template`. Models use explicit projections, so apply SQL **before** deploying code that reads new columns (otherwise `ORA-00904`). Details in `sql/README.md`.

## AdminModel (`src/models/admin.model.ts`)

| Method | Purpose |
| --- | --- |
| `findByUsername`, `findById`, `findByUsernames`, `findAll`, `existsByUsername` | Lookups |
| `search(q, limit)` | Live search for the admin-management picker |
| `countActiveByRole(role, excludeUsername = null)` | `null` omits the exclusion predicate |
| `withLastSuperAdminGuard(excludeId, fn)` | `SELECT ... FOR UPDATE` on active SUPER_ADMINs; throws 409 `LAST_ACTIVE_SUPER_ADMIN` |
| `findServerNotifyRecipients`, `getNamesByIds` | Notification recipients, display names |
| `insertAdmin`, `setNotifyFlags`, `setEmail`, `updateCredentials`, `updateRole`, `setActive`, `deleteAdmin` | Writes (`_set` is the shared private updater) |

## Deploy (`Backend/deploy/`)

| Path | What |
| --- | --- |
| `winsw/catherine-backend-service.xml` | Service id `catherine-backend`, executable `%BASE%\catherine-backend.exe`, `stoptimeout` 1860 s, preshutdown enabled |
| `winsw/install-service.ps1` / `uninstall-service.ps1` / `check-shutdown-readiness.ps1` | Install (default ExeName `catherine-backend.exe`), remove, verify |
| `systemd/catherine-backend.service` | `User=catherine`, `ExecStart=/usr/local/bin/bun server.ts`, `TimeoutStopSec=1860` |
| `DEPLOYMENT_RUNBOOK.md`, `DEPLOYMENT_CHECKLIST.md`, `RESTART_VERIFICATION.md` | Operator procedures |

`SHUTDOWN_FORCED_EXIT_MS` (max 1834000) must stay below the service stop timeout.

---

## Money — Representation, Schema, and Accounting Rules

CATHERINE ships an **exact-decimal money capability**, not a money *feature*
(no balance ledger, no transactions route, no finance nav group). The rules below are
**booking rules, not engineering preferences** — each has an audit consequence
if broken. The worked reference lives at the `/about/money` page; this section is
the enforced contract for backend code.

### Value type — `src/utils/money.ts`

- Money is the `Money` value type: a `BigInt` coefficient plus an integer scale.
  **Never** hold a monetary amount in a JS `number`, `parseFloat`, or `FLOAT`.
- `Money.from(value)` accepts a **string** (canonical `-123.4500`) or a **BigInt**
  (whole units). It **rejects a JS `number`** — a `number` is already rounded to
  a double, so accepting one would launder a rounding error into the ledger.
- `STORAGE_SCALE = 4`. `MAX_INTEGER_DIGITS = 15` (matches `NUMBER(19,4)`).
- `toStorage()` returns a fixed-scale-4 string and **throws 400 if the value
  carries more than 4 non-zero decimals**. This is the input-discipline gate.
- `toJSON()` === `toStorage()`, so money **serialises as a string, never a
  number**, over the wire and into signed payloads.

### `allocate()` vs `divide()` — posted vs derived (§3.7.1)

| Operation | Output is | Residue rule |
|---|---|---|
| `allocate(weights)` | **posted** — money owed to a party | Largest-remainder. Parts sum to the total **exactly**. Always succeeds, always balances. |
| `divide(d, { precision })` | **derived** — a unit cost, rate, or display figure | `precision` is **required**; returns `{ quotient, remainder }`. Nothing posted, so nothing owed. |

- `allocate()` distributes at `STORAGE_SCALE` (4), never at the source value's
  scale, and uses a **deterministic tie-break** (remainder DESC, then original
  index ASC). Callers must tie-break on a **stable business key (ID ascending)**,
  never on array position, so a re-run of a period report is byte-identical
  (§3.7.2). Assert shuffle-invariance in property tests.
- Never absorb allocation residue into a rounding-difference / CTA equity account
  — that instrument is for translation on consolidation, not apportionment.
- `Money.assertBalanced(parts, total, label)` guards every split.

### Column contract (§3.2, §3.7.3) — two column classes, not one

| Class | Type | Rule |
|---|---|---|
| **Posted amount** | `NUMBER(19,4)` | Input above 4 decimals rejected with 400 (`toStorage()`). |
| **Rate / unit price** | `NUMBER(19,8)` | Higher scale permitted; a rate is **never itself a posting** — do not pass it through `toStorage()`. |

- Every money column is `NUMBER(19,4)`. **Never** bare `NUMBER`, `FLOAT`, or a
  raw scaled-integer column.
- **No `CURRENCY` column on money tables.** The base currency is a system fact in
  config (`MONEY_BASE_CURRENCY`), never a column on a transaction row. Only the
  3-letter ISO 4217 code is ever persisted; symbols are presentation-only.
- Add `CHECK` constraints for non-negative balances and for split invariants
  wherever a total decomposes into parts.
- **Bind money as its fixed-scale string** through `parseUpdate`, so the value
  never round-trips through a JS double on the way to a `NUMBER(19,4)` column.
- Mira installs a driver-wide `fetchTypeHandler` that returns any
  `NUMBER` with **scale > 0 as a string** (rule 3b). Scale-0 columns (IDs,
  counts) stay numbers. Blast radius is zero until a scaled column exists.
- Mira's `convertTypes` is **FENCED**: it converts only
  pure-integer strings (and only when `Number.isSafeInteger`). Any decimal or
  exponent is left as a string. **Do not apply it to money or rate values.**

### Transaction discipline (§3.6)

- Every multi-row money mutation runs inside
  `new Transaction(db).withTransaction(async (session) => { ... })`.
- Use **named savepoints** for partial rollback in batch credit paths.
- Every write goes through `parseUpdate` bind variables — **no interpolation**.
  The one documented exception remains `PIVOT IN (...)`.

### Ledger integrity — signed fields (§3.4)

- `src/utils/integrity/signedFields.ts` — one `makeSignedFields({ domain, fields,
  moneyFields })` factory produces **one** projection used by both signer and
  verifier. A downstream app's projection once drifted into four copies; that drift made
  legitimately corrected rows read TAMPERED forever. There must be exactly one
  builder.
- **Money fields are canonicalised** (`canonicalMoney` → `Money.toStorage()`,
  fixed scale 4, explicit trailing zeros) *before* they reach
  `CryptoVault.buildPayload`. Otherwise `1500`, `1500.00`, `"1500.5000"` and
  `1500.5` produce four different digests and a row signed from a string can
  never verify against a value read back as a number.

### Accounting rules (§3.7)

- **Ledgers are append-only (§3.7.4).** A posted row is never `UPDATE`d. A mistake
  is corrected with a **reversing entry** (equal-and-opposite) plus the correct
  one, leaving both visible. Row hashes are defence in depth, not the primary
  control — append-only removes the opportunity to tamper in the first place.
- **Rate rows are append-only too (§3.7.9).** A rate is never `UPDATE`d; a
  correction closes the current window and opens a new one, so converting a
  historical row reproduces the same figure forever.
- **Single-entry is a documented limitation (§3.7.5).** The demo ledger records
  `DIRECTION` + `AMOUNT`. It yields a correct balance but cannot produce a trial
  balance or detect a missing counter-posting. Double-entry would add paired
  postings summing to zero, enforced by a `CHECK` or a transaction-level assert.
- **Period close / cut-off (§3.7.6).** No period model ships, but the rule stands:
  once a period closes, no posting may land inside it. Retro-posting into a
  closed period is the most common money-system defect and is invisible until
  reconciliation.
- **Segregation of duties (§3.7.8).** Any money-moving route should support
  maker/checker via `AuthMiddleware.requireAccess(predicate)` — the initiator is
  not the approver.
- **Rate sourcing (§3.7.9).** Ship the table shape, the service, and a documented
  adapter interface. **Do not ship a provider integration** (YAGNI + auditability:
  a rate must record who set it, when, from what source, over what window).
- **Base-currency change is a prospective epoch (§3.7.10).** Under IAS 21 a change
  in functional currency is applied prospectively — never restate history. The
  base currency is a **time-keyed epoch** (`CURRENCY_CODE` + `EFFECTIVE_FROM`); a
  money row is interpreted using the base in force at its own `CREATED_AT`. A
  change **appends a new epoch**; it never edits an existing one. `bootGuard`
  refuses an **in-place** change to the current epoch's currency once ledger rows
  exist under it (armed only when `MONEY_LEDGER_TABLES` is set), and requires a
  new epoch instead. No migration script ships — under prospective treatment there
  is nothing to migrate.

### Retention (§3.7.7)

Money records carry statutory retention independent of application need:
**Philippine BIR (RR 17-2013) — 10 years; SOX — 7 years.** Set retention
deliberately; do not inherit a default.

### Excel / export (§3.3)

- `excelFormat.ts` `moneyFmtFor(currencyCode)` builds one number format per
  currency from the registry (symbol + display scale), negatives in red so a
  credit is never misread as a debit.
- `exportCurrencyBasis(...)` stamps every workbook with the currency and the
  **conversion basis** (base, target, rates as-of date). An exported figure with
  no stated basis is not auditable.

---

## Bun Runtime and Compiled Exe

Bun is the runtime, package manager and test runner (`engines.bun`, `packageManager`). `bun server.ts` runs the API; `bun run test` runs Vitest under Bun (`bun --bun vitest`). Never `bun test` — that is Bun's own runner and skips Vitest.

Compile into a standalone Windows executable with `bun build --compile` (`scripts/build.ts`):

```bash
bun run build        # dist/catherine-backend.exe (bun-windows-x64; cross-compiles from macOS/Linux)
bun run build:host   # dist/catherine-backend for this machine — smoke-test a build locally
```

Compiled-exe rules:

1. **Never read a file relative to `__dirname`.** `bun build --compile` bakes the BUILD machine's absolute `__dirname` into the binary, so on the server it points at nothing. Resolve every on-disk path through `src/utils/runtimePaths.ts` (`APP_ROOT` = exe folder when compiled, Backend folder otherwise; `appPath(...)`).
2. `scripts/build.ts` stages beside the exe: `src/utils/email-templates/`, `src/generated/`, `dev-docs/`, `certs/`, `data/`, `node_modules/oracledb/build/Release/` (Thick binary) and `prebuilds/<platform-arch>/` (argon2). It requires the three source folders and a non-empty docs corpus; empty `certs/` or `data/` are allowed. The build replaces `dist/` and excludes the machine-specific `data/server-run.json` and temporary marker files. `.env` is not copied. Treat staged certs and data as sensitive; do not overwrite server runtime data when deploying.
3. The source map is embedded (`--sourcemap=inline`) so log call-sites read `src/...:line`, not `root/catherine-backend:line`.
4. `Intl` output differs between engines (JavaScriptCore writes "Nov 3, 2026 at 2:32 PM"; V8 "Nov 3, 2026, 2:32 PM"). Never use `dateStyle`/`timeStyle` for text that tests or emails depend on — use `formatUtcStamp` or `formatToParts`.
5. `src/utils/consoleManager.ts` sets the process title for the exe window.
6. Clustering shares the port through SO_REUSEPORT: verified on macOS, load-balanced on Linux, not verified on Windows — keep `ENABLE_CLUSTERING=false` on a Windows host until it is.

---

## TypeScript

`server.ts`, every file under `src/` and every CLI tool under `scripts/` are TypeScript ES modules (`import`/`export`), type-checked under `strict`. Bun runs them directly; `tsc` only type-checks (`noEmit`). `test/` is TypeScript too (`tsconfig.test.json`), and many suites still load `src` with `require()`. A script that reads `.env` imports `src/config/bootEnv.ts` first (rule 7); `__dirname` is `import.meta.dir` and the run-as-main check is `import.meta.main`.

```bash
bun run typecheck   # tsc -p . — must stay at zero errors
bun run lint        # .ts files go through typescript-eslint (eslint.config.ts BLOCK 1b)
```

Rules:

1. **No `// @ts-nocheck`; minimize `any`.** Type new code precisely. `any` is allowed only where a value genuinely has no knowable type (e.g. the Mongo-style filter operands in the Oracle wrapper); say why in a comment. For data whose shape is not known yet (IPC messages, parsed JSON, `req.query`, thrown values) use `unknown` and narrow it with a type guard; see `utils/cluster/ipcSchemas.ts` (`isPlainObject`, `isBoundedString`) and `utils/http/queryString.ts`. `any` that remains is debt from the JavaScript (`grep -rnE ':\s*any\b|Record<string, any>' src server.ts`); replace it when you touch that code.
2. **Casts carry a reason.** `x as T` and `x!` are allowed only where the code already guarantees the type, with a comment saying how (e.g. `zip.file(name)! // name came from zip.files`). `as unknown as T` is not allowed.
3. **Express:** `req.user` is optional (public routes have none); on authenticated routes call `requireAuthUser(req)` (`utils/auth/requireAuthUser.ts`). A named `:param` is read as `req.params.id as string`. Read `req.query` values through `queryString()`. App-specific `Request` fields are declared in `src/types/express.d.ts`.
4. **Database rows:** the wrapper's `toArray<T>()` / `next<T>()` / `findOne<T>()` are generic; a model declares its row interface (e.g. `SystemConfigRow`, `BackupVoteRow`) and gets it without a cast. Oracle `DATE`/`TIMESTAMP` columns arrive as `Date`.
5. **Class fields** that a constructor or method assigns are declared with `declare field: T;`. A bare `field: T;` is emitted as a real field and resets, after `super()`, a value a base constructor set.
6. **Lazy `require()`** (cycle breakers, branch-only loads in `server.ts`) is written `(require("./x") as typeof import("./x"))` so the module keeps its types; a bare `require()` is `any`. This is why `@typescript-eslint/no-require-imports` stays off.
7. **Imports run before the module body.** A side effect another module depends on at load time goes in its own side-effect module imported first, never in the importer's body: `server.ts` imports `src/config/bootEnv.ts` (thread pool, `.env`, `TZ`) then `src/config/bootSecrets.ts` (boot guard) before anything else, and `app.ts` imports `src/config/cacheStores.ts` above the routes. No top-level `return` (ESM forbids it; the worker boot is `bootWorker()` for that reason).
8. **Export shape.** A CommonJS caller's `require()` of a module with `export default X` returns `{ default: X }`, so scripts and tests write `require("../src/...").default`. A named export cannot be replaced by `vi.spyOn` or by assignment, so anything a test stubs is exported as an object (default export) whose properties can be swapped: see `models/demo/demoStore.ts` and the default export of `config/database.ts`.
9. `typescript` is pinned to `~6.0`: typescript-eslint needs TypeScript's JS API (`<6.1`), which TypeScript 7 (the native compiler) does not ship. Move to 7 when typescript-eslint supports it.
10. A source path in code or docs names the `.ts` file (`src/utils/logger.ts`). The logger skips its own stack frames by matching `logger.[jt]s`; keep that match extension-agnostic.

---

## Gotchas

- Always use `catchAsync` around async controller functions — missing it crashes on unhandled rejections
- `cors()` origin patterns in `CorsMiddleware.ts` — add project-specific origins to `CORS_ORIGINS` env var
- Rate limiter per-IP by default — create `new RateLimiterMiddleware({ max: 5 })` for strict routes; pass `maxKeys`, and `onStoreFull: "closed"` if the route guards a credential
- Never set `TRUST_PROXY=true` — it is refused; use the proxy hop count
- A deployed `.env` that still says `BODY_LIMIT=10mb` keeps 10 MB; change it to `100kb` and raise single routes in `constants/bodyLimits.ts`
- Cache stores registered once at startup via `registry.registerAll({...})` — resolving unregistered name throws immediately
- Always build cache keys with `CacheKeyBuilder` — never concatenate strings manually; parameters sorted alphabetically so call-site order never matters
- `CacheMiddleware.read()` only caches 2xx JSON responses; errors never stored
- Invalidation runs in `setImmediate` (fire-and-forget) so never blocks response
- Use `store.delByPattern(prefix)` for broad invalidation; `store.del(exactKey)` for surgical precision
- Log files organized as `logs/YYYY/MM/DD/level.log` — rotate daily, never truncate mid-message
- `LOG_MAX_SAFESTR_LENGTH` defaults to `Infinity` — only set if disk-space issues in specific environment
- `PASSWORD_HASH_MODE=plain` **only** for local development — always `bcrypt` in production

---

## Cache System

Cache subsystem lives in `src/middleware/cache/`. **Domain-agnostic** — ships zero inventory or project-specific logic, ports cleanly to any project on this template.

### File Map

```
src/middleware/cache/
├── index.ts           # Barrel — import everything from here
├── CacheStore.ts      # Low-level NodeCache wrapper (get/set/del/flush/getOrSet)
├── CacheRegistry.ts   # Singleton registry: register → resolve → statsAll
├── CacheKeyBuilder.ts # Fluent, deterministic key construction
└── CacheMiddleware.ts # Express middleware factory (read / invalidate / invalidateWhere)
```

### Four Building Blocks

| Class             | Responsibility                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `CacheStore`      | Wraps one NodeCache instance. Emits structured log lines on every operation. Exposes `getOrSet()` for service-layer read-through. |
| `CacheRegistry`   | Singleton that owns all `CacheStore` instances. Only place where stores are created.                                              |
| `CacheKeyBuilder` | Fluent builder that sorts parameters alphabetically and auto-hashes keys > 200 chars.                                             |
| `CacheMiddleware` | Express middleware factory. `read()` = cache-aside. `invalidate()` = post-response cleanup.                                       |

---

## OPTISv2 Reference Analysis

OPTISv2 backend at `D:\Web\OPTISv2\OPITS-BE` used as reference for advanced patterns. Key features borrowed:

| Feature                                                                  | Status                                       |
| ------------------------------------------------------------------------ | -------------------------------------------- |
| Dual DB pool + PoolHealthMonitor (30s, 3-strike)                         | ✅ Implemented                               |
| Exponential backoff on pool init (3 retries)                             | ✅ Implemented                               |
| Security filter (scanner/traversal blocking)                             | ✅ Implemented                               |
| Machine identifier in logs (hostname + IP)                               | ✅ Implemented                               |
| Request ID middleware (Snowflake, `X-Request-ID`)                        | ✅ Implemented                               |
| Response time tracking + slow detection                                  | ✅ Implemented                               |
| Clustering support (master/worker, configurable)                         | ✅ Implemented                               |
| Advanced CORS (VPN, WFH, corporate, local)                               | ✅ Implemented                               |
| Console manager (process title, ASCII art, daily clear)                  | ✅ Implemented                               |
| Cache system (domain-agnostic, OOP, registry + key-builder + middleware) | ✅ Implemented in `src/middleware/cache/`    |
| Object pooling for high-frequency DB ops                                 | ⬜ Optional, add if profiling indicates need |
| Graceful batch processing (partial success)                              | ✅ Via `withBatchConnection`                 |

---

## What NOT to Change

- `oracle-mongo-wrapper` query optimizer (Oracle hints) — not needed at this level
- Overall CTE-chaining approach of the aggregation pipeline — it works (now inside the external `@paunlagui/mira` package, not this repo)
- `withConnection` / `withTransaction` / `withBatchConnection` API surface — stable

---

---

# Testing Guide — Server Quality Assurance

> **Persona:** Senior software developer. Tests are first-class deliverables. Every feature shipped without test is bug waiting for production.

---

## Testing standard

The backend suite is a **6-category matrix**: unit, integration, performance, chaos, security, reliability.

- New or changed behaviour is tested in **every category that applies** to it, not only unit.
- Tests must reach the coverage required for the system's architecture and runtime, as modelled in `src/constants/architectureModel.ts` and `src/constants/runtimeModel.ts` (validated by `src/utils/systemMap.ts`). Adding a node, flow or route to a model means adding its tests.
- The coverage gate is `coverage.thresholds` in `vitest.config.mts` (branches 85, lines 80, functions 85, statements 80). Never lower it.
- Current state (2026-11-23, `bun run test:coverage`): 4874 tests in 262 files pass and the gate **passes** on all four metrics (statements 96.81%, branches 94.70%, functions 94.88%, lines 97.12%). `vitest.requireToImport.mts` (tests only) routes relative `require()` in both tests and src through Vite, so every module is instrumented and tests, setup and src share one module instance; no test opts out. To load a fresh copy of a module, use `vi.resetModules()` + `await import()` (or a `?fresh=N` query import, see `test/server/helpers/freshOracleAdapter.ts`), never `require.cache`. Keep new work above the thresholds.
- Chaos tests live in `test/server/chaos/` as `*.chaos.test.ts` (`bun run test:chaos`).
- Per-category counts, the architecture/runtime coverage map and the prioritised gaps are in `plans/test-coverage-gap-report.md`.

---

## Test Directory Structure

Baseline at the 2026-10-28 re-sync (user-reported, not re-run here): **77 test files / 1254 tests** green; lint clean; build OK. The tree below is the core layout — list the folder for the full set (it also has `test/unit/` for money/FX/idempotency, `test/encryption/`, `integration/{admin-management,audit-log,client,metrics,health}/`, `security/admin-management-auth.test.ts` and `auth/change-password.test.ts`).

```
test/server/
├── setup.ts                        # Global test setup: env loading, DB teardown helpers
├── helpers/
│   ├── request.ts                  # Supertest app factory (creates a fresh app per suite)
│   ├── auth.ts                     # JWT token factory (sign tokens for any permission level)
│   ├── db.ts                       # Seed/teardown helpers for Oracle scratch tables
│   └── fixtures/
│       ├── users.fixture.ts        # Standard user payloads
│       └── responses.fixture.ts    # Expected response shapes
│
├── unit/                           # Pure function / class tests — no DB, no HTTP
│   ├── middleware/
│   │   ├── rateLimiter.test.ts
│   │   ├── ipFilter.test.ts
│   │   ├── cors.test.ts
│   │   ├── csrf.test.ts
│   │   ├── securityFilter.test.ts
│   │   └── securityFilter.bodyless.test.ts   # GET/HEAD body guard (CVE-2026-123864)
│   ├── utils/
│   │   ├── catchAsync.test.ts
│   │   ├── logger.test.ts
│   │   └── cacheKeyBuilder.test.ts
│   └── constants/
│       ├── filterParser.test.ts
│       └── updateParser.test.ts
│
├── integration/                    # HTTP-level tests against a real Express app instance
│   ├── auth/
│   │   ├── login.test.ts
│   │   ├── register.test.ts
│   │   ├── refresh.test.ts
│   │   └── logout.test.ts
│   ├── health.test.ts
│   ├── csrf.test.ts
│   └── error-handling.test.ts
│
├── security/                       # Adversarial tests — what should be rejected
│   ├── injection.test.ts           # SQLi, path traversal, XSS payloads
│   ├── auth-bypass.test.ts         # Missing / forged / expired tokens
│   ├── rate-limit.test.ts          # Flood attack simulation
│   ├── cors.test.ts                # Disallowed origins
│   ├── csrf.test.ts                # Missing / replayed tokens
│   ├── headers.test.ts             # Helmet header presence and values
│   └── securityFilter.bodylessMethods.security.test.ts  # raw-socket GET/HEAD-with-body refusal (CVE-2026-123864)
│
├── performance/                    # Timing and throughput assertions
│   ├── response-time.test.ts       # P95 latency under normal load
│   ├── concurrent.test.ts          # Parallel request correctness
│   └── pool.test.ts                # DB pool exhaustion and recovery
│
└── reliability/                    # Fault-tolerance and recovery tests
    ├── graceful-shutdown.test.ts
    ├── db-reconnect.test.ts
    └── unhandled-errors.test.ts
```

---

## Test Stack

```
vitest             — test runner (devDependency)
@vitest/coverage-v8 — V8 coverage provider
supertest          — HTTP integration testing against the Express app
expect (built-in)  — assertions (Vitest's Jest-compatible expect; replaces chai)
vi (built-in)      — spies, stubs, fakes (replaces sinon)
```

`describe`, `it`, `expect`, `vi`, and the `beforeAll`/`afterAll`/`beforeEach`/`afterEach`
hooks are injected globally via `globals: true` in `vitest.config.mts` — no per-file imports.

Install (all dev-only):

```bash
bun add -d vitest @vitest/coverage-v8 supertest
```

The runner is configured by `vitest.config.mts` at the Backend root:

- `pool: "forks"`, `fileParallelism: false` — each test file runs in its own child
  process, sequentially, because the suite mutates shared in-memory middleware state.
- `setupFiles: ["./test/server/setup.ts"]` — sets `process.env.*` and stubs
  `AuditLogService.insertAsync` before any module loads (see Test Setup below).
- `include: ["test/**/*.test.ts"]`; excludes `test/encryption/cryptosuite.test.ts`
  (custom async runner).
- Coverage thresholds: branches 85, lines 80, functions 85, statements 80.

---

## Running Tests

```bash
# All tests
bun run test                # → vitest run

# Watch mode / interactive UI
bun run test:watch          # → vitest
bun run test:ui             # → vitest --ui

# Coverage (v8)
bun run test:coverage       # → vitest run --coverage

# Category by category
bun run test:unit           # → vitest run test/server/unit
bun run test:integration    # → vitest run test/server/integration
bun run test:security       # → vitest run test/server/security
bun run test:performance    # → vitest run test/server/performance
bun run test:reliability    # → vitest run test/server/reliability (test:resilience is an alias)
bun run test:chaos          # → vitest run test/server/chaos
bun run test:purge          # → purge / restore / backup / adminRevoke suites by name filter
bun run test:metrics        # → metrics store, route label and metrics integration suites
bun run test:money          # → test/unit money, FX, signed-field and boot-guard suites
```

`test:unit` runs both `test/server/unit` and `test/unit`.

The `package.json` scripts:

```json
"scripts": {
  "test":             "vitest run",
  "test:watch":       "vitest",
  "test:coverage":    "vitest run --coverage",
  "test:ui":          "vitest --ui",
  "test:unit":        "vitest run test/server/unit test/unit",
  "test:integration": "vitest run test/server/integration",
  "test:security":    "vitest run test/server/security",
  "test:performance": "vitest run test/server/performance",
  "test:reliability": "vitest run test/server/reliability",
  "test:chaos":       "vitest run test/server/chaos"
}
```

---

## Test Setup

Two `setupFiles` run before every test file, in this order:

`test/server/setupEnv.ts` imports nothing from `src/` and sets `process.env.*`:
NODE_ENV=test, TZ=`APP_TZ || Asia/Manila`, JWT/CSRF/COOKIE secrets, IP filter and
clustering off, unlimited rate limit, and a fake Oracle DSN. It is a separate file
because `vitest.requireToImport.mts` hoists a setup file's `require()` of `src` above
its body. Env set in that body would reach `src/config/database.ts` too late, and
under Bun (which loads `Backend/.env` into every fork) the tests would log in to
the developer's real schema. All other `.env` values (SMTP, `LOG_*`) reach the tests
on purpose.

`test/server/setup.ts`:

- Patches supertest to connect to `[::1]` when the server bound `::`. Its default
  `127.0.0.1` can be shadowed on macOS by another app (VS Code, Docker) listening on
  `127.0.0.1` on the same ephemeral port, which caused random empty-body 404/401s.
  A hand-made server binds `127.0.0.1` explicitly (`listen(0, "127.0.0.1")`).
- In a global `beforeAll`, stubs `AuditLogService.insertAsync` with
  `vi.spyOn(...).mockResolvedValue(undefined)` so the fire-and-forget audit write
  after every response never tries to acquire a real Oracle connection (which would
  starve the event loop and time out subsequent requests). `afterAll` calls
  `vi.restoreAllMocks()`.

Suites that test `AuditLogService` directly layer their own `vi.spyOn` on top; the
inner mock wins while their block is active, then restores to this outer stub.

---

## 1. Unit Tests

Unit tests verify individual classes and pure functions in complete isolation. No network, no DB, no filesystem. Fast — entire suite under 5 seconds.

### Rules

- Every middleware class gets own unit test file.
- Stub `req`, `res`, `next` manually — no supertest here.
- Never read from `.env` in unit tests — all configuration passed via constructor options.
- Test unhappy path first, then happy path.

### Example — RateLimiterMiddleware

```js
// test/unit/middleware/rateLimiter.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const {
    RateLimiterMiddleware,
} = require("../../../src/middleware/security/RateLimiterMiddleware");

function mockReq(ip = "127.0.0.1", path = "/api/v1/users") {
    return { ip, path, method: "GET", headers: {}, route: null };
}

function mockRes() {
    const headers = {};
    return {
        headersSent: false,
        setHeader(k, v) {
            headers[k] = v;
        },
        getHeader(k) {
            return headers[k];
        },
        status(code) {
            this._status = code;
            return this;
        },
        json(body) {
            this._body = body;
            return this;
        },
        _headers: headers,
    };
}

describe("RateLimiterMiddleware", function () {
    describe("constructor validation", function () {
        it("throws RangeError when max <= 0", function () {
            expect(() => new RateLimiterMiddleware({ max: 0 })).toThrow(
                RangeError,
            );
            expect(() => new RateLimiterMiddleware({ max: -1 })).toThrow(
                RangeError,
            );
        });

        it("throws RangeError when windowMs <= 0", function () {
            expect(
                () => new RateLimiterMiddleware({ max: 10, windowMs: 0 }),
            ).toThrow(RangeError);
        });

        it("initializes with valid options", function () {
            expect(
                () => new RateLimiterMiddleware({ max: 10, windowMs: 60000 }),
            ).not.toThrow();
        });
    });

    describe("handle()", function () {
        it("calls next() when under the limit", function (done) {
            const limiter = new RateLimiterMiddleware({
                max: 5,
                windowMs: 60000,
            });
            const req = mockReq();
            const res = mockRes();
            limiter.handle(req, res, done);
        });

        it("responds 429 after exceeding max requests", function (done) {
            const limiter = new RateLimiterMiddleware({
                max: 2,
                windowMs: 60000,
            });
            const req = mockReq("10.0.0.1");
            const res = mockRes();
            const noop = () => {};

            limiter.handle(req, mockRes(), noop);
            limiter.handle(req, mockRes(), noop);

            limiter.handle(req, res, () => {
                done(
                    new Error(
                        "next() should not be called when limit is exceeded",
                    ),
                );
            });

            setTimeout(() => {
                expect(res._status).toBe(429);
                expect(res._body.status).toBe("error");
                done();
            }, 10);
        });

        it("sets RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset headers", function (done) {
            const limiter = new RateLimiterMiddleware({
                max: 100,
                windowMs: 60000,
            });
            const res = mockRes();
            limiter.handle(mockReq(), res, () => {
                expect(res._headers).toHaveProperty("RateLimit-Limit");
                expect(res._headers).toHaveProperty("RateLimit-Remaining");
                expect(res._headers).toHaveProperty("RateLimit-Reset");
                done();
            });
        });

        it("bypasses OPTIONS requests", function (done) {
            const limiter = new RateLimiterMiddleware({
                max: 1,
                windowMs: 60000,
            });
            const req = { ...mockReq(), method: "OPTIONS" };
            limiter.handle(req, mockRes(), done);
            limiter.handle(req, mockRes(), done); // second call must also pass
        });

        it("clears a specific key with clearKey()", function (done) {
            const limiter = new RateLimiterMiddleware({
                max: 1,
                windowMs: 60000,
            });
            const req = mockReq("192.168.1.5");
            limiter.handle(req, mockRes(), () => {}); // exhaust
            limiter.clearKey("rl:ip:192.168.1.5");

            // Should pass after clear
            limiter.handle(req, mockRes(), done);
        });
    });

    describe("getStats()", function () {
        it("returns a NodeCache stats object", function () {
            const limiter = new RateLimiterMiddleware({
                max: 10,
                windowMs: 60000,
            });
            const stats = limiter.getStats();
            expect(stats).toBeTypeOf("object");
            expect(stats).toHaveProperty("hits");
            expect(stats).toHaveProperty("misses");
        });
    });
});
```

### Example — IpFilterMiddleware

```js
// test/unit/middleware/ipFilter.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const {
    IpFilterMiddleware,
} = require("../../../src/middleware/security/IpFilterMiddleware");

describe("IpFilterMiddleware", function () {
    describe("when disabled", function () {
        it("always calls next()", function (done) {
            const filter = new IpFilterMiddleware({ enabled: false });
            filter.handle({ ip: "1.2.3.4", path: "/" }, {}, done);
        });
    });

    describe("when enabled", function () {
        it("allows an exact IP on the allowlist", function (done) {
            const filter = new IpFilterMiddleware({
                enabled: true,
                allowedIps: ["192.168.1.10"],
            });
            filter.handle({ ip: "192.168.1.10", path: "/" }, {}, done);
        });

        it("blocks an IP not on the allowlist", function (done) {
            const filter = new IpFilterMiddleware({
                enabled: true,
                allowedIps: ["192.168.1.10"],
            });
            const res = {
                status(c) {
                    this._status = c;
                    return this;
                },
                json(b) {
                    this._body = b;
                    done();
                },
            };
            filter.handle({ ip: "10.0.0.5", path: "/api" }, res, () => {
                done(new Error("should have been blocked"));
            });
        });

        it("allows an IP within a CIDR range", function (done) {
            const filter = new IpFilterMiddleware({
                enabled: true,
                allowedIps: ["10.0.0.0/24"],
            });
            filter.handle({ ip: "10.0.0.99", path: "/" }, {}, done);
        });

        it("blocks an IP outside the CIDR range", function (done) {
            const filter = new IpFilterMiddleware({
                enabled: true,
                allowedIps: ["10.0.0.0/24"],
            });
            const res = {
                status(c) {
                    this._status = c;
                    return this;
                },
                json() {
                    done();
                },
            };
            filter.handle({ ip: "10.0.1.1", path: "/api" }, res, () => {
                done(new Error("should have been blocked"));
            });
        });
    });

    describe("static helpers", function () {
        it("ipInCidr correctly classifies IPs", function () {
            expect(
                IpFilterMiddleware.ipInCidr("192.168.1.5", "192.168.1.0/24"),
            ).toBe(true);
            expect(
                IpFilterMiddleware.ipInCidr("192.168.2.1", "192.168.1.0/24"),
            ).toBe(false);
        });

        it("extractClientIp strips ::ffff: IPv4-mapped prefix", function () {
            const req = { ip: "::ffff:10.0.0.1", socket: {} };
            expect(IpFilterMiddleware.extractClientIp(req)).toBe("10.0.0.1");
        });
    });
});
```

### Example — CacheKeyBuilder

```js
// test/unit/utils/cacheKeyBuilder.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const {
    CacheKeyBuilder,
} = require("../../../src/middleware/cache/CacheKeyBuilder");

describe("CacheKeyBuilder", function () {
    it("produces the same key regardless of parameter insertion order", function () {
        const k1 = CacheKeyBuilder.build("users", {
            division: "WH",
            year: 2025,
            month: 1,
        });
        const k2 = CacheKeyBuilder.build("users", {
            month: 1,
            year: 2025,
            division: "WH",
        });
        expect(k1).toBe(k2);
    });

    it('normalises null and undefined values to the string "null"', function () {
        const k = CacheKeyBuilder.build("users", {
            division: null,
            year: undefined,
        });
        expect(k).toContain("division=null");
        expect(k).toContain("year=null");
    });

    it("sorts array parameters before joining", function () {
        const k1 = CacheKeyBuilder.build("ids", { ids: [3, 1, 2] });
        const k2 = CacheKeyBuilder.build("ids", { ids: [2, 3, 1] });
        expect(k1).toBe(k2);
    });

    it("hashes keys longer than 200 characters", function () {
        const longParams = {};
        for (let i = 0; i < 30; i++) longParams[`param${i}`] = `value${i}`;
        const key = CacheKeyBuilder.build("prefix", longParams);
        expect(key.length).toBeLessThan(220); // hashed — never obscenely long
        expect(key).toContain("h=");
    });

    it("throws TypeError when prefix is empty", function () {
        expect(() => new CacheKeyBuilder("")).toThrow(TypeError);
        expect(() => new CacheKeyBuilder(null)).toThrow(TypeError);
    });

    it("fluent builder and static build() produce identical keys", function () {
        const fluent = CacheKeyBuilder.of("report")
            .param("year", 2025)
            .param("month", 3)
            .build();
        const stat = CacheKeyBuilder.build("report", { year: 2025, month: 3 });
        expect(fluent).toBe(stat);
    });
});
```

---

## 2. Integration Tests

Integration tests fire real HTTP requests against live Express app instance (created fresh per file via `supertest`). Test full middleware stack end-to-end: routing, validation, auth, response shape.

### Setup Helper

```js
// test/server/helpers/request.ts
"use strict";

const request = require("supertest");
const app = require("../../src/app");

/**
 * Returns a supertest agent bound to the app.
 * Creates the app once per import — do not call multiple times.
 */
module.exports = request(app);
```

```js
// test/server/helpers/auth.ts
"use strict";

const jwt = require("jsonwebtoken");
const {
    TOKEN_TYPES,
    TOKEN_ISSUER,
    TOKEN_AUDIENCES,
} = require("../../../src/constants/authTokens");

/** Claims AuthMiddleware requires on every access token (type/aud/iss). */
const ACCESS_CLAIMS = Object.freeze({
    type: TOKEN_TYPES.ACCESS,
    aud: TOKEN_AUDIENCES.ACCESS,
    iss: TOKEN_ISSUER,
});

function signToken(payload = {}, expiresIn = "1h") {
    return jwt.sign(
        { sub: "test-user", userLevel: 1, ...ACCESS_CLAIMS, ...payload },
        process.env.JWT_SECRET || "test-secret",
        { expiresIn },
    );
}

module.exports = { signToken, ACCESS_CLAIMS };
```

A token **without** `ACCESS_CLAIMS` is classified `legacy` and rejected with 440, so
every hand-rolled test token must spread them.

### Example — Health Route

```js
// test/integration/health.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

describe("GET /api/v1/health", function () {
    it('returns 200 with status "success"', async function () {
        const res = await agent.get("/api/v1/health");
        expect(res.status).toBe(200);
        expect(res.body.status).toBe("success");
    });

    it("response body includes uptime, timestamp, environment, and host", async function () {
        const res = await agent.get("/api/v1/health");
        const { data } = res.body;
        expect(data).toHaveProperty("uptime").that.is.a("number");
        expect(data).toHaveProperty("timestamp");
        expect(data).toHaveProperty("environment");
        expect(data).toHaveProperty("host");
    });

    it("responds in under 500ms", async function () {
        const start = Date.now();
        await agent.get("/api/v1/health");
        expect(Date.now() - start).toBeLessThan(500);
    });

    it("sets X-Request-ID header on every response", async function () {
        const res = await agent.get("/api/v1/health");
        expect(res.headers).toHaveProperty("x-request-id");
        expect(res.headers["x-request-id"]).toMatch(/^\d{13}-\d{4}-\d{4}$/);
    });
});
```

### Example — 404 and Error Shape

```js
// test/integration/error-handling.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

describe("Error Handling", function () {
    describe("404 — unknown routes", function () {
        it("GET unknown path returns 404 JSON with error shape", async function () {
            const res = await agent.get("/api/v1/does-not-exist");
            expect(res.status).toBe(404);
            expect(res.body.status).toBe("error");
            expect(res.body.code).toBe(404);
            expect(res.body.error).toHaveProperty("type", "NotFoundError");
        });

        it("POST unknown path returns 404 not 405", async function () {
            const res = await agent.post("/api/v1/does-not-exist").send({});
            expect(res.status).toBe(404);
        });
    });

    describe("global error shape contract", function () {
        it("every error response has status, code, message, error fields", async function () {
            const res = await agent.get("/api/v1/does-not-exist");
            // chai's `.to.have.all.keys(...)` → assert the exact key set in Vitest
            expect(Object.keys(res.body).sort()).toEqual(
                ["code", "error", "message", "status"], // sorted
            );
        });

        it("error.type is always a string", async function () {
            const res = await agent.get("/api/v1/does-not-exist");
            expect(res.body.error.type).toBeTypeOf("string");
        });
    });
});
```

---

## 3. Security Tests

Security tests are adversarial. Prove server correctly **rejects** dangerous or unauthorized input. Passing security test = attack blocked.

> **Rule:** Security test that never fails is worthless. Remove defense being tested, confirm test fails, restore defense.

### 3.1 Authentication & Authorization

```js
// test/security/auth-bypass.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");
const { signToken } = require("../helpers/auth");

// Replace with any route that requires AuthMiddleware.authenticate
const PROTECTED = "/api/v1/users/me";

describe("Auth Security", function () {
    describe("missing token", function () {
        it("returns 401 when no Authorization header is provided", async function () {
            const res = await agent.get(PROTECTED);
            expect(res.status).toBe(401);
            expect(res.body.error.type).toBe("AuthenticationError");
        });

        it("returns 401 when Authorization header is malformed", async function () {
            const res = await agent
                .get(PROTECTED)
                .set("Authorization", "NotBearer abc");
            expect(res.status).toBe(401);
        });

        it("returns 401 when token is present in neither header nor cookie", async function () {
            const res = await agent.get(PROTECTED).unset("Authorization");
            expect(res.status).toBe(401);
        });
    });

    describe("invalid token", function () {
        it("returns 403 for a token signed with the wrong secret", async function () {
            const forged = require("jsonwebtoken").sign(
                { sub: "hacker" },
                "wrong-secret",
            );
            const res = await agent
                .get(PROTECTED)
                .set("Authorization", `Bearer ${forged}`);
            expect(res.status).toBe(403);
        });

        it("returns 403 for an expired token", async function () {
            const expired = signToken({ sub: "test" }, "-1s");
            const res = await agent
                .get(PROTECTED)
                .set("Authorization", `Bearer ${expired}`);
            expect(res.status).toBe(403);
        });

        it("returns 403 for a structurally invalid JWT", async function () {
            const res = await agent
                .get(PROTECTED)
                .set("Authorization", "Bearer not.a.jwt");
            expect(res.status).toBe(403);
        });

        it("returns 403 for a token with a tampered payload", async function () {
            // Sign a valid token, then corrupt the payload segment
            const valid = signToken({ userLevel: 1 });
            const parts = valid.split(".");
            parts[1] = Buffer.from(
                JSON.stringify({ sub: "hacker", userLevel: 99 }),
            ).toString("base64url");
            const tampered = parts.join(".");
            const res = await agent
                .get(PROTECTED)
                .set("Authorization", `Bearer ${tampered}`);
            expect(res.status).toBe(403);
        });
    });

    describe("authorization (permission level)", function () {
        it("returns 403 when user level is below route requirement", async function () {
            // Route requires userLevel >= 2; token has userLevel 1
            const token = signToken({ userLevel: 1 });
            const res = await agent
                .get("/api/v1/admin/dashboard")
                .set("Authorization", `Bearer ${token}`);
            expect(res.status).toBe(403);
            expect(res.body.error.type).toBe("AuthorizationError");
        });
    });
});
```

### 3.2 HTTP Headers (Helmet)

```js
// test/security/headers.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

describe("Security Headers (Helmet)", function () {
    let headers;

    before(async function () {
        const res = await agent.get("/api/v1/health");
        headers = res.headers;
    });

    it("sets X-Content-Type-Options: nosniff", function () {
        expect(headers["x-content-type-options"]).toBe("nosniff");
    });

    it("sets X-Frame-Options to deny framing", function () {
        expect(headers["x-frame-options"]).toBe("DENY");
    });

    it("sets Strict-Transport-Security", function () {
        expect(headers["strict-transport-security"]).toBeDefined();
        expect(headers["strict-transport-security"]).toContain("max-age=");
    });

    it("sets Content-Security-Policy", function () {
        expect(headers["content-security-policy"]).toBeDefined();
        expect(headers["content-security-policy"]).toContain(
            "default-src 'self'",
        );
    });

    it("does not expose X-Powered-By", function () {
        expect(headers).not.toHaveProperty("x-powered-by");
    });

    it("sets Referrer-Policy", function () {
        expect(headers["referrer-policy"]).toBeDefined();
    });

    it("sets Cross-Origin-Opener-Policy", function () {
        expect(headers["cross-origin-opener-policy"]).toBeDefined();
    });
});
```

### 3.3 Injection Attacks

```js
// test/security/injection.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

// Payloads that should never reach the DB or be reflected in a 500
const SQL_PAYLOADS = [
    "'; DROP TABLE USERS; --",
    "' OR '1'='1",
    "' OR 1=1--",
    "admin'--",
    "1; SELECT * FROM information_schema.tables",
];

const PATH_TRAVERSAL_PAYLOADS = [
    "../../../etc/passwd",
    "..\\..\\..\\windows\\system32",
    "%2e%2e%2f%2e%2e%2f",
    "....//....//etc/passwd",
];

const XSS_PAYLOADS = [
    "<script>alert(1)</script>",
    '"><img src=x onerror=alert(1)>',
    "javascript:alert(1)",
];

describe("Injection Attack Mitigation", function () {
    describe("SQL injection via query string", function () {
        SQL_PAYLOADS.forEach((payload) => {
            it(`rejects or sanitizes: ${payload.slice(0, 40)}`, async function () {
                const res = await agent
                    .get("/api/v1/users")
                    .query({ search: payload });
                // Must not crash the server with a 500
                expect(res.status).not.toBe(500);
            });
        });
    });

    describe("SQL injection via request body", function () {
        SQL_PAYLOADS.forEach((payload) => {
            it(`body payload blocked: ${payload.slice(0, 40)}`, async function () {
                const res = await agent
                    .post("/api/v1/auth/login")
                    .send({ username: payload, password: "test" });
                expect(res.status).not.toBe(500);
            });
        });
    });

    describe("path traversal via URL", function () {
        PATH_TRAVERSAL_PAYLOADS.forEach((payload) => {
            it(`path traversal blocked: ${payload}`, async function () {
                const res = await agent.get(
                    `/api/v1/${encodeURIComponent(payload)}`,
                );
                // Security filter should return 400, 403, or 404 — never 200
                expect([400, 403, 404]).toContain(res.status);
            });
        });
    });

    describe("XSS via query parameters", function () {
        XSS_PAYLOADS.forEach((payload) => {
            it(`XSS payload not reflected: ${payload.slice(0, 40)}`, async function () {
                const res = await agent
                    .get("/api/v1/search")
                    .query({ q: payload });
                // Response body must never echo the script tag verbatim
                expect(JSON.stringify(res.body)).not.toContain("<script>");
                expect(JSON.stringify(res.body)).not.toContain("onerror=");
            });
        });
    });
});
```

### 3.4 CSRF Protection

```js
// test/security/csrf.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const request = require("supertest");
const app = require("../../src/app");

describe("CSRF Protection", function () {
    let agent;

    beforeEach(function () {
        // Use a persistent agent so cookies are retained between requests
        agent = request.agent(app);
    });

    it("GET /api/v1/csrf/token returns a token and sets cookie", async function () {
        const res = await agent.get("/api/v1/csrf/token");
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty("token").that.is.a("string");
        // Cookie must be set
        const cookies = res.headers["set-cookie"] || [];
        expect(cookies.some((c) => c.includes("csrf"))).toBe(true);
    });

    it("POST without CSRF token returns 403", async function () {
        // First get a session so CSRF cookie is set, then attempt mutation without token
        await agent.get("/api/v1/csrf/token");
        const res = await agent
            .post("/api/v1/auth/login")
            .send({ username: "test", password: "test" });
        expect(res.status).toBe(403);
        expect(res.body.code).toBe("CSRF_TOKEN_INVALID");
    });

    it("POST with valid CSRF token is accepted (not blocked by CSRF)", async function () {
        const tokenRes = await agent.get("/api/v1/csrf/token");
        const csrfToken = tokenRes.body.token;

        const res = await agent
            .post("/api/v1/auth/login")
            .set("x-csrf-token", csrfToken)
            .send({ username: "nonexistent", password: "wrong" });

        // May be 400/401 due to bad credentials — but must NOT be 403 CSRF error
        expect(res.status).not.toBe(403);
    });

    it("POST with a forged CSRF token returns 403", async function () {
        await agent.get("/api/v1/csrf/token");
        const res = await agent
            .post("/api/v1/auth/login")
            .set("x-csrf-token", "forged-token-abc123")
            .send({ username: "test", password: "test" });
        expect(res.status).toBe(403);
    });

    it("GET /csrf/status describes protection configuration", async function () {
        const res = await agent.get("/api/v1/csrf/status");
        expect(res.status).toBe(200);
        expect(res.body.status.enabled).toBe(true);
        expect(res.body.status.methods.protected).toContain("POST");
        expect(res.body.status.methods.safe).toContain("GET");
    });
});
```

### 3.5 Rate Limiting (Flood Attack)

```js
// test/security/rate-limit.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

describe("Rate Limiting", function () {
    it("returns 429 after exceeding the configured limit from a single IP", async function () {
        // the login-user limiter allows 5 failed sign-ins per IP + account per 15 minutes
        // (AUTH_RATE_LIMITS.LOGIN_USER.MAX). We fire 15 failing logins for one
        // account and expect at least one 429
        const responses = await Promise.all(
            Array.from({ length: 15 }, () =>
                agent
                    .post("/api/v1/auth/login")
                    .send({ username: "x", password: "x" }),
            ),
        );
        const tooMany = responses.filter((r) => r.status === 429);
        expect(tooMany.length).toBeGreaterThan(0);
    });

    it("429 response includes Retry-After header", async function () {
        const res = responses.find((r) => r.status === 429);
        if (res) expect(res.headers).toHaveProperty("retry-after");
    });

    it("RateLimit-Policy header is present on every response", async function () {
        const res = await agent.get("/api/v1/health");
        expect(res.headers).toHaveProperty("ratelimit-policy");
    });

    it("RateLimit-Remaining decreases with each request", async function () {
        const r1 = await agent.get("/api/v1/health");
        const r2 = await agent.get("/api/v1/health");
        const rem1 = parseInt(r1.headers["ratelimit-remaining"], 10);
        const rem2 = parseInt(r2.headers["ratelimit-remaining"], 10);
        expect(rem2).toBeLessThanOrEqual(rem1);
    });
});
```

### 3.6 CORS

```js
// test/security/cors.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

describe("CORS Policy", function () {
    it("allows requests from an explicitly allowed origin", async function () {
        const res = await agent
            .get("/api/v1/health")
            .set("Origin", "http://localhost:3000");
        expect(res.headers["access-control-allow-origin"]).toBe(
            "http://localhost:3000",
        );
    });

    it("allows requests from a private network IP", async function () {
        const res = await agent
            .get("/api/v1/health")
            .set("Origin", "http://192.168.1.100:3000");
        expect(res.headers["access-control-allow-origin"]).toBeDefined();
    });

    it("blocks requests from a random public origin", async function () {
        const res = await agent
            .get("/api/v1/health")
            .set("Origin", "https://evil.hacker.com");
        // Must not echo back the disallowed origin
        expect(res.headers["access-control-allow-origin"]).not.toBe(
            "https://evil.hacker.com",
        );
    });

    it("responds to preflight OPTIONS with correct CORS headers", async function () {
        const res = await agent
            .options("/api/v1/health")
            .set("Origin", "http://localhost:3000")
            .set("Access-Control-Request-Method", "GET")
            .set("Access-Control-Request-Headers", "Authorization");
        expect(res.status).toBe(200);
        expect(res.headers["access-control-allow-methods"]).toBeDefined();
    });

    it("exposes X-Request-ID and X-Response-Time in Access-Control-Expose-Headers", async function () {
        const res = await agent
            .get("/api/v1/health")
            .set("Origin", "http://localhost:3000");
        const exposed = res.headers["access-control-expose-headers"] || "";
        expect(exposed.toLowerCase()).toContain("x-request-id");
    });
});
```

### 3.7 Scanner / Path Traversal Blocking

```js
// test/security/scanner-blocking.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

const SCANNER_PATHS = [
    "/robots.txt",
    "/.env",
    "/wp-admin",
    "/phpinfo.php",
    "/admin.php",
    "/login.jsp",
    "/../etc/passwd",
    "/weblogic/login",
    "/_layouts/15/error.aspx",
];

const BLOCKED_METHODS = ["TRACE", "TRACK", "PROPFIND"];

describe("Security Filter — Scanner & Traversal Blocking", function () {
    SCANNER_PATHS.forEach((path) => {
        it(`blocks scanner path: ${path}`, async function () {
            const res = await agent.get(path);
            // Must return 400, 403, or 404 — never 200
            expect([400, 403, 404, 405]).toContain(res.status);
        });
    });

    BLOCKED_METHODS.forEach((method) => {
        it(`blocks HTTP method: ${method}`, async function () {
            const res =
                (await agent[method.toLowerCase()]?.("/api/v1/health")) ||
                (await agent
                    .options("/api/v1/health")
                    .set("X-Method-Override", method));
            // Security filter should not allow through
            expect([400, 403, 404, 405]).toContain(res.status);
        });
    });
});
```

---

## 4. Performance Tests

Performance tests assert timing guarantees. Not load-testing tools (k6, wrk) — fast in-process regression feedback.

### Rules

- Use `process.hrtime.bigint()` for sub-millisecond timing.
- Each timing assertion needs documented budget and justification.
- Cold DB pool = unfair benchmark — warm pool in `before()`.

```js
// test/performance/response-time.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

// Warm the pool before running timing assertions
before(async function () {
    this.timeout(15_000);
    await agent.get("/api/v1/health");
});

describe("Response Time Budgets", function () {
    describe("GET /api/v1/health", function () {
        it("p50 (median of 20 runs) is under 50ms", async function () {
            const times = [];
            for (let i = 0; i < 20; i++) {
                const start = process.hrtime.bigint();
                await agent.get("/api/v1/health");
                times.push(Number(process.hrtime.bigint() - start) / 1e6);
            }
            times.sort((a, b) => a - b);
            const p50 = times[Math.floor(times.length * 0.5)];
            expect(p50).toBeLessThan(50);
        });

        it("p95 (95th percentile of 20 runs) is under 200ms", async function () {
            const times = [];
            for (let i = 0; i < 20; i++) {
                const start = process.hrtime.bigint();
                await agent.get("/api/v1/health");
                times.push(Number(process.hrtime.bigint() - start) / 1e6);
            }
            times.sort((a, b) => a - b);
            const p95 = times[Math.floor(times.length * 0.95)];
            expect(p95).toBeLessThan(200);
        });

        it("X-Response-Time header is present and numeric", async function () {
            const res = await agent.get("/api/v1/health");
            const rt = res.headers["x-response-time"];
            expect(rt).toMatch(/^\d+ms$/);
            expect(parseInt(rt, 10)).toBeTypeOf("number");
        });
    });
});
```

```js
// test/performance/concurrent.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

describe("Concurrent Request Correctness", function () {
    it("handles 50 concurrent health checks without error", async function () {
        const results = await Promise.all(
            Array.from({ length: 50 }, () => agent.get("/api/v1/health")),
        );
        const errors = results.filter((r) => r.status >= 500);
        expect(errors.length).toBe(0);
    });

    it("every concurrent response has a unique X-Request-ID", async function () {
        const results = await Promise.all(
            Array.from({ length: 20 }, () => agent.get("/api/v1/health")),
        );
        const ids = results.map((r) => r.headers["x-request-id"]);
        const unique = new Set(ids);
        expect(unique.size).toBe(20);
    });

    it("50 concurrent POSTs to login all receive a valid JSON error (not crash)", async function () {
        const results = await Promise.all(
            Array.from({ length: 50 }, () =>
                agent
                    .post("/api/v1/auth/login")
                    .send({ username: "x", password: "x" }),
            ),
        );
        const crashes = results.filter((r) => r.status >= 500);
        expect(crashes.length).toBe(0);
    });
});
```

---

## 5. Reliability Tests

Reliability tests verify graceful degradation, recovery from transient failures, correct process lifecycle behavior.

```js
// test/reliability/unhandled-errors.test.ts
"use strict";

// `expect`, `describe`, `it`, `vi`, hooks → injected globally by Vitest (globals: true)
const agent = require("../helpers/request");

describe("Unhandled Error Protection", function () {
    it("synchronous errors in routes are caught and return 500 JSON", async function () {
        // If the app exposes a deliberate throw-test route in non-production
        const res = await agent.get("/api/v1/health");
        // In normal operation, the server must never crash on a single bad request
        expect(res.status).toBeLessThan(600);
        expect(res.headers["content-type"]).toContain("application/json");
    });

    it("sending a malformed JSON body returns 400 not 500", async function () {
        const res = await agent
            .post("/api/v1/auth/login")
            .set("Content-Type", "application/json")
            .send("{invalid json}");
        expect(res.status).toBe(400);
        expect(res.body.status).toBe("error");
    });

    it("sending an oversized body returns 413 not 500", async function () {
        const huge = Buffer.alloc(101 * 1024, "x").toString(); // 101 KB > 100kb default limit
        const res = await agent
            .post("/api/v1/auth/login")
            .set("Content-Type", "application/json")
            .send(JSON.stringify({ data: huge }));
        expect(res.status).toBe(413);
    });
});
```

---

## 6. Test Coverage Standards

| Category             | Minimum Coverage     | Rationale                                     |
| -------------------- | -------------------- | --------------------------------------------- |
| Middleware classes   | 90% branch coverage  | Every `if` in security gate tested both sides |
| Service classes      | 85% branch coverage  | Business logic dictates correctness           |
| Controllers          | 80% line coverage    | Thin layer — mostly delegation                |
| Utils / helpers      | 95% line coverage    | Pure functions cheap to test exhaustively     |
| Constants / messages | 100% export coverage | Verify nothing accidentally undefined         |

---

## 7. What to Test on Every New Route

When adding new route, these tests are **mandatory before merge**:

```
✅  Happy path — correct input, correct output, correct HTTP status
✅  Missing required fields — returns 400 with details array
✅  Invalid field types — returns 400 with field-level hints
✅  Unauthenticated request — returns 401
✅  Authenticated but unauthorized (wrong level/area) — returns 403
✅  Request body too large — returns 413
✅  Response shape matches { status, code, message, data } contract
✅  X-Request-ID is present in the response
✅  Response time under 500ms (hot path)
✅  Route is not accessible via scanner paths (if under /api/)
```

---

## 8. CI Pipeline Integration

Add to `.github/workflows/ci.yml`:

```yaml
name: CI

on:
    push:
        branches: [main, develop]
    pull_request:
        branches: [main]

jobs:
    test:
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v4

            - name: Setup Bun
              uses: oven-sh/setup-bun@v2
              with:
                  bun-version-file: "package.json"

            - name: Install dependencies
              run: bun install --frozen-lockfile

            - name: Run unit tests
              run: bun run test:unit
              env:
                  NODE_ENV: test
                  JWT_SECRET: ci-test-secret
                  CSRF_SECRET: ci-csrf-secret

            - name: Run integration tests
              run: bun run test:integration
              env:
                  NODE_ENV: test
                  JWT_SECRET: ci-test-secret
                  CSRF_SECRET: ci-csrf-secret
                  PORT: 4000

            - name: Run security tests
              run: bun run test:security
              env:
                  NODE_ENV: test
                  JWT_SECRET: ci-test-secret
                  CSRF_SECRET: ci-csrf-secret
                  PORT: 4001

            - name: Run performance tests
              run: bun run test:performance
              env:
                  NODE_ENV: test
                  JWT_SECRET: ci-test-secret
                  PORT: 4002
```

---

## 9. Testing Principles (Non-Negotiable)

**Tests are deterministic.** Test that passes one run and fails another is liability, not test. Eliminate time-dependent assertions, shared mutable state across files, network reliance in unit tests.

**Tests are independent.** No test depends on side-effects of another. If test B only passes because test A inserted row — design flaw. Use `before`/`after` hooks to set up/tear down state per-suite.

**Tests document intent.** Test description is specification. Plain English non-developers can read: `"returns 403 when user level is below route requirement"` — not `"test auth 2"`.

**Tests catch regressions, not just greenfield bugs.** Every production bug fixed gets regression test. Description includes ticket or PR number.

**Never mock what you own.** Stub external services (Oracle, SMTP, third-party APIs) — never stub own middleware, services, or utilities in integration tests. Own code = test real thing.

**Security tests are permanently adversarial.** Never skip security test because "inconvenient." Skipped security test = documented vulnerability.
