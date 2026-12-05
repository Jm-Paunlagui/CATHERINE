<div align="center">

# CATHERINE

### A production-grade full-stack template — secure by default, fast under load, and beautiful out of the box.

**Next.js 16 + React 19 + Tailwind v4** on the front · **Bun + Express v5 + OracleDB** on the back
Powered by **Mira** — a MongoDB-style query wrapper that compiles to safe, bind-variable Oracle SQL.

</div>

---

## Why CATHERINE

Most templates give you a folder layout and a "hello world" route. CATHERINE ships the hard parts already solved: a 13-step ordered middleware chain, cache-stampede protection, a dual-pool Oracle layer with health monitoring, in-process RED metrics, progressive login lockout, a 50+ component design system, and a personalization engine with 39 curated themes plus unlimited custom colours. Every layer is class-based, documented, and tested across six suites.

| Pillar | What you get |
| --- | --- |
| 🔒 **Secure** | 13-step middleware chain · CSRF · CSP · Helmet · CIDR IP filter · scanner/traversal blocking · progressive login lockout · 100% bind-variable SQL |
| ⚡ **Fast** | Single-flight stampede protection · cache-aside layer · gzip · keyset pagination · per-route p50/p95/p99 metrics · response-time budgets |
| 🧱 **Architected** | Class-based OOP backend · three-layer frontend features · zero raw `oracledb`/`axios` leakage · constants firewall |
| 🗃️ **Mira** | Write MongoDB JS, get Oracle SQL — filters, aggregation, window functions, CTEs, joins, transactions, upserts, all injection-safe |
| 🎨 **Designed** | 50+ components · full animation system · WCAG-checked dark mode parity |
| 🎛️ **Personal** | 39 accent palettes + custom-hex generator · light/dark/transparency · layout modes · contrast-safe per-palette tokens |
| 🩺 **Observable** | Request tracing (`X-Request-Id`) · audit log · RED + system + Oracle metrics · changelog/release surface |
| 📦 **Portable** | Compiles to a single standalone Windows `.exe` via `bun build --compile` |

---

## 🔒 Security — defense in depth, not a checkbox

Security is layered so that an attacker has to beat every stage, not one. The request middleware chain is **immutable and ordered for a reason** — scanners and path traversal are rejected at position 2, *before* the body is even parsed.

```
1   Helmet            → security headers (HSTS, nosniff, frame-deny, CSP frame-ancestors 'none')
2   SecurityFilter    → block scanners / path traversal / script injection  ← BEFORE body parse
3   Traceability      → X-Request-Id + request context + completion log
3a  AuditLog          → audit row persisted after the response
3b  ShutdownGate      → refuse new work while draining (health probes stay reachable)
4   BodyParser        → JSON + urlencoded (size-capped, malformed → 400, oversized → 413) + default {} body
4a  logIncoming       → incoming-request log line (after parsing, so req.body exists)
5   ResponseTime      → X-Response-Time + slow-response detection
5a  Metrics           → per-route p50/p95/p99
6   Compression       → gzip
7   CORS              → network-aware (VPN / WFH / corporate / local) pattern matching
8   CookieParser      → signed cookies
9   CSRF              → double-submit token on POST/PUT/PATCH/DELETE
10  captureResponseBody → body capture for error logging
11  IpFilter          → CIDR-aware allowlist
12  RateLimiter       → sliding-window counter (no Redis); OPTIONS + health exempt
13  PreventRedirects  → API routes only
```

`Backend/src/app.ts` is the authority for this order; the global error handler runs after the routes.

**Beyond the chain:**

