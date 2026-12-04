# The Oracle MongoDB-Style Wrapper — Technical Documentation

> **Scope:** how the CATHERINE template queries Oracle: the Mira library (`@paunlagui/mira`, a MongoDB-shaped query layer over Oracle SQL), the one Mira instance the application builds, and the application's adapter on top of it. The file keeps its historical name so that existing links still work.
> **Source:** `Backend/src/config/` (`database.ts`, `mira.ts`, `db.ts`, `index.ts`, `adapters/oracle.ts`) and the installed package `Backend/node_modules/@paunlagui/mira` (version 3.1.1 at the time of writing). Backend only.
> **Generated:** 2026-09-04; rewritten 2026-12-04 after the vendored copy of the wrapper (`src/utils/oracle-mongo-wrapper/`) was replaced by the package. The earlier line-by-line internals, verification Q&A and drift list described the removed code and were dropped; they remain in git history. **Authority:** the code.
> **Rendering:** the ```mermaid fences below render in GitHub, GitLab, Obsidian and VS Code preview. A plain Markdown→PDF path prints them as code — pre-render with `bunx @mermaid-js/mermaid-cli` if you need a PDF.

---

## 1. Overview

Models call `users.findOne({ USERNAME: name })` or `updateOne(filter, { $set: { … } })`, and Mira translates those MongoDB-shaped objects into Oracle statements in which caller-supplied values travel as bind variables. The full query API (collections, query builder, aggregation pipelines, joins, window functions, CTEs, transactions with savepoints, DDL and DCL) is documented in the package's own [README on npm](https://www.npmjs.com/package/@paunlagui/mira) and in `node_modules/@paunlagui/mira/README.md`. This document covers only how CATHERINE uses it.

---

## 2. Layers

```mermaid
flowchart TD
    M["models/ and services/"] --> DBTS["config/db.ts<br/>Mira's API + createDb(poolName)"]
    DBTS --> ADP["config/adapters/oracle.ts<br/>withConnection / withTransaction / withBatchConnection"]
    ADP --> MIRA["config/mira.ts<br/>one Mira instance, created on first use"]
    REG["config/database.ts<br/>appDb, appDbBulk"] --> MIRA
    MIRA --> ORCL[("Oracle")]
```

| File | Responsibility |
| --- | --- |
| `Backend/src/config/database.ts` | Connection registry: the `appDb` and `appDbBulk` pools, `POOL_NAMES`, `READINESS_GATING_POOLS` (only `appDb`). Adding a pool is one entry here plus its env vars. |
| `Backend/src/config/mira.ts` | Builds the single Mira instance from the registry, routes Mira's logs into the application logger, and sets the driver mode to `auto`. Mira reads no environment variable itself. |
| `Backend/src/config/db.ts` | What models import: re-exports Mira and adds `createDb(poolName)`, which sends every call through the application adapter. |
| `Backend/src/config/adapters/oracle.ts` | The application's `db.*` API on Mira: request watchdog instrumentation, quiet readiness-probe failures, pool saturation fed to the metrics store, shutdown refusal. |
| `Backend/src/config/index.ts` | Adapter factory: selects by `DB_TYPE` (default `oracle`) and re-exports the adapter and registry. |

---

## 3. Using it

```ts
import { createDb, OracleCollection } from "../config/db";

const db = createDb("appDb"); // a hardcoded registered pool name, never request-derived
const users = new OracleCollection("T_USERS_DEV", db);

const row = await users.findOne({ USERNAME: "jdoe" });
```

Rules:

- **Always pass a hardcoded pool name** to `createDb`. It throws `TypeError` without one, and a request-derived name would let a caller choose the pool (CWE-89 pool forgery).
- **Never call `createMira()` elsewhere.** The application has one instance.
- **Use `appDbBulk` for long-held work** (exports, backups, purge, restore) so it cannot starve interactive traffic.
- **Importing a model is safe in `DEMO_MODE`:** `createDb` builds the handle without touching Oracle.

---

## 4. Behaviour worth knowing

- **Pools, retries, health and the circuit breaker belong to Mira.** A health monitor pings each open pool; repeated failures open that pool's breaker and calls fail fast with `NJS-503`. See "Health and readiness" and "Errors and retries" in the package README.
- **Errors** leaving `withConnection` are `MiraDbError` objects. Check `kind` and `outcomeUnknown` before retrying a write.
- **Request watchdog.** A database call made inside a request's progress scope counts as progress; when the watchdog cuts the request, the adapter interrupts the in-flight call with `conn.break()`.
- **Per-call limits.** `appDb` defaults to a 30-minute `callTimeout` (`APP_CALL_TIMEOUT`); `appDbBulk` defaults to none (`APP_BULK_CALL_TIMEOUT`).
- **Money.** Mira installs a driver-wide fetch handler that returns any `NUMBER` with scale greater than 0 as a string. See [`money.md`](./money.md).
- **Thick and Thin.** Driver mode `auto` tries Thick mode (from `ORACLE_INSTANT_CLIENT`, else the system library path) and falls back to Thin. A compiled executable loads the Thick binary staged beside it.
- **Thread pool.** `config/bootEnv.ts` sets `UV_THREADPOOL_SIZE` to 48 when it is unset. The package README explains how to size it against the pool maxima.

---

## 5. Tests

Contract tests run against the installed package and the adapter. They were not run for this revision.

| File | Subject |
| --- | --- |
| `Backend/test/server/unit/constants/filterParser.test.ts`, `updateParser.test.ts` | Emitted SQL and binds |
| `Backend/test/server/unit/utils/oracleCollectionBulk.test.ts` | Bulk inserts and updates |
| `Backend/test/server/unit/utils/oracleWrapperFeatures.test.ts`, `oracleWrapperDefects.test.ts` | Features and past defects |
| `Backend/test/unit/moneyFetchTypeHandler.test.ts`, `convertTypesFence.test.ts` | Money read fences |
| `Backend/test/unit/config/database.poolConfig.test.ts` | Pool registry configuration |
| `Backend/test/server/reliability/db-reconnect.test.ts`, `Backend/test/server/performance/pool.test.ts` | Reconnection and pool behaviour |
