# Logging & Audit — Technical Documentation

> **Scope:** the two observability *records* the CATHERINE template writes for every request — the RFC 5424 log files on disk and the per-request audit row in Oracle — plus the browse, trace, live-tail, export and retention surfaces built on top of them.
> **Source:** `Frontend/` (Next.js 16 App Router, static export, React 19, TypeScript) and `Backend/` (Bun + Express v5, TypeScript).
> **Generated:** 2026-09-04; paths, page tabs and retention re-checked 2026-12-04. Other behaviour was not re-verified; `Backend/dev-docs/System Admin/logging-observability-documentation.md` is the more recent account. **Authority:** the code. Where `CLAUDE.md` disagrees with the code, the code wins and the disagreement is recorded in [§6.12](#612-known-documentation-drift).
> **Rendering:** the ```mermaid fences below render in GitHub, GitLab, Obsidian and VS Code preview. A plain Markdown→PDF path (Chrome "print to PDF") will print them as code — pre-render with `bunx @mermaid-js/mermaid-cli` if you need a PDF.

---

## 1. Overview

Every request through this API produces **two independent records**, written by two different middleware at two different points in the chain, into two different stores. The first is a set of plain-text lines in `logs/YYYY/MM/DD/<level>.log` — one file per RFC 5424 severity — written by a hand-rolled logger with a millisecond timestamp, a machine identifier, a PID, a captured callsite, and the request's correlation id. The second is a single structured row in `T_AUDIT_LOGS_DEV` carrying method, canonical endpoint pattern, status code, duration, client IP and actor, written fire-and-forget *after* the response has already gone out.

The two are joined by one value: the **request id**. `TraceabilityMiddleware` mints a Snowflake id at step 3 of the middleware chain, sets it as `X-Request-ID`, stamps it into every JSON body, and opens an `AsyncLocalStorage` context so that every `logger.*` call anywhere downstream carries `[<request id>]` without a single call site passing it. Given one audit row an operator can pull back every log line that request produced — that is the whole design.

Redaction happens twice, with two deliberately different lists. `TraceabilityMiddleware.SENSITIVE_PATTERNS` redacts credentials *and* PII from the log lines (a substring match over normalised keys). `AuditLogMiddleware` uses a narrower, two-tier list scoped to credentials only, because the audit `PARAMS` column is forensic evidence and over-redaction there is a silent loss nobody notices until an incident.

The frontend surface is one page — `Logging & Observability` at `system/logging-and-observability`, `SUPER_ADMIN`-only — with an `Audit Logs` tab split into two sub-tabs that read from the two stores: **User Traffic** (DB-backed: stats, filterable table, per-request trace modal) and **System** (file-backed: RFC 5424 level browse plus an SSE live tail). Two independent SSE connections may be open at once.

---

## 2. Flow & Architecture

### 2.1 One request, two records

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant T as "TraceabilityMiddleware.handle (step 3)"
    participant A as "AuditLogMiddleware.handle (step 3a)"
    participant B as "Body parsers (step 4)"
    participant LI as "logIncoming (step 4a)"
    participant H as "Route → Controller → Service"
    participant L as "logger (singleton)"
    participant FS as "logs/YYYY/MM/DD/*.log"
    participant S as "AuditLogService buffer"
    participant DB as "T_AUDIT_LOGS_DEV"

    C->>T: HTTP request
    T->>T: req.id = snowflake.nextId()
    T->>T: res.setHeader X-Request-ID
    T->>T: patch res.json to stamp body.requestId
    T->>T: requestContext.run({requestId}, next)
    T->>A: next() (inside the ALS context)
    A->>A: wrap res.end
    A->>B: next()
    B->>LI: req.body now parsed
    LI->>L: logIncomingRequest(req, "[METHOD @ url] [BODY @ …]")
    L->>FS: append to info.log
    LI->>H: next()
    H->>L: logger.info / warning / error (auto-tagged [req_id])
    L->>FS: append to <level>.log
    H-->>T: response
    T->>L: logCompletedRequest(req,res,duration)
    L->>FS: append to info.log (or error.log when status >= 400)
    A->>A: res.end fires → _buildRecord
    A->>S: setImmediate(() => insertAsync(record))
    S->>DB: insertMany batch (25 records or 1000 ms)
```

Two orderings in this diagram are load-bearing and are commented as such in `app.ts`. `TraceabilityMiddleware.handle` must run **above** the body parsers, because a malformed-JSON `400` is raised *by* the parser — mount `handle` any lower and such a request loses its request id, its ALS context and its audit row. But the `[Incoming Request]` *line* must be emitted **below** them, or it prints `[BODY @ req.body is undefined]` on every POST while the matching `[Request Complete]` line shows the real body. The split into `handle` (step 3) and `logIncoming` (step 4a) is the resolution; `handle` calls `next()` from *inside* `requestContext.run()`, so everything below still runs in the context (`TraceabilityMiddleware.ts`).

The audit write is the last thing to happen. `res.end` is called first, then the record is built, then `setImmediate` schedules the buffer push — so the client already has its bytes before any of this runs (`AuditLogMiddleware.ts`).

### 2.2 Choosing a level

```mermaid
flowchart TD
    Start(["Something happened — which logger method?"]) --> Q1{"Can the process<br/>keep running?"}
    Q1 -- "no, unrecoverable panic" --> E["logger.emergency() — 0"]
    Q1 -- "yes" --> Q2{"Does a human have to<br/>act right now?"}
    Q2 -- "yes: dependency unreachable,<br/>pool completely down" --> A["logger.alert() — 1"]
    Q2 -- "no" --> Q3{"Is the service itself<br/>in a critical condition?"}
    Q3 -- "yes: health hard-fail,<br/>cert expiry, disk full" --> CR["logger.critical() — 2"]
    Q3 -- "no" --> Q4{"Did an operation fail?"}
    Q4 -- "yes, recoverable" --> ER["logger.error() — 3"]
    Q4 -- "no" --> Q5{"Unexpected but<br/>non-fatal?"}
    Q5 -- "yes: rate limit hit,<br/>CORS blocked, slow pool" --> W["logger.warning() — 4"]
    Q5 -- "no" --> Q6{"Normal but significant?"}
    Q6 -- "yes: startup complete,<br/>config change, admin action" --> N["logger.notice() — 5"]
    Q6 -- "no" --> Q7{"Routine, wanted<br/>in production?"}
    Q7 -- "yes" --> I["logger.info() — 6"]
    Q7 -- "no — diagnostic detail" --> D["logger.debug() — 7"]

    CR -.->|"tapped by logger.onLevel(2, …)"| Tap["AlertNotifierService<br/>critical-channel digest"]
    A -.-> Tap
    E -.-> Tap
```

The numeric priority is the filter: **a record at level N is written when `N <= currentLevel`** (`logger.ts`). `LOG_LEVEL=INFO` (the default, numeric 6) therefore emits 0–6 and suppresses `DEBUG`. Lower number = more severe = harder to silence.

The dotted edges matter operationally: levels 0–2 are tapped by `logger.onLevel(2, …)` (`logger.ts`) and turn into e-mail. Reaching for `logger.critical()` where `logger.error()` is correct sends mail; see [`metrics-and-observability.md`](./metrics-and-observability.md) §4.5 for the loop guard that keeps that from feeding back on itself.

### 2.3 The audit store

```mermaid
erDiagram
    T_AUDIT_LOGS_DEV {
        number ID PK "GENERATED BY DEFAULT ON NULL AS IDENTITY"
        varchar REQUEST_ID "VARCHAR2(64) — the Snowflake id, the join to the log files"
        number USER_ID "numeric actor id; NULL for anonymous"
        varchar USERNAME "VARCHAR2(255)"
        varchar METHOD "VARCHAR2(10)"
        varchar ENDPOINT "VARCHAR2(1000) — parameterised pattern, never a concrete path"
        varchar PARAMS "VARCHAR2(2000) — redacted query JSON, UTF-8 byte-truncated"
        number STATUS_CODE "NUMBER(3)"
        varchar STATUS_CATEGORY "VARCHAR2(3) — 2xx | 3xx | 4xx | 5xx"
        number RESPONSE_TIME_MS
        varchar CLIENT_IP "VARCHAR2(64)"
        varchar SERVER_IP "VARCHAR2(64) — resolved once at startup"
        timestamp CREATED_AT "DEFAULT SYSTIMESTAMP NOT NULL"
    }
```

`Backend/sql/01_schema.sql`. There is **no foreign key to `T_ADMINS_DEV` or `T_USERS_DEV`** — the audit trail must survive an account being deleted, so `USER_ID`/`USERNAME` are denormalised copies, not references.

Exactly three indexes back the three access patterns (`sql/01_schema.sql`):

| Index | Columns | Serves |
| --- | --- | --- |
| `IX_AUDIT_CREATED_AT` | `(CREATED_AT DESC)` | the list's default ordering, every date-range filter, and `getLatestCreatedAt()` — the SSE poller's `ORDER BY CREATED_AT DESC FETCH FIRST 1 ROW` (`audit.log.model.ts`) |
| `IX_AUDIT_STATUS_CAT` | `(STATUS_CATEGORY)` | `GROUP BY STATUS_CATEGORY` in the stats aggregate (`audit.log.model.ts`) |
| `IX_AUDIT_USER_ID` | `(USER_ID)` | `GROUP BY USER_ID` for the unique-user count (`audit.log.model.ts`) |

Nothing indexes `USERNAME`, `CLIENT_IP` or `REQUEST_ID`, and the `search` filter builds an `$or` of `$regex` clauses over exactly those three columns (`AuditLogService.ts`) — a full scan by construction. See [§6.9](#69-the-search-filter-is-a-full-scan).

### 2.4 The System sub-tab live tail

```mermaid
sequenceDiagram
    autonumber
    participant V as "SystemLogsTab.tsx"
    participant H as "logmanagement.hook.ts"
    participant ES as "EventSource"
    participant CT as "AuditLogController.streamSystemLogs"
    participant P as "SystemLogTailService (one shared timer)"
    participant FS as "logs/YYYY/MM/DD/*.log"

    V->>H: toggle Live on
    H->>ES: systemLogApi.createStream({maxPriority, level})
    ES->>CT: GET audit-logs/system-logs/stream (cookie auth, no CSRF — GET)
    CT->>CT: reject 409 if this account already has a stream
    CT->>CT: validate ?level against SYSTEM_LOG_LEVEL_NAMES → 400 before headers
    CT->>ES: flushHeaders + event: connected
    CT->>P: addConnection(userId, res, maxPriority, level)
    P->>P: _start() — idempotent, one setInterval for the whole process

    loop every SYSTEM_LOG_STREAM_POLL_MS (default 5000)
        P->>FS: readdir today's dir, stat each level file
        alt file grew
            P->>FS: read only [storedOffset, size)
            P->>P: _parseSystemLine per new line
            P->>ES: event: lines {timestamp, lines[≤200], dropped}
        else nothing new for this connection
            P->>ES: event: heartbeat {timestamp, pollCount}
        end
    end

    V->>H: toggle Live off / unmount / level change
    H->>ES: es.close()
    ES->>CT: req.on("close")
    CT->>P: removeConnection(userId)
    P->>P: _stop() — clears the timer and all offsets when the last client leaves
```

The tail reads **deltas, never whole files**. A file seen for the first time in a session starts at `offset = size` (skip the backlog — this is a *live* tail); a file that appears mid-session, e.g. a fresh `_1` rotation file, starts at `offset = 0` because all of it is new; a file whose size drops below the stored offset is reset to 0 (`SystemLogTailService.ts`). At midnight the resolved directory path changes, every offset is discarded, and the next tick re-initialises as if fresh.

### 2.5 Where an audit record actually lands

```mermaid
stateDiagram-v2
    [*] --> Resolve : "first write of the process"
    Resolve --> DbOnly : "AUDIT_LOG_STORAGE=db"
    Resolve --> FileOnly : "AUDIT_LOG_STORAGE=file"
    Resolve --> AutoPending : "AUDIT_LOG_STORAGE=auto (default)"

    DbOnly --> DbOnly : "write ok"
    DbOnly --> DbOnly : "write fails → error PROPAGATES"

    AutoPending --> AutoPending : "Oracle write ok"
    AutoPending --> AutoFile : "first Oracle write failure —\nsilent, permanent for this process"
    AutoFile --> AutoFile : "every write → logs/Main/YYYY/MM/DD/audit.log"
    FileOnly --> FileOnly : "every write → logs/Main/YYYY/MM/DD/audit.log"

    note right of AutoFile
        The failed batch is re-routed to the file,
        so no record is lost. Restart the process
        to retry Oracle.
    end note
```

`audit.log.model.ts`. The template ships `auto`, so a deployment with no `T_AUDIT_LOGS_DEV` table still keeps an audit trail — as JSON lines in a text file that the read methods can scan. The downgrade is **silent by design**; `AuditLogModel.storageInfo()` is the only way to see which mode is live.

---

## 3. Frontend implementation

### 3.1 Files

| File | Responsibility |
| --- | --- |
| `Frontend/src/features/systemadmin/logsmanagement/LogsManagement.view.tsx` | Page shell. Six top-level tabs (Overview, Metrics, Audit Logs, Health, Retention, Archive Reader), a controlled `activeTab` so an alert can pivot into a pre-filtered log view, and the trace modal mounted at the root so it overlays any tab. |
| `…/logmanagement.hook.ts` | Every piece of state and every fetch for the page: stats range, table filters, pagination, the trace modal, the delete stepper, the System sub-tab's browse state, and **both** SSE lifecycles. The view is presentation-only. |
| `…/logsmanagement.api.ts` | Two namespaces. `auditLogApi` (list/stats/requestLogs/exports/delete + the traffic `EventSource`) and `systemLogApi` (browse + the tail `EventSource`). |
| `…/components/AuditLogsPageTab.tsx` | The `Audit Logs` tab. Hosts the nested `User Traffic | System` sub-tabs and the 1D…ALL date-range presets. |
| `…/components/AuditStatsRow.tsx` | Aggregate cards for the selected range (availability, error rates, unique users, avg response time). |
| `…/components/AuditLogTable.tsx` | The filterable, paginated DB table; owns `getStatusCodeStyle`, the convention `metricsStyles.ts` and `SystemLogsTab` both follow. |
| `…/components/RequestLogsModal.tsx` | The trace modal — every log line for one `REQUEST_ID`, plus the per-request Excel export. |
| `…/components/SystemLogsTab.tsx` | The file-backed `System` sub-tab: level select, date picker, search, pagination, and the Live toggle. `getLevelStyle` maps each RFC 5424 level to a pill colour. |
| `…/components/DeleteLoggingTab.tsx` | The three-step Log Retention stepper: export Excel → export ZIP → confirm destructive delete. |
| `…/components/OverviewPageTab.tsx`, `MetricsPageTab.tsx`, `TrafficChartsSection.tsx`, `DependenciesTab.tsx`, `FrontendVitalsTab.tsx` | The Overview and Metrics tabs — documented in [`metrics-and-observability.md`](./metrics-and-observability.md). |

### 3.2 State that matters

| State | Where | Notes |
| --- | --- | --- |
| `statsKey` / `listKey` | `logmanagement.hook.ts` | Cache keys for `useRequest` are built as **primitive strings**. An array key would compare by reference, miss the cache every render, and loop forever — the comment says so. |
| `activeAuditSubTab` | `:123` | Controlled at hook level so the System browse fetch is gated by `{ enabled: activeAuditSubTab === "system" }`. Real file I/O across up to eight level files must not fire just because the page mounted. |
| `sysLiveRows` | `:134`, capped at `MAX_LIVE_SYSTEM_ROWS = 500` | Newest-first; oldest dropped past the cap. |
| `trafficSeries` | `:316`, capped at `MAX_TRAFFIC_POINTS = 30` | Per-tick **deltas** of the cumulative counters, not the counters themselves. |
| `prevTotalsRef` | `:321` | The delta baseline. Nulled on stream close so re-opening a backgrounded tab never emits a phantom spike from the counter gap. |
| `esRef` / `sysEsRef` | `:319` | Two independent `EventSource` handles. The server tracks them in two separate registries, so one account can hold both. |

### 3.3 Two sub-tabs, two stores

`User Traffic` reads `T_AUDIT_LOGS_DEV` through `GET /audit-logs` and `GET /audit-logs/stats`. `System` reads the log *files* through `GET /audit-logs/system-logs`. They answer different questions and neither can answer the other's: an audit row tells you a request happened and how it ended; only the log lines tell you what the code did in between.

The `System` level filter is one `Select` driving two mutually exclusive request params (`logmanagement.hook.ts`). Values `"0".."7"` mean a `maxPriority` ceiling ("Notice & above"); values prefixed `"lvl:"` mean an exact `level` that overrides the ceiling server-side. `_parseSystemLevelFilter` returns exactly one of the two as defined and the other as `undefined`.

Switching the date away from today automatically turns Live off — the server only ever tails *today's* directory.

### 3.4 SSE lifecycle and the Page Visibility API

The traffic stream is torn down when the tab is backgrounded and re-opened when it returns, freeing the server connection and the poll slot. On return it also fires a catch-up `refetchStats()` / `refetchList()`. A `cancelled` flag guards every callback against a late frame arriving after unmount.

`onError` on either stream sets its live flag to `false` rather than retrying — the browser's own `EventSource` reconnect is left to do its job, and a genuine failure (a `409` because a stream is already open, or the server's `POLL_FAILED` event) surfaces as "not live" instead of a silent retry storm.

---

## 4. Backend implementation

### 4.1 `logger.ts` — the file surface

`Backend/src/utils/logger.ts` exports a class and a **singleton**. Everything in `src/` uses the singleton; `console.*` is banned in production code.

**Levels** are the RFC 5424 eight, numbered 0–7 with `EMERGENCY` at 0. The v5 upgrade renamed the old four: `ERROR 0→3`, `WARN 1→ WARNING 4`, `INFO 2→6`, `DEBUG 3→7`. Public methods: `emergency`, `alert`, `critical`, `error`, `warning`, `notice`, `info`, `debug`, plus three `@deprecated` short aliases — `emerg`, `crit` and `warn`. See [§6.2](#62-loggerwarn-is-a-deprecated-alias--and-so-are-emerg-and-crit).

**Files.** `LOG_BASE_DIR` is `logs/` next to the executable in the compiled exe (`IS_COMPILED`), else under `process.cwd()` — a Windows service can start the exe with cwd anywhere, including `System32`. The daily directory is `logs/YYYY/MM/DD` in `Asia/Manila`, and the filename is the lowercased level: `logs/2026/09/04/warning.log`. At 50 MB it rolls to `warning_1.log`, up to `_999`, then a timestamped escape hatch.

**Timestamps** use `Intl.DateTimeFormat("en-CA", …)` with `hourCycle: "h23"` — *not* `hour12: false`, because some ICU builds map that to the h24 cycle and render midnight as hour `24`, which breaks parsing and sorts the first hour of the day last. That bug was observed in the PKG-compiled production exe. Milliseconds come from `Date` directly, not ICU, so the PKG build has no ICU dependency for them.

**The line format**:

```text
[HOST (S) 10.0.0.4] [2026-09-04 14:22:07.418] [WARNING] [PID:14232] [AuthService.login @ src/services/auth.service.ts] [FUNC] [0078812966528-0448-8401] - Account locked | META: {"username":"[REDACTED]"}
```

**No truncation.** `MAX_SAFESTR_LENGTH` reads `LOG_MAX_SAFESTR_LENGTH` and defaults to **`Infinity`**, so `#safeStringify` never cuts. Set a number only if a specific deployment needs it. Circular structures degrade to `[Circular Reference]` rather than throwing.

**Callsite capture.** When `meta.function`/`file`/`line` are absent and `LOG_CALLSITE` is not `"false"`, the logger throws away an `Error`, walks its stack past every frame containing `logger.ts`, and parses the first foreign frame into function / shortened path / line. Paths are shortened to start at `src/`.

**Write path.** `log()` filters by level, injects the callsite, captures the request id from the ALS store **now** — because by the time the queue drains, the context may belong to a different request — fires the level tap, then pushes to a queue drained sequentially by `#processWriteQueue`, so concurrent writers never interleave partial lines. A write failure logs to `console.error` and is swallowed: the logger can never recurse into itself.

### 4.2 `TraceabilityMiddleware` — id, context, redaction

`Backend/src/middleware/traceability/TraceabilityMiddleware.ts`.

- **Request id** — `req.id = snowflake.nextId()`. Format `0078812966528-0448-8401`: 13 digits ms-since-2024-epoch, 4-digit machine id, 4-digit tail mixing a crypto nonce with the per-ms sequence (`utils/snowflake.ts`). Fixed width, lexicographically sortable, fits `VARCHAR2(64)`. Pure JS — no WASM, no ESM-only dependency, so it survives `bun build --compile`.
- **`X-Request-ID`** response header for non-JSON consumers.
- **`res.json` patch** stamps `body.requestId = req.id` on every JSON body, success or error, with no controller involvement. This is why the success envelope's `requestId` key is always populated.
- **ALS context** — `requestContext.run({ requestId }, () => …)` wraps `next()`. `TraceabilityMiddleware.restoreContext` exists for stream-driven middleware (multer/busboy) whose completion callbacks are created on async resources that predate the `run()` and therefore lose the store.
- **Redaction** — `SENSITIVE_PATTERNS` is a flat substring list over a normalised key (`lowercase`, strip `-_ `): credentials (`password`, `token`, `secret`, `apikey`, `auth`, `otp`, `pin`, `cvv`, `ssn`, `privatekey`, `creditcard`, `cardnumber`) **and** PII (`email`, `firstname`, `lastname`, `fullname`, `phone`, `phonenumber`, `address`, `dateofbirth`, `dob`). Applied to query params and to `POST`/`PUT`/`PATCH` body keys in `createRequestMessage`.
- **No body truncation.** A non-sensitive object value is `JSON.stringify`'d in full: *"Cutting the body defeats traceability; disk space is cheaper than an unreproducible incident"*.

### 4.3 `AuditLogMiddleware` — step 3a

`Backend/src/middleware/traceability/AuditLogMiddleware.ts`. Skips when `AUDIT_LOG_ENABLED=false`, when the path is `/health` (unless `AUDIT_LOG_EXCLUDE_HEALTH=false`), when the path matches `AUDIT_LOG_EXCLUDE_PATHS` (default `/api/v1/audit-logs` — self-exclusion, or the observability page floods its own table), and for every `OPTIONS` preflight.

`_buildRecord` has two non-obvious normalisations:

- **`ENDPOINT` is the canonical route label**, produced by the same `resolveRouteLabel(req)` that RED metrics use, with the `METHOD ` prefix stripped. So the column stores `/api/v1/audit-logs/:requestId/logs`, never a concrete id. That keeps grouping meaningful *and* keeps identifiers out of the table (CWE-200).
- **`USER_ID` is coerced to a number or `null`**. JWT `userId` claims are commonly strings; `insertMany` types each column from the first non-null sample, so one string in a batch of numbers trips `NJS-011` and loses the whole batch.

`_sanitizeParams` **redacts rather than drops**, so an auditor can still tell a sensitive param was present. The key list is deliberately *not* `TraceabilityMiddleware`'s: it is credentials-only, and it is two-tier —

| Tier | Match | Fragments |
| --- | --- | --- |
| 1 | substring of the normalised key | `token`, `password`, `passwd`, `pwd`, `secret`, `apikey`, `credential`, `privatekey`, `bearer`, `jwt`, `signature`, `authorization` |
| 2 | whole token after camelCase/separator split | `auth`, `session`, `pin`, `otp`, `mfa`, `salt` |

Tier 2 exists because substring matching on those would blind the log gratuitously: `author` contains `auth`, `possession` contains `session`, `opinion` contains `pin`, `footprint` contains `otp`, `basalt` contains `salt`. `authToken` tokenises to `["auth","token"]` and matches; `author` tokenises to `["author"]` and does not. Bare `hash`, `key` and `sig` are dropped from both tiers on purpose — the reasoning is written out at `:42-68`.

The value is then JSON-serialised and truncated to **2000 UTF-8 *bytes***, not characters (`truncateUtf8Bytes`). The column is `VARCHAR2(2000)` and on an AL32UTF8 database with `NLS_LENGTH_SEMANTICS = BYTE` that is 2000 bytes; a naïve `.slice(2000)` of CJK or emoji text is up to 8000 bytes and is rejected with `ORA-12899`. The cut point is walked back off any UTF-8 continuation byte so a character is never split.

### 4.4 `AuditLogService`

`Backend/src/services/AuditLogService.ts` — a static class, and the only place that touches both stores.

**Batched persistence**. `insertAsync` pushes to a module-level buffer and flushes when it reaches `FLUSH_MAX = 25` or after `FLUSH_INTERVAL_MS = 1000`, whichever comes first. One `insertMany` round-trip instead of N. The timer is `unref()`'d so an idle buffer never holds the process open, and `server.ts` calls `flushPending()` during graceful shutdown so a `SIGTERM` does not lose the last second of records. A flush failure logs a `warning` and swallows — a DB hiccup must never disturb an HTTP response that already completed.

**`getStats`** computes the availability SLI with 4xx **excluded from the denominator**: `serviced = total − clientError`, `successRate = (success + redirect) / serviced`. A 4xx means the service correctly rejected bad input, not that it failed. `clientErrorRate` and `serverErrorRate` are reported separately as independent shares of *total* traffic, so availability is deliberately **not** `1 − serverErrorRate` — the comment at `:304-310` says so explicitly.

**`getRequestLogs`** sweeps every level file in one day's directory for lines containing `[<requestId>]`, then sorts them by embedded timestamp with a **phase-aware tiebreak** — `[Incoming Request]` ranks 0, `[Handling Request]`/`[FUNC]` rank 1, `[Request Complete]` ranks 2 — so legacy second-precision lines never render as Incoming → Complete → FUNC. Files over **10 MB are skipped entirely** here.

**`getSystemLogs`** is the browse endpoint and takes the opposite decision: it reads a **tail window** of the last `SYSTEM_LOG_MAX_READ_BYTES` (default 5 MB) per file rather than skipping an oversized one, because a busy day's `info.log` routinely exceeds 10 MB and skipping it blanks exactly the day an operator needs. The first, possibly partial, line of a truncated read is dropped, and the file is named in the response's `truncatedFiles[]`. Rows are merged across files, filtered, sorted newest-first, and offset-paginated at ≤200/page.

**Path safety.** `date` is regex-validated to `^\d{4}-\d{2}-\d{2}$`, and then the joined path is resolved and prefix-checked against the base anyway — defence in depth against CWE-22. `exportToZip` goes further and `lstat`s each file (not `stat`) so a symlink is never followed, rejecting anything that is not a plain file inside the resolved directory (`:1030-1052`, CWE-59).

**`deleteRange`** deletes the DB rows first, then removes each day's directory — with a retry after 250 ms and an explicit `stat` verification afterwards, because Windows `EPERM`/`EBUSY` from an AV scanner or an open handle makes `fs.rm({force:true})` return without actually removing anything. Days that survive are returned in `failedDays[]` and surfaced as a toast (`logmanagement.hook.ts`).

### 4.5 Routes

Mounted at `/api/v1/audit-logs` (`routes/index.ts`). Every route is `GET` except the range delete.

| Method & path | Access | Cache | Handler |
| --- | --- | --- | --- |
| `GET /stats` | ADMIN or SUPER_ADMIN | `auditLog` store, key `type=stats:fromDate:toDate` | `AuditLogController.getStats` |
| `GET /export/excel` | SUPER_ADMIN | never | `exportExcel` |
| `GET /export/logs` | SUPER_ADMIN | never | `exportLogs` |
| `GET /stream` | ADMIN or SUPER_ADMIN | never | `stream` (SSE) |
| `GET /system-logs` | ADMIN or SUPER_ADMIN | never | `getSystemLogs` |
| `GET /system-logs/stream` | ADMIN or SUPER_ADMIN | never | `streamSystemLogs` (SSE) |
| `GET /` | ADMIN or SUPER_ADMIN | `auditLog` store, key encodes all seven query dimensions | `getList` |
| `GET /:requestId/export/trace` | SUPER_ADMIN | never | `exportTraceExcel` |
| `GET /:requestId/logs` | ADMIN or SUPER_ADMIN | `auditLog` store, key `requestId:type=requestLogs` | `getRequestLogs` |
| `DELETE /` | SUPER_ADMIN | invalidates the whole `auditLog` namespace | `deleteRange` |

Two orderings are enforced by comment and by construction. **Every static-segment route is declared before `/:requestId/logs`** (`audit-log.route.ts`), or Express would match the literal `stats`, `export`, `stream` and `system-logs` segments as `requestId` values. And **the cache read runs after `authenticate` + `requireAccess`, never before** — serving a cached page to an unauthorised caller is CWE-639.

Three surfaces are deliberately uncached: the two SSE streams (an event stream must never be cached) and `GET /system-logs`, because *"a stale cache could hide the exact NOTICE/CRITICAL line an operator is chasing right now"*.

### 4.6 The two SSE pollers

Both follow the same shape — **one timer per process, not one per connection** — and both live in separate registries so a user can hold both open.

| | Traffic stream | System tail |
| --- | --- | --- |
| Registry | `_auditConnections` Map (`AuditLogController.ts`) | `SystemLogTailService._connections` |
| Interval | `SSE_POLL_INTERVAL_MS = 5000` | `SYSTEM_LOG_STREAM_POLL_MS`, default 5000 |
| Work per tick | one `ORDER BY CREATED_AT DESC FETCH FIRST 1` + one metrics snapshot, fanned out in memory | `readdir` + `stat` per level file, delta reads only |
| Events | `connected`, `heartbeat`, `update`, `error` | `connected`, `heartbeat`, `lines`, `error` |
| Duplicate connection | `409 ConflictError` | `409 ConflictError` |
| Failure ceiling | 5 consecutive errors → `error` event `POLL_FAILED`, clear all, stop | same, `MAX_CONSECUTIVE_ERRORS = 5` |

Neither `stream` nor `streamSystemLogs` is wrapped in `catchAsync` (`audit-log.route.ts`): once the connection is upgraded to an event stream, an HTTP error response crashes with write-after-end. Errors are surfaced as SSE `error` events instead, and the only pre-upgrade rejections (`401`, `409`, and the System stream's invalid-`level` `400`) are written as raw JSON *before* `flushHeaders()`.

`_safeSend` calls `res.flush()` when it exists (`AuditLogController.ts`, `SystemLogTailService.ts`) — `CompressionMiddleware` (step 6) patches gzip onto the response, and without an explicit flush every SSE event sits in the gzip buffer until it fills.

The per-tick cap on the tail is `MAX_ROWS_PER_TICK = 200` (`SystemLogTailService.ts`); the remainder is reported as a `dropped` count rather than silently lost, and the frontend accumulates it into a visible counter (`logmanagement.hook.ts`).

---

## 5. How frontend and backend connect (the contract)

### 5.1 Transport rules

| Concern | Rule |
| --- | --- |
| Base URL | `httpClient` for JSON; `API_BASE_URL_TRIMMED` for the two `EventSource` URLs (`logsmanagement.api.ts`) — Axios cannot consume an SSE stream. |
| Credentials | `withCredentials: true` on the Axios instance and on both `EventSource` constructors, so the HTTP-only JWT cookie travels automatically. |
| CSRF | Injected on `DELETE /audit-logs` only — every other route here is a `GET`, and the double-submit gate only enforces on state-changing verbs. |
| Timeouts | 30 s default; **120 s** explicitly on the three binary exports (`logsmanagement.api.ts`) — generating a 100 000-row workbook is genuinely long-running. |
| Correlation | `X-Request-ID` header **and** a root-level `requestId` in every JSON body. |
| Envelope | Success is exactly five keys: `{ status, code, message, requestId, data }` (`constants/responses/index.ts`). Errors add `title`. See [`error-handling.md`](./error-handling.md) §5.1. |

### 5.2 `GET /api/v1/audit-logs`

**Request** — `?page=&pageSize=&fromDate=&toDate=&method=&statusCategory=&search=`. Defaults: `page=1`, `pageSize=20`, capped server-side at **100** (`AuditLogService.ts`).

**Response — 200**

```json
{
  "status": "success",
  "code": 200,
  "message": "Audit logs fetched successfully.",
  "requestId": "0078812966528-0448-8401",
  "data": {
    "rows": [
      { "ID": 41822, "REQUEST_ID": "0078812966528-0448-8401", "USER_ID": 1,
        "USERNAME": "admin", "METHOD": "GET", "ENDPOINT": "/api/v1/metrics",
        "PARAMS": null, "STATUS_CODE": 200, "STATUS_CATEGORY": "2xx",
        "RESPONSE_TIME_MS": 14, "CLIENT_IP": "10.0.0.9", "SERVER_IP": "10.0.0.4",
        "CREATED_AT": "2026-09-04T06:22:07.418Z" }
    ],
    "total": 41822, "page": 1, "pageSize": 20, "totalPages": 2092
  }
}
```

`400 ValidationError` when `fromDate >= toDate` or either is unparseable (`AuditLogService.ts`).

### 5.3 `GET /api/v1/audit-logs/stats`

`?fromDate=&toDate=`. Defaults to the last 30 days, `toDate` clamped to end-of-day.

```json
{ "total": 41822, "success": 38010, "redirect": 12, "clientError": 3702,
  "serverError": 98, "uniqueUsers": 14, "avgResponseTime": 47,
  "successRate": 99.7, "clientErrorRate": 8.9, "serverErrorRate": 0.2,
  "fromDate": "2026-08-05T00:00:00.000Z", "toDate": "2026-09-04T15:59:59.999Z" }
```

Read `successRate` as **availability** (4xx excluded from the denominator) and the two `*ErrorRate` values as **traffic shares** of the total. They are different denominators on purpose; they will not reconcile arithmetically.

### 5.4 `GET /api/v1/audit-logs/:requestId/logs`

`?date=YYYY-MM-DD`. `requestId` must match the Snowflake shape `^\d{13}-\d{4}-\d{4}$` **or** the legacy `^req_[A-Za-z0-9_-]{1,30}$` — the legacy form is still accepted so historical rows written before the Snowflake migration remain traceable.

```json
{ "data": { "requestId": "0078812966528-0448-8401",
            "lines": ["[HOST (S) 10.0.0.4] [2026-09-04 14:22:07.401] [INFO] …", "…"] } }
```

`400` on a malformed id or date. A day with no directory returns `lines: []`, not a `404`.

### 5.5 `GET /api/v1/audit-logs/system-logs`

| Param | Default | Notes |
| --- | --- | --- |
| `date` | today (Asia/Manila) | `^\d{4}-\d{2}-\d{2}$` |
| `maxPriority` | `5` (NOTICE and above) | integer 0–7; **ignored when `level` is given** |
| `level` | — | exact level name, case-insensitive; `warn` accepted as an alias for `warning` |
| `page` / `pageSize` | `1` / `50` | pageSize capped at 200 |
| `search` | — | case-insensitive substring on the parsed message, capped at 100 chars |

```json
{ "data": {
    "rows": [{ "ts": "2026-09-04 14:22:07.418", "level": "WARNING",
               "machine": "HOST (S) 10.0.0.4", "pid": 14232,
               "location": "AuthService.login @ src/services/auth.service.ts",
               "phase": null, "method": "FUNC",
               "requestId": "0078812966528-0448-8401",
               "message": "Account locked", "meta": "{\"username\":\"[REDACTED]\"}" }],
    "total": 128, "page": 1, "pageSize": 50, "totalPages": 3,
    "truncatedFiles": ["info.log"] } }
```

`400` on an invalid date, an unknown `level`, or a `maxPriority` outside 0–7. A line that does not match the expected shape is **kept**, not dropped: every structured field becomes `null` except `level` (from the filename) and `message` (the raw trimmed line) — `_parseSystemLine` never throws (`AuditLogService.ts`).

### 5.6 The two event streams

**`GET /api/v1/audit-logs/stream`** — no query params.

```text
event: connected
data: {"timestamp":"2026-09-04T06:22:00.000Z","pollIntervalMs":5000}

event: heartbeat
data: {"timestamp":"…","pollCount":7,"metrics":{"red":{…},"totals":{…},"system":{…},"rates":{…}}}

event: update
data: {"timestamp":"…","metrics":{…}}
```

`update` fires only when `MAX(CREATED_AT)` has advanced past this connection's baseline; the baseline itself is locked in on the connection's *first* tick, so a client never receives a replay of history it has not asked for (`AuditLogController.ts`). Both event types carry the metrics payload, so the live charts keep updating even when no new audit rows arrive.

**`GET /api/v1/audit-logs/system-logs/stream?maxPriority=&level=`**

```text
event: connected
data: {"timestamp":"…","maxPriority":5}

event: lines
data: {"timestamp":"…","lines":[{…parsed row…}],"dropped":0}

event: heartbeat
data: {"timestamp":"…","pollCount":12}
```

Both streams answer `409 { status:"error", code:409, message:"…already open for this account.", error:{type:"ConflictError"} }` — a raw body, not the standard envelope, because it is written before the response is upgraded.

Per-connection dispatch is filtered at **file granularity**, never by the line's own embedded `[LEVEL]` bracket (`SystemLogTailService.ts`), so the tail and the browse endpoint can never disagree about which level a line belongs to.

### 5.7 Exports and the retention delete

| Endpoint | Content-Type | Filename |
| --- | --- | --- |
| `GET /export/excel?fromDate=&toDate=` | `…spreadsheetml.sheet` | `audit-logs-<from>-to-<to>.xlsx` — two sheets: *Audit Records* (≤100 000 rows) + *Summary* |
| `GET /export/logs?fromDate=&toDate=` | `application/zip` | `server-logs-<from>-to-<to>.zip`, entries pathed `YYYY/MM/DD/<file>.log` |
| `GET /:requestId/export/trace?date=` | `…spreadsheetml.sheet` | `trace-<safeId>-<date>.xlsx` — *Request Summary* + *Log Trace* |
| `DELETE /?fromDate=&toDate=` | JSON | `{ deletedRows, deletedDays, failedDays[] }` |

Every filename component is regex-sanitised before interpolation into `Content-Disposition` (`AuditLogController.ts`) — a header-injection guard, since the id and dates come from the request.

The trace export is the one export that can `404`: it requires a matching audit **row**, not just log lines (`AuditLogService.ts`).

---

## 6. Technicalities

### 6.1 The request id is a Snowflake, not a random string

`snowflake.nextId()` produces `{13-digit ms since 2024-01-01}-{4-digit machine}-{4-digit tail}` (`utils/snowflake.ts`). Three properties are being bought: it sorts chronologically as a plain string, it survives `bun build --compile` (pure JS, no WASM, no ESM-only import), and it is collision-free across instances via the machine segment — derived from `SNOWFLAKE_MACHINE_ID`, else hashed from the first non-internal IPv4, else `PID % 1024`. The tail mixes a crypto nonce with the per-millisecond sequence so consecutive ids are visually distinct rather than all ending `0000`.

### 6.2 `logger.warn` is a deprecated alias — and so are `emerg` and `crit`

`warn(...)` simply calls `warning(...)` (`logger.ts`) and is marked `@deprecated`, *"will be removed in v6"*. The same is true of `emerg()` → `emergency()` and `crit()` → `critical()`. All new call sites must use the canonical long names.

Two things to know. First, the alias is a *method* alias only — the level key written into the file and used for the file name is always the canonical `WARNING` / `EMERGENCY` / `CRITICAL`. Second, `critical()` carries an explicit comment about why: an earlier version passed the lowercase string `"critical"`, which missed both the `LEVELS` lookup (bypassing the level filter entirely) and the `COLORS` lookup (rendering white), and wrote the literal lowercase word into log lines.

Live code still uses the deprecated aliases — `MetricsService.ts` all call `logger["crit"]`. Functionally correct, stylistically stale.

### 6.3 Nothing is truncated, on purpose

Three separate places could have truncated and deliberately do not:

- `LOG_MAX_SAFESTR_LENGTH` defaults to `Infinity` (`logger.ts`).
- Request/response body values in the trace line are stringified in full (`TraceabilityMiddleware.ts`).
- The audit `PARAMS` column *is* capped, but at 2000 **bytes** and only because the Oracle column is `VARCHAR2(2000)` — it is a storage constraint, not an editorial one, and it redacts rather than drops so the shape survives.

The stated reasoning is that disk is cheaper than an unreproducible incident. If a deployment genuinely needs a cap, `LOG_MAX_SAFESTR_LENGTH` is the one knob.

### 6.4 Callsite capture costs an `Error` per log line

`#injectCallSite` (`logger.ts`) constructs `new Error()` on **every** call that does not already carry `meta.function`/`file`/`line`, purely to read `.stack`. That is the single most expensive thing the logger does. `LOG_CALLSITE=false` disables it. It is on by default because a log line that says *what* happened but not *where* is half a log line.

The frame is chosen by skipping the first two stack entries and then finding the first line that does not mention `logger.ts` — with three separators checked (`utils/logger.ts`, `\utils\logger.ts`, `/utils/logger.ts`) so it works on Windows and POSIX alike.

### 6.5 The write queue is sequential, and that is the concurrency model

`writeQueue` + `isWriting` (`logger.ts`) serialise every `fs.appendFile`. Two consequences: partial lines can never interleave, and the logger is a single-writer bottleneck per process. Under clustering each worker has its own singleton, its own queue, and its own `appendFile` calls into the *same* daily files — POSIX `O_APPEND` makes small appends atomic, which is what keeps that safe.

The request id is captured at **enqueue** time, not at drain time, precisely because the drain happens later and may run under a different request's ALS context.

### 6.6 The audit write is fire-and-forget, and the tests have to stub it

`setImmediate(() => AuditLogService.insertAsync(record))` (`AuditLogMiddleware.ts`) is not awaited by anything. In `Backend/test/server/setup.ts` a global `beforeAll` stubs `AuditLogService.insertAsync` for the entire suite, and the comment explains why: without it, every one of the ~3000 test requests would try to acquire a real Oracle connection with a 15 s connect timeout and 3 retries, and the background retry loop starves the event loop until unrelated requests start timing out. Suites that specifically test `AuditLogService` layer their own `vi.spyOn` on top of that outer stub.

This is worth knowing before you write a test that asserts on audit rows: the default environment has no audit persistence at all.

### 6.7 Two redaction lists, and the difference is the point

`TraceabilityMiddleware.isSensitiveKey` redacts PII (`email`, names, `phone`, `dob`) as well as credentials, because a log *line* is free-text telemetry with a long retention. `AuditLogMiddleware.isSensitiveParamKey` does not, because the audit `PARAMS` column is forensic evidence — an over-redacted audit row is a silent data loss nobody notices until they need it. The audit list is explicitly documented as *not* reusing the traceability list for exactly this reason (`AuditLogMiddleware.ts`).

`isSensitiveKey` and `redactValue` are exported from `TraceabilityMiddleware` so a future consumer of `res.locals.body` can redact captured *response* JSON with identical rules rather than re-implementing the matching.

### 6.8 Observability excludes itself, in three places

| Exclusion | Where | Why |
| --- | --- | --- |
| `/api/v1/audit-logs` from the audit table | `AuditLogMiddleware.ts` (`AUDIT_LOG_EXCLUDE_PATHS`) | the page polls its own list every SSE tick — self-referencing flood |
| `/api/v1/audit-logs` + `/api/v1/metrics` from RED metrics | `routeLabel.ts` (`METRICS_EXCLUDE_PATHS`) | observer effect; and `/stream`'s `res.finish` fires only on close, so its "duration" is the whole session and would poison p95/p99/apdex |
| `OPTIONS` from both | `AuditLogMiddleware.ts`, `routeLabel.ts` | preflights are answered before routing, so `req.route` is never set and they would all aggregate as `UNMATCHED` |
| `/health` from log lines and audit rows | `LOG_EXCLUDE_HEALTH`, `AUDIT_LOG_EXCLUDE_HEALTH` | a liveness probe every few seconds is pure noise |

### 6.9 The `search` filter is a full scan

`AuditLogService.getList` builds `$or: [{USERNAME:{$regex}}, {CLIENT_IP:{$regex}}, {REQUEST_ID:{$regex}}]`, plus an exact `USER_ID` equality only when the term is all digits — because `$regex` is invalid on a `NUMBER` column. None of those three columns is indexed, so a search over a large table is a `REGEXP_LIKE` full scan behind a `120 s` cache TTL.

The input *is* hardened against ReDoS: trimmed, sliced to 100 characters, and every regex metacharacter escaped (`:223-229`, CWE-1333). If search performance becomes a problem the fix is an index or a different predicate, not removing the escape.

### 6.10 `getRequestLogs` skips big files; `getSystemLogs` truncates them

The same codebase makes opposite calls for a reason. A request trace is a needle hunt — if `info.log` is over 10 MB the day is pathological and scanning it inline would block the event loop, so it is skipped. A system browse is a "show me what happened" view — skipping the biggest file blanks exactly the day the operator cares about, so it reads the last 5 MB and *tells the client* which files were truncated.

Both are per-file caps read at call time, so a deployment can raise `SYSTEM_LOG_MAX_READ_BYTES` without a code change; the 10 MB trace cap is a hard-coded constant with no env override.

### 6.11 Environment variables this feature depends on

| Variable | Required | Default | Effect |
| --- | --- | --- | --- |
| `LOG_LEVEL` | no | `INFO` | RFC 5424 ceiling. Accepts all eight names case-insensitively, plus legacy `WARN` → `WARNING` (`logger.ts`). |
| `ENABLE_CONSOLE_LOGS` | no | on unless `NODE_ENV=production` | `"false"` forces off; `"true"` or `DOCKER_CONTAINER=true` forces on (`logger.ts`). |
| `LOG_MAX_SAFESTR_LENGTH` | no | **`Infinity`** | Serialised-value cap. Leave unset for no truncation. |
| `LOG_CALLSITE` | no | `true` | Function/file/line capture. `false` skips the per-line `new Error()`. |
| `LOG_EXCLUDE_HEALTH` | no | `false` | `true` drops `/health` from log lines. |
| `LOG_EXCLUDE_URLS` | no | — | Comma-separated substrings; matching URLs produce no log lines. |
| `SNOWFLAKE_MACHINE_ID` | no | hashed IPv4, else `PID % 1024` | 0–1023. Set it explicitly in a multi-host deployment. |
| `AUDIT_LOG_ENABLED` | no | `true` | `false` disables DB persistence; file logs continue. |
| `AUDIT_LOG_EXCLUDE_HEALTH` | no | `true` | Excludes `/health` from audit rows. |
| `AUDIT_LOG_EXCLUDE_PATHS` | no | `/api/v1/audit-logs` | Comma-separated path prefixes. |
| `AUDIT_LOG_STORAGE` | no | `auto` | `db` \| `file` \| `auto`. See [§2.5](#25-where-an-audit-record-actually-lands). |
| `AUDIT_LOG_TABLE` | no | `T_AUDIT_LOGS_DEV` (`T_AUDIT_LOGS` in production) | Table-name override. |
| `SYSTEM_LOG_MAX_READ_BYTES` | no | `5242880` | Tail-window size per file for `GET /system-logs`. Documented in `.env.example`. |
| `SYSTEM_LOG_STREAM_POLL_MS` | no | `5000` | Live-tail poll interval. Documented in `.env.example`. |
| `METRICS_EXCLUDE_PATHS` | no | `/api/v1/audit-logs,/api/v1/metrics` | Shared with RED metrics; parsed once at module load. |
| `TRUST_PROXY` | no | `false` | Without it `req.ip` is the proxy's, so `CLIENT_IP` is wrong on every audit row. |
| `LOG_RETENTION_DAYS` | — | `90` in `.env.example` | The cron leader's `LogRetentionService` deletes `logs/YYYY/MM/DD` directories older than this. The audit database table is still purged manually through the Retention tab. |

### 6.12 Known documentation drift

The code is the authority. These are places where prose disagreed with it on 2026-09-04. Rows 1, 2 and 4-6 are resolved and were removed; rows 3, 7 and 8 were not re-checked.

| # | Location | Says | Code actually does |
| --- | --- | --- | --- |
| 3 | `Backend/CLAUDE.md` (RFC 5424 table) | recommends `logger.emerg(...)` and `logger.crit(...)` as the canonical calls | Both are `@deprecated` aliases (`logger.ts`). The canonical methods are `logger.emergency(...)` and `logger.critical(...)`. The table names the *levels* `EMERG`/`CRIT`; the code's level keys are `EMERGENCY`/`CRITICAL`. |
| 7 | `AuditLogService.ts` header comment on `PARAMS` (`sql/01_schema.sql`) | "Sanitised query params JSON (sensitive keys **stripped**, truncated to 2000)" | Sensitive keys are **redacted, not stripped** — the key survives with the value `"[REDACTED]"` (`AuditLogMiddleware.ts` documents the deliberate change). The 2000 is bytes, not characters. |
| 8 | `AuditLogService.exportToZip` | archives `logs/YYYY/MM/DD/*.log` | In `AUDIT_LOG_STORAGE=file` / `auto-file` mode the audit trail lives at `logs/Main/YYYY/MM/DD/audit.log` (`audit.log.file.model.ts`), which is **not** under the day directory the ZIP walks — so the "server logs" export silently omits the file-mode audit trail. `deleteRange` is unaffected (the file model handles its own day-directory removal). |

---

## 7. Security

### 7.1 What is done well

| Control | Implementation | Class addressed |
| --- | --- | --- |
| Credential redaction in log lines | `SENSITIVE_PATTERNS` over normalised keys — 15 credential fragments plus 9 PII fragments; applied to query params and to every `POST`/`PUT`/`PATCH` body key | CWE-532, CWE-359 |
| Credential redaction in audit `PARAMS` | Two-tier matcher; redacts the value, keeps the key so the request shape survives | CWE-532, CWE-200 |
| No identifiers in `ENDPOINT` | Canonical parameterised route label (`/:requestId/logs`), never the concrete path; unmatched requests aggregate under `UNMATCHED` | CWE-200, CWE-400 (label cardinality) |
| Path traversal defence, read side | `date` regex-validated **and** the resolved path prefix-checked against the base (`AuditLogService.ts`) | CWE-22 |
| Symlink defence, export side | `fs.lstat` (never `stat`), `isFile()` check, and a resolved-prefix check before every `archive.file` | CWE-59, CWE-22 |
| ReDoS defence on search | Trim → 100-char slice → escape every regex metacharacter before it reaches `$regex` | CWE-1333 |
| Operator-injection defence | The `$or` is built server-side from escaped strings; `USER_ID` equality only when the term is all digits, because `$regex` on a `NUMBER` column is invalid | CWE-943, CWE-20 |
| Authorisation before cache | `authenticate` → `requireAccess` → `CacheMiddleware.read` → controller, in that order on every cached route | CWE-639 |
| Destructive operations gated twice | `DELETE /audit-logs` requires `SUPER_ADMIN` **and** a valid CSRF token; the UI adds a three-step stepper with an explicit confirmation checkbox | CWE-352, CWE-285 |
| Header-injection defence on downloads | Every interpolated `Content-Disposition` component is regex-sanitised (`[^A-Za-z0-9_-]` / `[^0-9\-]`) | CWE-113 |
| Log integrity under failure | Sequential write queue; a failed write falls back to `console.error` and never recurses into the logger | CWE-778 (partial) |
| Byte-accurate column budget | `truncateUtf8Bytes` walks back off UTF-8 continuation bytes | prevents `ORA-12899` and `U+FFFD` corruption |

### 7.2 Residual risks and things to know before shipping

1. **Log files are plaintext on disk with no access control of their own.** They contain redacted request bodies, but redaction is a *key-name* heuristic: a sensitive value under an unrecognised key name (`x`, `payload`, `data`) is written in full. Filesystem permissions on `logs/` are the real control.
2. **`ADMIN` can read every audit row and every log line.** `GET /`, `/stats`, `/:requestId/logs`, `/system-logs` and both streams are `ADMIN`-or-above; only the exports and the delete are `SUPER_ADMIN`. Log lines routinely contain other users' request shapes. If your deployment has many `ADMIN`s, tighten these predicates.
3. **`deleteRange` is unrecoverable and has no dry-run.** It deletes DB rows *first*, then day directories. A partial failure leaves rows gone and files present, reported only via `failedDays[]`. There is no audit row recording that the deletion happened — the request that performs it is on the excluded path list.
4. **The `auto` → `file` storage downgrade is silent and permanent for the process.** A deployment whose Oracle table is dropped keeps serving `200`s while quietly writing its audit trail to a text file that the ZIP export does not archive (drift #8). `AuditLogModel.storageInfo()` is the only signal.
5. **The audit trail is append-only by convention, not by grant.** Nothing in the schema prevents `UPDATE`/`DELETE` on `T_AUDIT_LOGS_DEV` by the application user — indeed `deleteRange` requires that grant. A tamper-evident audit trail would need either a separate append-only DB user or a row signature like the one `T_ADMINS_DEV` carries (see [`authentication.md`](./authentication.md) §4.5).
6. **No log integrity check.** Unlike admin rows, log lines and audit rows carry no HMAC. Someone with filesystem or DB write access can edit history undetectably.
7. **Anonymous requests write `USER_ID: null`, `USERNAME: null`.** Only `CLIENT_IP` identifies them — and `CLIENT_IP` is `req.ip`, which is the *proxy's* address unless `TRUST_PROXY` is set correctly. Misconfigured, every audit row records the load balancer.
8. **The `Excel` export caps at 100 000 rows** (`AuditLogService.ts`) with no indication in the response that truncation occurred. A range wider than that silently exports a prefix.

---

## 8. Verification Q&A

Evidence is cited, not executed — every entry below is marked **not run** unless stated otherwise. Backend suites are Vitest + Supertest under `Backend/test/`.

> **Q:** Does `logger.warn` still work after the RFC 5424 rename?
> **A:** Yes — it is a deprecated alias that delegates to `warning()`.
> **Evidence:** `Backend/test/server/unit/utils/logger.test.ts` — *"retains warn() as a deprecated backward-compatible alias for warning()"*. `:7` asserts all eight canonical level methods exist. _Status: not run._

> **Q:** Does a 4xx/5xx completion get logged at `ERROR` rather than `INFO`?
> **A:** Yes. `logCompletedRequest` picks the level from `res.statusCode >= 400` (`logger.ts`), and it attaches `statusCode` + `durationMs` so an entry in `error.log` is diagnosable.
> **Evidence:** `logger.test.ts` — *"logCompletedRequest uses ERROR level for 4xx/5xx status"*. _Status: not run._

> **Q:** Are the audit-log routes actually role-gated, or does `authenticate` alone let any account through?
> **A:** Gated. Reads require `ADMIN`/`SUPER_ADMIN`; exports and the delete require `SUPER_ADMIN`.
> **Evidence:** `Backend/test/server/integration/audit-log/audit-log.test.ts`: *"returns 403 for USER"* on `/stats`; *"returns 403 for ADMIN (SUPER_ADMIN only route)"* on `/export/excel`, with the same case for `/export/logs`, the trace export and `DELETE`. Further cases in the file cover the unauthenticated 401 and assert `440` for an expired token. _Status: not run._

> **Q:** Is `DELETE /audit-logs` protected by CSRF as well as by role?
> **A:** Yes, both.
> **Evidence:** `audit-log.test.ts`: *"returns 403 when CSRF token is absent (even with valid auth)"* and *"returns 403 when CSRF token is forged"*, plus a positive case with a valid token. _Status: not run._

> **Q:** Do the static-segment routes get captured by `/:requestId/logs`?
> **A:** No — declaration order prevents it.
> **Evidence:** `audit-log.test.ts`: *"/stats is NOT captured by /:requestId/logs — getStats is called, not getRequestLogs"*, with a matching case for `/export/excel`. Both assert on which service method was invoked, not just on the status. _Status: not run._

> **Q:** Does the `search` param survive regex metacharacters without a 500?
> **A:** Yes — the term is escaped before it reaches `$regex`.
> **Evidence:** `audit-log.test.ts`: *"returns 200 when search param contains regex-special characters"*, with further cases for a plain string, a numeric string (which additionally triggers the `USER_ID` equality branch), a search combined with a date range, and forwarding of the param to the service. They form a named regression suite. _Status: not run._

> **Q:** Does every audit-log response carry the correlation id?
> **A:** Yes, including the binary exports.
> **Evidence:** `audit-log.test.ts` (*"X-Request-ID is present even on binary response"*). _Status: not run._

> **Q:** Does the `auto` storage mode really fall back to the file model on the first Oracle failure, and stay there?
> **A:** Yes — the downgrade is permanent for the process lifetime.
> **Evidence:** `Backend/test/server/unit/models/auditLogStorage.test.ts` covers the mode state machine; `auditLogFileModel.test.ts` covers the JSON-lines writer and its read/scan methods. _Status: not run._

> **Q:** Do the stats category counts reconcile with the total?
> **A:** They do, and an inflated total is a deliberate visible signal of uncategorised rows rather than a silently dropped request.
> **Evidence:** `Backend/test/server/unit/models/auditLogReduce.test.ts` exercises `_reduceCategoryGroups` as a pure function, including the `CHAR`-padded `'4xx   '` trim guard (`audit.log.model.ts`). _Status: not run._

> **Q:** Is the two-tier `PARAMS` redaction tested — specifically that `author` is *not* redacted while `authToken` is?
> **A:** **⚠ No test covers this.** There is no `AuditLogMiddleware` unit test anywhere under `Backend/test/`.
> *Proposed:* a table-driven unit test over `AuditLogMiddleware._isSensitiveParamKey` asserting `true` for `access_token`, `myAPIKey`, `pinCode`, `session_id` and `false` for `author`, `authorName`, `pinned`, `footprint`, `basalt`, `rowHash`, `sortKey`, `eSign` — every one of which is named in the design comment above the method and none of which is currently pinned by a test. _Status: not run._

> **Q:** Is `truncateUtf8Bytes` correct for multi-byte input — does it ever emit `U+FFFD`?
> **A:** **⚠ No test covers this.** The function is exercised only indirectly through `_sanitizeParams`, which has no test either.
> *Proposed:* assert that a 700-character CJK string truncates to ≤2000 bytes, that the result round-trips through `Buffer.from(x,"utf8").toString("utf8")` unchanged, and that it contains no `�`. _Status: not run._

> **Q:** Does the SSE live tail read only the delta, and does it survive a midnight rollover and a file rotation?
> **A:** **⚠ No test covers this.** There is no `SystemLogTailService` test file. (`Backend/test/unit/ScopedSsePoller.test.ts` exists but targets a different, generic poller.)
> *Proposed:* point a `SystemLogTailService` instance at a temp fixture directory via its `{ logBaseDir }` constructor option — which exists precisely for this (`SystemLogTailService.ts`) — then (a) append lines and assert only the new ones dispatch, (b) truncate a file below its stored offset and assert the reset to 0, (c) change the resolved day directory and assert offsets are discarded. _Status: not run._

> **Q:** Is the `getSystemLogs` path guard effective against `date=../../..`?
> **A:** **⚠ No test covers this**, though the guard is doubled (regex + resolved-prefix check) and `getSystemLogs` takes an explicit `{ logBaseDir }` parameter specifically so a test can point it at a fixture without mutating a global (`AuditLogService.ts`).
> *Proposed:* assert `400 AUDIT_LOG_INVALID_DATE_FORMAT` for `date` values `"../../etc"`, `"2026-09-04/.."`, and `"2026-9-4"`. _Status: not run._

> **Q:** Does the frontend correctly gate the System sub-tab fetch behind visibility?
> **A:** **⚠ No test covers this.** The only frontend test file outside `node_modules` is `Frontend/test/unit/money.test.ts`; there is no `logmanagement.hook` test.
> *Proposed:* render the hook with a stubbed `systemLogApi.list`, assert it is not called while `activeAuditSubTab === "user-traffic"`, then assert exactly one call after switching to `"system"` — which would pin the `{ enabled: … }` guard at `logmanagement.hook.ts`. _Status: not run._

### Coverage summary

**Test-backed:** the logger's level surface and the `warn` alias; the `ERROR`-on-4xx/5xx completion rule; the full authorisation matrix across all ten audit routes (401/403/440); CSRF enforcement on the range delete; route-ordering correctness for every static segment; the `search` regression suite including regex metacharacters; `X-Request-ID` presence on JSON and binary responses; the storage-mode state machine and the file fallback model; the stats reconciliation arithmetic.

**Gaps:** (a) `AuditLogMiddleware` has no unit test at all — the two-tier redaction matcher and the UTF-8 byte truncation, both of which are intricate and both of which fail silently when wrong, are unpinned; (b) `SystemLogTailService` has no test, so delta reading, rotation reset and midnight rollover are asserted only by reading the source; (c) the `getSystemLogs` traversal guard is untested despite the code being explicitly shaped to make that test easy; (d) the entire frontend surface — both SSE lifecycles, the visibility gating, the delta-bucket baseline logic — is untested.

---

*Diagrams render in GitHub, GitLab, Obsidian and VS Code preview. For a PDF, pre-render the ```mermaid blocks with `bunx @mermaid-js/mermaid-cli -i diagram.mmd -o diagram.svg` and embed the images.*