- **Authentication & authorization** — JWT in HTTP-only cookies (never `localStorage`). Authorization is **data-driven** via `requireAccess(predicate)`; the template's own screens use three roles (`SUPER_ADMIN`, `ADMIN`, `USER`) and projects add their own predicates. Access tokens carry type/issuer/audience claims; refresh tokens rotate with reuse detection. Forged, expired, tampered, wrong-type and structurally invalid tokens are all rejected. Login, refresh and change-password each have their own rate limiter.
- **Progressive login lockout** — `LoginLockoutMiddleware` tracks failures per user, shrinks the allowed-attempt window each cycle, multiplies lockout duration in incremental mode, and after the final cycle escalates to a `423` locked state that needs an administrator reset. Brute-force gets exponentially more expensive.
- **CSRF** — double-submit cookie (`csrf-csrf`) on every POST/PUT/PATCH/DELETE; the frontend `HttpClient` auto-injects the token and transparently retries once on rotation.
- **SQL injection — structurally impossible.** Every Mira query routes user values through per-call bind-variable counters. Raw interpolation is forbidden; the single documented exception (`PIVOT IN`) is escape-sanitised.
- **Password hashing** — `argon2` (and `bcryptjs`) available; plaintext mode exists only as a guarded dev convenience.
- **Secret hygiene** — no secrets in code, no `.env` commits; everything is injected at runtime.

> **CWE coverage** (mapped in the security guides): CWE-79, 89, 20, 22, 200, 209, 287, 307, 312, 352, 384, 434, 502, 601, 639, 693, 798, 918, 1021, 1275, 1333.

---

## ⚡ Performance — proportional, measured, and stampede-proof

CATHERINE doesn't guess at performance — it **measures** it and defends the hot paths.

