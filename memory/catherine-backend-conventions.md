---
name: catherine-backend-conventions
description: Non-obvious backend rules for the CATHERINE template (class OOP, constants buckets, logger, middleware order, Oracle)
metadata:
  type: reference
---

CATHERINE backend hard rules (full detail in `Backend/CLAUDE.md`):

- **Class-based OOP.** Stateful/resource/lifecycle modules = classes; pure in→out = functions. Every middleware exports an instantiated class; `.handle()` bound in `app.ts`. Controllers = thin classes, `catchAsync`-wrapped, zero DB/logic. Services own logic, `throw new AppError(...)`, never `res.json()`.
- **Three constants buckets, routed by use site:** `throw` strings → `constants/errors/`; `res.json(sendSuccess())` strings → `constants/responses/`; `logger.*` strings → `constants/messages/<namespace>.messages.ts`. No inline strings.
- **Logger:** RFC 5424 8-level (`emerg`…`debug`). `console.*` banned. **`logger.warn` renamed to `logger.warning` in v5** — `warn` is a deprecated alias (removed in v6). Logs never truncate by default (`LOG_MAX_SAFESTR_LENGTH=Infinity`). Files `logs/YYYY/MM/DD/level.log`.
- **Middleware chain order is immutable** (`src/app.ts`, 13 numbered steps): helmet → securityFilter (BEFORE body parse) → traceability (request id) → auditLog → shutdownGate → body parsers → incoming-request log → responseTime → metrics → compression → cors → cookieParser → CSRF → captureResponseBody → ipFilter → rateLimiter → preventRedirects (`/api` only).
- **Auth is data-driven:** `AuthMiddleware.authenticate` then `requireAccess(predicate)` where predicate is `(user) => boolean`. NO hardcoded AREAS/ROLES in template.
- **Oracle = Mira** (`@paunlagui/mira`, the packaged oracle-mongo-wrapper) — MongoDB-style API over Oracle SQL, imported through `src/config/db.ts`. One Mira instance (`src/config/mira.ts`); `src/config/adapters/oracle.ts` builds the `db.*` API on it. Values always travel as bind variables. Mira owns pools, driver (Thick, else Thin), retry and health monitor. Adding a pool = new `.env` entry + key in `src/config/database.ts`.
- **Cache** (`src/middleware/cache/`): `CacheKeyBuilder.build()` (params sorted alphabetically, hashes >200 chars), registry-registered stores, `read()` caches only 2xx JSON, invalidation runs in `setImmediate`.
- **Compiled-exe quirks:** `bun build --compile` bakes the build box's `__dirname`, so on-disk files resolve through `src/utils/runtimePaths.js` (`APP_ROOT`); `scripts/build.ts` stages templates + native addons beside the exe; Oracle Thick binary found through the driver `binaryDir` option set in `src/config/mira.ts`.
- **Response shape:** `{ status, code, message, data }` (success) / `{ status, code, message, error:{type,details,hint,stack?} }` (error). All routes `/api/v1/`. `X-Request-Id` on every response.

See [[catherine-template-overview]], [[catherine-frontend-conventions]].