- **Single-flight coalescing** (`SingleFlight`) — when N concurrent callers hit the same cold cache key, they share *one* in-flight promise instead of firing N identical Oracle queries. This is the primary defence against cache-stampede P95 blowups (the same pattern Go's `singleflight` uses).
- **Cache-aside layer** — `CacheStore` (NodeCache) + `CacheRegistry` + a deterministic `CacheKeyBuilder` (params sorted alphabetically, auto-hashed past 200 chars). Only 2xx JSON is cached; invalidation runs in `setImmediate` so it never blocks the response. Cluster mode stays coherent via `ClusterCacheSync`.
- **In-process RED metrics** (`MetricsStore`, `GET /api/v1/metrics`) — per-route ring buffers give true **p50/p95/p99**, plus event-loop lag (`setImmediate` probe), GC stats (`perf_hooks`), memory/CPU/handles, frontend vitals, and per-pool Oracle query stats. **Zero external dependency.**
- **Response budgets, enforced by tests** — health route p50 < 50 ms, p95 < 200 ms; 50 concurrent requests → zero 500s, every one with a unique `X-Request-Id`.
- **gzip compression**, **keyset pagination** over offset for deep pages, and **N+1 detection** as a review gate.

---

## 🗃️ Mira — the MongoDB-style Oracle wrapper

> Write MongoDB-style JavaScript. Get Oracle SQL. Never write raw SQL again. — _[`@paunlagui/mira`](https://www.npmjs.com/package/@paunlagui/mira), Apache 2.0, by John Moises Paunlagui_

Mira is the centrepiece. It gives the developer ergonomics of MongoDB on top of an enterprise Oracle database, while every generated statement is parameterised and injection-safe.

```js
import { createDb, OracleCollection } from "./config/db"; // Mira's API plus createDb
const db = createDb("appDb");
const users = new OracleCollection("T_USERS_DEV", db);

// FIND — lazy cursor, nothing executes until a terminal method
await users.find({ status: "active", age: { $gt: 18 } })
           .sort({ name: 1 }).skip(10).limit(10).toArray();

// AGGREGATE — group, having, sort, all in one pipeline
await sales.aggregate([
  { $group: { _id: "$region", total: { $sum: "$amount" } } },
  { $having: { total: { $gt: 10000 } } },
  { $sort: { total: -1 } },
]);

// WINDOW FUNCTION — rank within partition
await employees.aggregate([
  { $addFields: { rank: { $window: { fn: "RANK", partitionBy: "deptId", orderBy: { salary: -1 } } } } },
]);

// UPSERT — MERGE in one call
await employees.merge({ id: 10, name: "Ana", salary: 60000 },
  { localField: "id", foreignField: "id" },
  { whenMatched: { $set: { salary: 60000 } }, whenNotMatched: "insert" });
```

**What it covers:**

| Capability | Operators / API |
| --- | --- |
| **Filtering** | `$eq $ne $gt $gte $lt $lte $in $nin $between $notBetween $exists $regex $like $and $or $nor $not` |
| **Updates** | `$set $unset $inc $mul $min $max $currentDate` |
| **Aggregation** | `$sum $avg $min $max $count $first $last $concat $toUpper $toLower $substr $cond $ifNull $dateToString`, `$group / $having / $project / $addFields` |
| **Joins** | `$lookup` → `LEFT/INNER` JOIN (with `select:` to dodge `ORA-00918`) |
| **Analytics** | `buildWindowExpr` → `OVER()`; `RANK`, `ROW_NUMBER`, running totals |
| **CTEs** | `withCTE`, `withRecursiveCTE` (auto column-alias resolution to avoid `ORA-01789`) |
| **Set ops** | `SetResultBuilder` → `UNION / INTERSECT / MINUS` |
| **Hierarchies** | `buildConnectBy`, `buildPivot`, `buildUnpivot` |
| **Transactions** | `new Transaction(db).withTransaction(...)` with named savepoints |
| **Schema / DCL** | `OracleSchema` (CREATE/ALTER/DROP), `OracleDCL` (GRANT/REVOKE) |
| **Performance** | `createPerformance().explainPlan()`, stats gathering |

**Safety & resilience built in:**

- **100% bind variables** via per-call counters — concurrent requests never collide on bind names.
- **Lazy cursors** — `.find()` builds; SQL fires only on `.toArray()/.next()/.count()/.forEach()/.explain()`.
- **Dual-pool architecture** — `appDb` (interactive) and `appDbBulk` (bulk/long-running) isolate workloads so one starving pool can't take down the other. Adding a pool = one `.env` entry + one `database.js` key. Nothing else changes.
- **`PoolHealthMonitor`** — 30 s interval, 3-strike unhealthy marking, exponential backoff on init (`min(1000·2ⁿ, 10000) ms`).

---

## 🩺 Resilience & Observability

- **Request traceability** — every request gets a unique `X-Request-Id`, threaded through structured logs (machine identifier + microsecond timestamps, daily-rotated `logs/YYYY/MM/DD/level.log`, **never truncated**).
- **RFC 5424 logging** — 8 severity levels (`emerg`…`debug`); `console.*` is banned in production code.
- **Audit log** — `AuditLogMiddleware` + `/api/v1/audit-logs` for an immutable trail of significant actions.
- **Graceful shutdown** — pool cleanup on signal; unhandled rejections and uncaught exceptions are funneled, not fatal.
- **Reliability-tested** — malformed JSON → 400, oversized body → 413, single bad request never crashes the process.
- **Changelog / release surface** — built-in changelog and release services to ship version notes to the UI.

---

## 🎨 Frontend — Aumovio Design System v3.1

A 50+ component library (React 19 + Tailwind v4), not a CSS framework you fight with. The app is a Next.js static export with strict TypeScript, served in five locales (`/en/`, `/it/`, `/es/`, `/fr/`, `/de/`); translations are machine-drafted and still need native review.

- **Components for everything** — `Table`, `Modal`, `Drawer`, `Tabs`, `Stepper`, `Datepicker`, `Timeline`, `ColorPicker`, charts (ApexCharts: line/bar/area/donut/radial/heatmap/scatter), typed form inputs, toasts, and more — each with loading/empty/error states baked in.
- **Three-layer feature architecture** — `*.api.ts` (HTTP only) · `*.hook.ts` (state/logic) · `*.view.tsx` (pure render). Views never touch the network; APIs never touch React. Clean, testable, predictable.
- **Three-tier component sharing** — feature-local → feature-shared → cross-feature, promoted only on the rule of three. The shared `ExcelUploadStepper` provides one Upload → Verify → Complete wizard for project import features.
- **A real animation system** — tokenised easings, durations, enter/exit, hover, ambient, and attention animations — no hand-rolled `transition: all 300ms` anywhere.
- **Hardened by default** — `ErrorBoundary` at the shell root and in key views, request deduplication via `useRequest`, `href` sanitisation, and JWT kept out of JS-readable storage.

---

## 🎛️ Personalization — make it theirs

Every user can retheme the entire app live, and it stays accessible:

- **39 curated accent palettes** — _Aumovio Orange, Aumovio Purple, Skydive, The Divine, Bloodlust, Muted, Fade Away…_
- **Custom colour generator** — pick any hex; `generateCustomColors()` derives a full 5-family, 11-shade scale via deterministic HSL rotation. Same hex → same palette, every time.
- **Light / dark / transparency modes** and **layout options**, persisted in the browser.
- **Contrast-safe by construction** — `applyPaletteVars()` recomputes accent foreground/icon tokens per palette so text and icons always meet **WCAG** contrast — even for near-black or near-white anchors that would otherwise vanish in dark mode. Switching themes touches **zero** components; it's all CSS-variable injection.

---

## ✅ Quality — six test suites

Tests are first-class deliverables, not an afterthought.

| Suite | Proves |
| --- | --- |
| **Unit** | Each middleware class in isolation (mocked `req/res/next`, config via constructor) |
| **Integration** | Full stack via Supertest — response shape, headers, status contracts |
| **Security** | Adversarial — SQLi, traversal, XSS, forged/expired JWT, CSRF replay, flood, bad CORS, scanner paths |
| **Performance** | p50/p95 budgets, 50-concurrent correctness, unique request IDs |
| **Reliability** | Malformed JSON, oversized body, single-bad-request survival |
| **Chaos** | Kill a pool mid-test, assert auth still serves |

Coverage targets: middleware 90% branch · services 85% branch · utils 95% line · constants 100% export.

---

## 🧰 Tech Stack

**Backend** — Bun · TypeScript · Express 5 · OracleDB (`oracledb` 7 via Mira; Thick mode, with a Thin fallback) · `node-cache` · `csrf-csrf` · Helmet 8 · `jsonwebtoken` · `argon2`/`bcryptjs` · `nanoid` · ExcelJS · PDFKit · Nodemailer · Vitest/Supertest · packaged with `bun build --compile` → standalone `.exe`

**Frontend** — Next.js 16 (App Router, static export) · React 19 · TypeScript · Tailwind CSS v4 · React Compiler · Axios · ApexCharts · FontAwesome 7 · `react-dropzone` · ExcelJS · Mermaid · Vitest/Testing Library/MSW · Playwright

---

## 🚀 Getting Started

```bash
# Backend
cd Backend
bun install
cp .env.example .env        # fill in Oracle creds + secrets, or set DEMO_MODE=true
bun run start                   # http://localhost:2108/api/v1/health; bun run build → dist/catherine-backend.exe

# Frontend
cd Frontend
bun install
cp .env.example .env        # set NEXT_PUBLIC_API_BASE_URL=http://localhost:2108/api/v1/
bun run dev                 # http://localhost:5173/en/
```

Step-by-step setup (database scripts, seeding, secrets) is in **`GETTING_STARTED.md`**.

Full architecture rules, the complete component map, the animation system, and the Mira operator reference live in **`Backend/CLAUDE.md`**, **`Frontend/Claude.md`**, and **`Backend/node_modules/@paunlagui/mira/README.md`** (installed with `bun install`).

---

<div align="center">

**CATHERINE** — secure, fast, observable, and beautiful, from the first commit.

_TailwindCSS Design System v3.1 · Express v5 class-based OOP · Mira `@paunlagui/mira` (Apache 2.0 © 2026 John Moises Paunlagui)_

</div>
