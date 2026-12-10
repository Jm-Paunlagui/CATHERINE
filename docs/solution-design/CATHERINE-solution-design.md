# CATHERINE — Solution Design

> **Generated** 2026-12-10 by `Backend/scripts/export-solution-design.ts` from
> `Backend/src/constants/architectureModel.ts` and `runtimeModel.ts` (the models behind Support → Architecture / Runtime).
> Do not edit by hand — change the model, then run `bun run docs:solution-design` in `Backend/`.

## Contents

1. [Solution overview](#1-solution-overview)
2. [Architecture view](#2-architecture-view)
3. [Runtime view](#3-runtime-view)
4. [Machine-readable exports](#4-machine-readable-exports)

## 1. Solution overview

CATHERINE — project-agnostic Express + React template. Browser clients use a statically exported Next.js frontend that calls a clustered Express 5 API under `/api/v1`; the API reaches Oracle only through Mira (`@paunlagui/mira`) on two pools, and runs on Windows as a WinSW service.

### 1.1 Technology stack

| Tier | Technology |
| --- | --- |
| backend | Bun, Express 5 (class-based OOP), node-cron, cluster, OracleDB via Mira (@paunlagui/mira), ExcelJS, nodemailer, argon2, Bun (runtime; .exe via bun build --compile) |
| frontend | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, static export, axios |
| database | Oracle — pools appDb (interactive) and appDbBulk (bulk) |

### 1.2 Design principles

- **Layered request path** — every call passes the fixed 13-step middleware chain (order is load-bearing), then route-level auth, cache and the single error funnel.
- **Route → Controller → Service → Model** inside each API module; cross-cutting engines live in shared services.
- **Oracle via Mira only** — bind variables everywhere; interactive (`appDb`) and bulk (`appDbBulk`) pools are isolated so exports and purges cannot starve interactive traffic.
- **Clustered runtime** — a primary supervises HTTP workers and owns shared state (rate-limit counters, lockouts, revoked sessions, cache sync) over IPC; schedulers run on the cron leader only.
- **Fail safe** — health/readiness probes, breakers, watchdogs, graceful drain with a forced-exit failsafe, signed backups verified before restore.

### 1.3 Model conventions

| Item | Rule |
| --- | --- |
| nodeId | `<layer-prefix>.<name>: actor, fe, edge, api, svc, rt, db/tbl, ext` |
| edgeId | `<source>-><target>; direction = initiator → callee (data may flow back on the same edge)` |
| flowStep | `edge names the edge used; reverse=true means the step travels the edge backwards (a response or callback)` |
| files | `paths are relative to the workspace root that contains Backend/ and Frontend/` |

## 2. Architecture view

Static structure: who uses the system, the frontend, the Express edge, the API modules, shared services, Oracle data, external dependencies and the runtime band underneath.

> CATHERINE — project-agnostic Express + React template — map verified **2026-11-03**. 50 components, 97 connections, 12 flows.

### 2.1 Layers

| Layer | Components | Responsibility |
| --- | ---: | --- |
| Actors | 2 | People who drive the system. |
| Frontend | 7 | Next.js 16 App Router + React 19 + TypeScript + Tailwind v4, three-layer features (.api.ts / .hook.ts / .view.tsx), static export for IIS. |
| Express edge | 8 | app.ts 13-step middleware chain plus route-level auth, cache and the global error funnel. |
| API modules | 9 | Route → Controller → Service → Model, one node per /api/v1 mount. Project services live inside their module. |
| Shared services | 9 | Cross-cutting engines and utilities used by several modules. |
| Runtime & schedulers | 6 | server.ts: cluster primary, HTTP workers, leader-only schedulers. |
| Oracle data | 6 | Two pools (appDb, appDbBulk) via Mira (@paunlagui/mira); table groups in the app schema. |
| External | 3 | SMTP relay and the local filesystem. |

### 2.2 Diagrams

**Layer context** — how the layers talk to each other (connection kinds and counts).

```mermaid
flowchart LR
    L_actor["<b>Actors</b><br/><small>2 components</small>"]:::actor
    L_frontend["<b>Frontend</b><br/><small>7 components</small>"]:::frontend
    L_edge["<b>Express edge</b><br/><small>8 components</small>"]:::edge
    L_api["<b>API modules</b><br/><small>9 components</small>"]:::api
    L_service["<b>Shared services</b><br/><small>9 components</small>"]:::service
    L_runtime["<b>Runtime & schedulers</b><br/><small>6 components</small>"]:::runtime
    L_data["<b>Oracle data</b><br/><small>6 components</small>"]:::data
    L_external["<b>External</b><br/><small>3 components</small>"]:::external
    L_actor -->|"HTTP / REST ×2"| L_frontend
    L_frontend -->|"HTTP / REST ×2, Server-Sent Events ×1"| L_edge
    L_edge -->|"HTTP / REST ×13"| L_api
    L_edge -->|"Cluster IPC ×2, In-process call ×1"| L_runtime
    L_edge -->|"SQL (bind vars) ×1"| L_data
    L_edge -->|"In-process call ×1"| L_service
    L_api -->|"In-process call ×7"| L_edge
    L_api -->|"SQL (bind vars) ×11"| L_data
    L_api -->|"In-process call ×13"| L_service
    L_api -->|"In-process call ×1"| L_runtime
    L_api -->|"Filesystem ×1"| L_external
    L_service -->|"SMTP ×1, Filesystem ×2"| L_external
    L_service -->|"SQL (bind vars) ×5"| L_data
    L_service -->|"Server-Sent Events ×1"| L_frontend
    L_service -->|"Cluster IPC ×1"| L_runtime
    L_runtime -->|"In-process call ×1"| L_edge
    L_runtime -->|"Scheduled trigger ×1, In-process call ×3"| L_service
    L_runtime -->|"Filesystem ×1"| L_external
    L_runtime -->|"SQL (bind vars) ×1"| L_data
    classDef actor fill:#f59e0b33,stroke:#f59e0b,stroke-width:2px,color:#111
    classDef frontend fill:#38bdf833,stroke:#38bdf8,stroke-width:2px,color:#111
    classDef edge fill:#a78bfa33,stroke:#a78bfa,stroke-width:2px,color:#111
    classDef api fill:#34d39933,stroke:#34d399,stroke-width:2px,color:#111
    classDef service fill:#2dd4bf33,stroke:#2dd4bf,stroke-width:2px,color:#111
    classDef runtime fill:#fb923c33,stroke:#fb923c,stroke-width:2px,color:#111
    classDef data fill:#f472b633,stroke:#f472b6,stroke-width:2px,color:#111
    classDef external fill:#94a3b833,stroke:#94a3b8,stroke-width:2px,color:#111
```

**Component detail** — every component and connection, coloured by kind. Labels for each connection are in the interface catalogue below.

```mermaid
flowchart LR
    subgraph L_actor["Actors"]
        direction TB
        actor_user["<b>User</b><br/><small>role USER</small>"]:::actor
        actor_admin["<b>Admin / Super Admin</b><br/><small>ADMIN · SUPER_ADMIN</small>"]:::actor
    end
    subgraph L_frontend["Frontend"]
        direction TB
        fe_spa["<b>Next.js app shell</b><br/><small>App Router ? AppProviders</small>"]:::frontend
        fe_router["<b>Route groups & guards</b><br/><small>App Router ? ProtectedRoute</small>"]:::frontend
        fe_http["<b>HttpClient</b><br/><small>axios ? CSRF ? refresh</small>"]:::frontend
        fe_sse["<b>Live stream hooks</b><br/><small>EventSource</small>"]:::frontend
        fe_auth["<b>Auth views</b><br/><small>features/auth</small>"]:::frontend
        fe_sysadmin["<b>System Admin</b><br/><small>features/systemadmin</small>"]:::frontend
        fe_support["<b>Support</b><br/><small>changelog · docs · system maps</small>"]:::frontend
    end
    subgraph L_edge["Express edge"]
        direction TB
        edge_chain["<b>Middleware chain</b><br/><small>app.ts · 13 ordered steps plus 2a</small>"]:::edge
        edge_guard["<b>Abuse guards</b><br/><small>steps 2 · 3b · 11 · 12</small>"]:::edge
        edge_trace["<b>Traceability & metrics</b><br/><small>steps 3 · 3a · 5 · 5a</small>"]:::edge
        edge_csrf["<b>CSRF</b><br/><small>step 9 · csrf-csrf</small>"]:::edge
        edge_router["<b>/api/v1 router</b><br/><small>routes/index.ts</small>"]:::edge
        edge_auth["<b>AuthMiddleware</b><br/><small>JWT cookie · RBAC</small>"]:::edge
        edge_cache["<b>Response cache</b><br/><small>CacheMiddleware · SingleFlight</small>"]:::edge
        edge_error["<b>Error funnel</b><br/><small>AppError · catchAsync</small>"]:::edge
    end
    subgraph L_api["API modules"]
        direction TB
        api_platform["<b>Platform</b><br/><small>/health · /csrf · /client</small>"]:::api
        api_auth["<b>Auth</b><br/><small>/auth</small>"]:::api
        api_admin["<b>Access Control</b><br/><small>/admin-management</small>"]:::api
        api_integrity["<b>Integrity Center</b><br/><small>/integrity</small>"]:::api
        api_purge["<b>Data Purge & Restore</b><br/><small>/data-purge</small>"]:::api
        api_audit["<b>Logs</b><br/><small>/audit-logs</small>"]:::api
        api_metrics["<b>Metrics & Alerts</b><br/><small>/metrics</small>"]:::api
        api_support["<b>Changelog & Dev Docs</b><br/><small>/changelog · /dev-docs</small>"]:::api
        api_architecture["<b>System maps</b><br/><small>/architecture</small>"]:::api
    end
    subgraph L_service["Shared services"]
        direction TB
        svc_crypto["<b>CryptoVault</b><br/><small>HMAC · argon2 · 3DES</small>"]:::service
        svc_tamper["<b>Tamper detection</b><br/><small>TamperDetectionService</small>"]:::service
        svc_excel["<b>Excel I/O</b><br/><small>ExcelJS</small>"]:::service
        svc_email["<b>Email subsystem</b><br/><small>SharedTransporter · protection</small>"]:::service
        svc_sse["<b>SSE infrastructure</b><br/><small>ScopedSsePoller</small>"]:::service
        svc_wrapper["<b>Mira (@paunlagui/mira)</b><br/><small>Mongo-style Oracle API</small>"]:::service
        svc_backup["<b>Backup subsystem</b><br/><small>store · archive · token · restore</small>"]:::service
        svc_logger["<b>Logger</b><br/><small>daily rotation</small>"]:::service
        svc_schedstate["<b>Scheduler state</b><br/><small>SchedulerStateService</small>"]:::service
    end
    subgraph L_data["Oracle data"]
        direction TB
        db_app["<b>appDb pool</b><br/><small>interactive · gates readiness</small>"]:::data
        db_appbulk["<b>appDbBulk pool</b><br/><small>exports · purge · backup</small>"]:::data
        tbl_people["<b>Identity & admins</b><br/><small>T_USERS_DEV · T_ADMINS_DEV</small>"]:::data
        tbl_config["<b>System config</b><br/><small>key/value switches</small>"]:::data
        tbl_audit["<b>Audit & alerts</b><br/><small>T_AUDIT_LOGS_DEV · T_SERVER_ALERT_*</small>"]:::data
        tbl_gov["<b>Two-person governance</b><br/><small>BACKUP_*</small>"]:::data
    end
    subgraph L_external["External"]
        direction TB
        ext_smtp["<b>SMTP relay</b><br/><small>corporate mail</small>"]:::external
        ext_fs["<b>Filesystem</b><br/><small>db-backup/ · dev-docs/ · data/</small>"]:::external
        ext_logs["<b>Log files</b><br/><small>logs/YYYY/…</small>"]:::external
    end
    subgraph L_runtime["Runtime & schedulers"]
        direction TB
        rt_primary["<b>Cluster primary</b><br/><small>ClusterSupervisor</small>"]:::runtime
        rt_workers["<b>HTTP workers</b><br/><small>server.ts → app.ts</small>"]:::runtime
        rt_rpc["<b>Cluster RPC hub</b><br/><small>shared state over IPC</small>"]:::runtime
        rt_alerts["<b>Alerting</b><br/><small>MetricsStore · AlertNotifier</small>"]:::runtime
        rt_backupsched["<b>Scheduled DB backup</b><br/><small>BackupScheduleService</small>"]:::runtime
        rt_runmarker["<b>Restart marker & boot emails</b><br/><small>ServerRunMarker · StartupNotifier</small>"]:::runtime
    end
    actor_user ==> fe_spa
    linkStyle 0 stroke:#38bdf8
    actor_admin ==> fe_spa
    linkStyle 1 stroke:#38bdf8
    fe_spa --> fe_router
    linkStyle 2 stroke:#94a3b8
    fe_router --> fe_auth
    linkStyle 3 stroke:#94a3b8
    fe_router --> fe_sysadmin
    linkStyle 4 stroke:#94a3b8
    fe_router --> fe_support
    linkStyle 5 stroke:#94a3b8
    fe_auth --> fe_http
    linkStyle 6 stroke:#94a3b8
    fe_sysadmin --> fe_http
    linkStyle 7 stroke:#94a3b8
    fe_support --> fe_http
    linkStyle 8 stroke:#94a3b8
    fe_sysadmin --> fe_sse
    linkStyle 9 stroke:#94a3b8
    fe_http ==> edge_chain
    linkStyle 10 stroke:#38bdf8
    fe_sse -.-> edge_chain
    linkStyle 11 stroke:#e879f9
    fe_spa --> fe_http
    linkStyle 12 stroke:#94a3b8
    fe_spa ==> edge_chain
    linkStyle 13 stroke:#38bdf8
    edge_chain --> edge_guard
    linkStyle 14 stroke:#94a3b8
    edge_chain --> edge_trace
    linkStyle 15 stroke:#94a3b8
    edge_chain --> edge_csrf
    linkStyle 16 stroke:#94a3b8
    edge_chain --> edge_router
    linkStyle 17 stroke:#94a3b8
    edge_router --> edge_auth
    linkStyle 18 stroke:#94a3b8
    edge_router --> edge_error
    linkStyle 19 stroke:#94a3b8
    edge_router ==> api_platform
    linkStyle 20 stroke:#38bdf8
    edge_router ==> api_auth
    linkStyle 21 stroke:#38bdf8
    edge_router ==> api_support
    linkStyle 22 stroke:#38bdf8
    edge_auth ==> api_platform
    linkStyle 23 stroke:#38bdf8
    edge_router ==> api_metrics
    linkStyle 24 stroke:#38bdf8
    edge_auth ==> api_auth
    linkStyle 25 stroke:#38bdf8
    edge_auth ==> api_admin
    linkStyle 26 stroke:#38bdf8
    edge_auth ==> api_integrity
    linkStyle 27 stroke:#38bdf8
    edge_auth ==> api_purge
    linkStyle 28 stroke:#38bdf8
    edge_auth ==> api_audit
    linkStyle 29 stroke:#38bdf8
    edge_auth ==> api_metrics
    linkStyle 30 stroke:#38bdf8
    edge_auth ==> api_support
    linkStyle 31 stroke:#38bdf8
    edge_auth ==> api_architecture
    linkStyle 32 stroke:#38bdf8
    edge_guard -.-> rt_rpc
    linkStyle 33 stroke:#fb923c
    edge_trace ==> tbl_audit
    linkStyle 34 stroke:#fbbf24
    edge_trace --> rt_alerts
    linkStyle 35 stroke:#94a3b8
    edge_cache -.-> rt_rpc
    linkStyle 36 stroke:#fb923c
    edge_error --> svc_logger
    linkStyle 37 stroke:#94a3b8
    api_platform --> edge_csrf
    linkStyle 38 stroke:#94a3b8
    api_platform ==> db_app
    linkStyle 39 stroke:#fbbf24
    api_platform --> svc_logger
    linkStyle 40 stroke:#94a3b8
    api_platform ==> db_appbulk
    linkStyle 41 stroke:#fbbf24
    api_auth ==> tbl_people
    linkStyle 42 stroke:#fbbf24
    api_auth --> svc_crypto
    linkStyle 43 stroke:#94a3b8
    api_auth --> edge_cache
    linkStyle 44 stroke:#94a3b8
    api_admin ==> tbl_people
    linkStyle 45 stroke:#fbbf24
    api_admin --> svc_crypto
    linkStyle 46 stroke:#94a3b8
    api_admin --> svc_email
    linkStyle 47 stroke:#94a3b8
    api_admin --> edge_cache
    linkStyle 48 stroke:#94a3b8
    api_admin --> edge_guard
    linkStyle 49 stroke:#94a3b8
    api_admin --> svc_backup
    linkStyle 50 stroke:#94a3b8
    api_integrity --> svc_tamper
    linkStyle 51 stroke:#94a3b8
    api_integrity --> edge_cache
    linkStyle 52 stroke:#94a3b8
    api_integrity --> svc_sse
    linkStyle 53 stroke:#94a3b8
    api_purge ==> db_appbulk
    linkStyle 54 stroke:#fbbf24
    api_purge --> svc_backup
    linkStyle 55 stroke:#94a3b8
    api_purge --> svc_crypto
    linkStyle 56 stroke:#94a3b8
    api_purge ==> tbl_gov
    linkStyle 57 stroke:#fbbf24
    api_purge ==> tbl_audit
    linkStyle 58 stroke:#fbbf24
    api_purge ==> db_app
    linkStyle 59 stroke:#fbbf24
    api_purge ==> tbl_people
    linkStyle 60 stroke:#fbbf24
    api_purge --> edge_cache
    linkStyle 61 stroke:#94a3b8
    api_purge --> svc_email
    linkStyle 62 stroke:#94a3b8
    api_audit ==> tbl_audit
    linkStyle 63 stroke:#fbbf24
    api_audit --> edge_cache
    linkStyle 64 stroke:#94a3b8
    api_audit --> svc_logger
    linkStyle 65 stroke:#94a3b8
    api_audit --> svc_sse
    linkStyle 66 stroke:#94a3b8
    api_metrics --> rt_alerts
    linkStyle 67 stroke:#94a3b8
    api_metrics ==> tbl_audit
    linkStyle 68 stroke:#fbbf24
    api_metrics --> svc_email
    linkStyle 69 stroke:#94a3b8
    api_support -.-> ext_fs
    linkStyle 70 stroke:#a3e635
    svc_tamper --> svc_crypto
    linkStyle 71 stroke:#94a3b8
    svc_email -.-> ext_smtp
    linkStyle 72 stroke:#f472b6
    svc_email ==> tbl_people
    linkStyle 73 stroke:#fbbf24
    svc_sse -.-> fe_sse
    linkStyle 74 stroke:#e879f9
    svc_wrapper ==> db_app
    linkStyle 75 stroke:#fbbf24
    svc_wrapper ==> db_appbulk
    linkStyle 76 stroke:#fbbf24
    svc_backup ==> db_appbulk
    linkStyle 77 stroke:#fbbf24
    svc_backup -.-> ext_fs
    linkStyle 78 stroke:#a3e635
    svc_backup --> svc_crypto
    linkStyle 79 stroke:#94a3b8
    svc_backup ==> tbl_gov
    linkStyle 80 stroke:#fbbf24
    svc_backup --> svc_email
    linkStyle 81 stroke:#94a3b8
    svc_logger -.-> ext_logs
    linkStyle 82 stroke:#a3e635
    svc_schedstate -.-> rt_rpc
    linkStyle 83 stroke:#fb923c
    rt_primary -.-> rt_workers
    linkStyle 84 stroke:#fb923c
    rt_primary --> rt_rpc
    linkStyle 85 stroke:#94a3b8
    rt_workers -.-> rt_rpc
    linkStyle 86 stroke:#fb923c
    rt_workers --> edge_chain
    linkStyle 87 stroke:#94a3b8
    rt_backupsched -.-> svc_backup
    linkStyle 88 stroke:#f87171
    rt_backupsched --> svc_email
    linkStyle 89 stroke:#94a3b8
    rt_backupsched --> svc_schedstate
    linkStyle 90 stroke:#94a3b8
    rt_alerts --> svc_email
    linkStyle 91 stroke:#94a3b8
    rt_alerts -.-> rt_rpc
    linkStyle 92 stroke:#fb923c
    rt_workers --> rt_runmarker
    linkStyle 93 stroke:#94a3b8
    rt_runmarker -.-> ext_fs
    linkStyle 94 stroke:#a3e635
    rt_runmarker --> rt_alerts
    linkStyle 95 stroke:#94a3b8
    rt_alerts ==> tbl_audit
    linkStyle 96 stroke:#fbbf24
    classDef actor fill:#f59e0b22,stroke:#f59e0b,color:#111
    classDef frontend fill:#38bdf822,stroke:#38bdf8,color:#111
    classDef edge fill:#a78bfa22,stroke:#a78bfa,color:#111
    classDef api fill:#34d39922,stroke:#34d399,color:#111
    classDef service fill:#2dd4bf22,stroke:#2dd4bf,color:#111
    classDef runtime fill:#fb923c22,stroke:#fb923c,color:#111
    classDef data fill:#f472b622,stroke:#f472b6,color:#111
    classDef external fill:#94a3b822,stroke:#94a3b8,color:#111
```

| Kind | Meaning | Arrow | Edges |
| --- | --- | --- | ---: |
| `http` | HTTP / REST | `==>` | 17 |
| `sse` | Server-Sent Events | `-.->` | 2 |
| `call` | In-process call | `-->` | 48 |
| `sql` | SQL (bind vars) | `==>` | 18 |
| `device` | Device / direct DB | `-.->` | 0 |
| `ipc` | Cluster IPC | `-.->` | 6 |
| `schedule` | Scheduled trigger | `-.->` | 1 |
| `smtp` | SMTP | `-.->` | 1 |
| `fs` | Filesystem | `-.->` | 4 |

### 2.3 Component catalogue

#### Actors

_People who drive the system._

**User** — `actor.user` · role USER

Signs in with a standalone account (T_USERS_DEV, Argon2id) and uses the project's user-facing features.


**Admin / Super Admin** — `actor.admin` · ADMIN · SUPER_ADMIN

Operates the admin features. SUPER_ADMIN alone reaches Logging & Observability, Access Control, Data Integrity, Data Management, and the Architecture and Runtime maps. Per-flag permissions live on T_ADMINS_DEV (CAN_* flags).


#### Frontend

_Next.js 16 App Router + React 19 + TypeScript + Tailwind v4, three-layer features (.api.ts / .hook.ts / .view.tsx), static export for IIS._

**Next.js app shell** — `fe.spa` · App Router ? AppProviders

Static-exported Next.js app tree with locale route segments and shared client providers. AppShell, theme/layout/security/version contexts and ErrorBoundary support the route tree; ErrorBoundary reports to /client/errors. ServerLockGuard makes controls inert during an outage and navigates to the 523 page at danger (60 s), preserving returnTo.

- _files:_ `Frontend/src/app/[lang]/layout.tsx`, `Frontend/src/app/providers/AppProviders.tsx`, `Frontend/src/components/layout/AppShell.tsx`, `Frontend/src/components/feedback/ErrorBoundary.tsx`, `Frontend/src/components/shared/serverStatus/`

**Route groups & guards** — `fe.router` · App Router ? ProtectedRoute

Next.js locale routes separate public, authenticated, admin and super-admin pages; route-group layouts enforce roles with ProtectedRoute. roleRedirect.ts chooses the landing page. A signed-in visitor returns to the last page or role landing page; error pages preserve a safe return path. The outage guard navigates to the 523 page once per episode; Continue returns to returnTo.

- _files:_ `Frontend/src/app/[lang]/layout.tsx`, `Frontend/src/app/[lang]/(authenticated)/layout.tsx`, `Frontend/src/app/[lang]/(admin)/layout.tsx`, `Frontend/src/app/[lang]/(super-admin)/layout.tsx`, `Frontend/src/components/routing/ProtectedRoute.tsx`, `Frontend/src/features/auth/roleRedirect.ts`, `Frontend/src/lib/navigation/index.tsx`

**HttpClient** — `fe.http` · axios ? CSRF ? refresh

Single axios instance: withCredentials cookies, x-csrf-token on mutating requests (CsrfService), CSRF 403 ? POST /csrf/refresh ? replay once, 429 PoolOverloaded GET retry honouring Retry-After, 440/498 ? sign-out + /login-timeout | /invalid-token takeover, PasswordChangeRequired ? /auth/change-password. Error pages carry only the return path (no query values); 429 Try again waits out Retry-After and goes back to that page instead of reloading the 429 page.

- _files:_ `Frontend/src/lib/http/HttpClient.ts`, `Frontend/src/lib/security/CsrfService.ts`, `Frontend/src/config/apiBase.ts`

**Live stream hooks** — `fe.sse` · EventSource

useLiveStream opens text/event-stream connections and triggers silent refetches on change events.

- _files:_ `Frontend/src/hooks/useLiveStream.ts`

**Auth views** — `fe.auth` · features/auth

Login, Change Password (temporary / legacy default password), Logout. Sign-out clears the remembered last page; opening Login while still signed in returns to it.

- _files:_ `Frontend/src/features/auth/`

**System Admin** — `fe.sysadmin` · features/systemadmin

Access Control, Logging & Observability, Data Integrity, Data Management (purge/backup/restore).

- _files:_ `Frontend/src/features/systemadmin/`

**Support** — `fe.support` · changelog · docs · system maps

Version history, in-app Dev Docs viewer (ADMIN/SUPER_ADMIN), Architecture and Runtime maps (SUPER_ADMIN), Help center, personalize.

- _files:_ `Frontend/src/features/support/`, `Frontend/src/features/personalize/`, `Frontend/src/components/shared/systemMap/`

#### Express edge

_app.ts 13-step middleware chain plus route-level auth, cache and the global error funnel._

**Middleware chain** — `edge.chain` · app.ts · 13 ordered steps plus 2a

1 Helmet · 2 Security filter · 2a Pre-parse per-IP limiter (per worker, no log or audit row on refusal) · 3 Traceability (X-Request-Id, ALS) · 3a Audit log · 3b Shutdown gate · 4 Body parsers (+empty-body default, Content-Encoding br → 415, a gzip body with extra bytes after the data no longer crashes it, body-parser 2.4.0, uploads: multer field-name index max 100 → 400 ValidationError, constants/multipart.ts on every upload route) · 4a Incoming log · 5 Response time · 5a Metrics · 6 Compression (compression 1.8.2) · 7 CORS · 8 Cookie parser · 9 CSRF · 10 Capture response body · 11 IP filter · 12 Rate limiter · 13 Prevent redirects → /api/v1. Order is load-bearing; do not reorder. Client IP: trust proxy from TRUST_PROXY (off, a hop count, or an explicit address/CIDR list; `true` is refused, proxy-addr 2.0.8).

- _files:_ `Backend/src/middleware/security/HelmetMiddleware.ts`, `Backend/src/middleware/security/ShutdownGateMiddleware.ts`, `Backend/src/middleware/parsing/BodyParserMiddleware.ts`, `Backend/src/constants/multipart.ts`, `Backend/src/constants/bodyLimits.ts`, `Backend/src/config/trustProxy.ts`, `Backend/src/middleware/performance/CompressionMiddleware.ts`, `Backend/src/middleware/security/CorsMiddleware.ts`, `Backend/src/middleware/parsing/CookieParserMiddleware.ts`, `Backend/src/middleware/security/PreventRedirectsMiddleware.ts`, `Backend/src/app.ts`

**Abuse guards** — `edge.guard` · steps 2 · 3b · 11 · 12

SecurityFilter (scanners, traversal, script injection), ShutdownGate (step 3b: while the server drains every request except OPTIONS and /health gets 503 ServerShuttingDown + Retry-After 5; the UI shows its restarting banner), CIDR IP filter, Sliding-Window-Counter rate limiter (no Redis; counters shared via cluster RPC; auth routes use four route-level limiters: failed sign-ins per IP and per IP+user, refreshes per session family, password changes per user), SuspiciousIpTracker.

- _files:_ `Backend/src/middleware/security/SecurityFilterMiddleware.ts`, `Backend/src/middleware/security/ShutdownGateMiddleware.ts`, `Backend/src/middleware/security/IpFilterMiddleware.ts`, `Backend/src/middleware/security/RateLimiterMiddleware.ts`, `Backend/src/middleware/security/SlidingWindowCounter.ts`, `Backend/src/middleware/security/authRateLimiters.ts`, `Backend/src/middleware/security/injectionChecks.ts`, `Backend/src/utils/auth/refreshFamily.ts`, `Backend/src/utils/http/ipBucket.ts`, `Backend/src/constants/authRateLimits.ts`, `Backend/src/constants/rateLimits.ts`

**Traceability & metrics** — `edge.trace` · steps 3 · 3a · 5 · 5a

Snowflake 23-char request id, AsyncLocalStorage context, audit-row persistence after res.end (setImmediate), X-Response-Time + slow-response detection, per-route metrics.

- _files:_ `Backend/src/middleware/metrics/index.ts`, `Backend/src/utils/requestContext.ts`, `Backend/src/utils/routeLabel.ts`, `Backend/src/middleware/traceability/TraceabilityMiddleware.ts`, `Backend/src/middleware/traceability/AuditLogMiddleware.ts`, `Backend/src/middleware/performance/ResponseTimeMiddleware.ts`, `Backend/src/middleware/metrics/MetricsMiddleware.ts`, `Backend/src/utils/snowflake.ts`

**CSRF** — `edge.csrf` · step 9 · csrf-csrf

Double-submit-cookie CSRF validated on unsafe methods; tokens issued by GET /csrf/token.

- _files:_ `Backend/src/middleware/security/CsrfMiddleware.ts`, `Backend/src/routes/csrf.route.ts`

**/api/v1 router** — `edge.router` · routes/index.ts

Mounts the route modules. Public endpoints (health, GET csrf/token + status, auth login/refresh, changelog public, POST metrics/frontend) skip authenticate.

- _files:_ `Backend/src/routes/index.ts`

**AuthMiddleware** — `edge.auth` · JWT cookie · RBAC

authenticate (app.access-token cookie; 440 on expiry) + requireAccess / requireAdminAccess / permission-flag predicates. A verified token must carry the access claims (type/aud/iss): a refresh token is refused 401, a legacy token 440 (classifyAccessClaims, before the password-change gate). A token whose session family (fid) was ended - sign-out, password change/reset, admin re-add, refresh reuse - is refused 440 SessionRevokedError at once (AccessRevocationService: in-memory set, no DB call per request, shared across workers over IPC, reloaded at boot). LoginLockout state is checked inside AuthService.login, not as route middleware; under clustering the counters live on the primary (lockout.check/fail/clear).

- _files:_ `Backend/src/middleware/authentication/AuthMiddleware.ts`, `Backend/src/middleware/authentication/LoginLockoutMiddleware.ts`, `Backend/src/middleware/authentication/LoginLockoutPolicy.ts`, `Backend/src/middleware/authentication/LoginLockoutState.ts`, `Backend/src/middleware/authentication/LoginFailureSpread.ts`, `Backend/src/constants/loginLockout.ts`, `Backend/src/utils/auth/tokenClaims.ts`, `Backend/src/utils/auth/userKey.ts`, `Backend/src/utils/auth/RevokedSessionSet.ts`, `Backend/src/services/AccessRevocationService.ts`, `Backend/src/constants/authTokens.ts`

**Response cache** — `edge.cache` · CacheMiddleware · SingleFlight

Namespaced in-memory cache-aside with CacheKeyBuilder (role/username in keys where data is caller-specific, CWE-200), SingleFlight de-duplication, invalidation on writes, synced across workers by ClusterCacheSync.

- _files:_ `Backend/src/middleware/cache/CacheStore.ts`, `Backend/src/middleware/cache/index.ts`, `Backend/src/middleware/cache/CacheMiddleware.ts`, `Backend/src/middleware/cache/CacheRegistry.ts`, `Backend/src/middleware/cache/CacheKeyBuilder.ts`, `Backend/src/middleware/cache/SingleFlight.ts`, `Backend/src/middleware/cache/ClusterCacheSync.ts`

**Error funnel** — `edge.error` · AppError · catchAsync

All errors funnel to ErrorHandlerMiddleware: 404 catch-all, AppError → sendError shape, ORA-/NJS- code mapping, no stack leakage.

- _files:_ `Backend/src/constants/errors/index.ts`, `Backend/src/constants/responses/index.ts`, `Backend/src/constants/index.ts`, `Backend/src/middleware/errorHandling/ErrorHandlerMiddleware.ts`, `Backend/src/middleware/errorHandling/OraCode.ts`, `Backend/src/utils/catchAsync.ts`

#### API modules

_Route → Controller → Service → Model, one node per /api/v1 mount. Project services live inside their module._

**Platform** — `api.platform` · /health · /csrf · /client

Liveness/readiness probes (ready only when EVERY pool answers incl. appDbBulk and every circuit breaker is closed; /health/stream pushes the verdict over SSE; /ready tells the UI who is down: 503 ServiceUnavailableError = database, 503 ServerShuttingDown = restarting, no answer = server), CSRF token issue/refresh, client error + help-miss ingestion.

- _endpoints:_ `GET /api/v1/health/live`<br/>`GET /api/v1/health/ready`<br/>`GET /api/v1/health/stream`<br/>`GET /api/v1/health`<br/>`GET /api/v1/csrf/token`<br/>`POST /api/v1/csrf/refresh`<br/>`GET /api/v1/csrf/status`<br/>`POST /api/v1/client/errors`<br/>`POST /api/v1/client/help-miss`
- _files:_ `Backend/src/services/ClientService.ts`, `Backend/src/services/ReadinessService.ts`, `Backend/src/services/HealthStreamHub.ts`, `Backend/src/routes/health.route.ts`, `Backend/src/routes/csrf.route.ts`, `Backend/src/routes/client.route.ts`, `Backend/src/controllers/ClientController.ts`

**Auth** — `api.auth` · /auth

Login against the standalone user (T_USERS_DEV) and admin (T_ADMINS_DEV) tables, JWT access/refresh cookies, cookie-only refresh with one-time rotation and reuse detection, revocable sessions (logout, password change/reset, admin re-add), change password, temp-password expiry.

- _endpoints:_ `POST /api/v1/auth/login`<br/>`POST /api/v1/auth/refresh`<br/>`POST /api/v1/auth/logout`<br/>`GET /api/v1/auth/me`<br/>`PATCH /api/v1/auth/change-password`
- _files:_ `Backend/src/routes/auth.route.ts`, `Backend/src/controllers/AuthControllers.ts`, `Backend/src/services/AuthService.ts`, `Backend/src/services/RefreshTokenService.ts`, `Backend/src/models/auth.refresh.token.model.ts`, `Backend/src/utils/auth/RefreshTokenRegistry.ts`, `Backend/src/models/user.model.ts`, `Backend/src/models/admin.model.ts`

**Access Control** — `api.admin` · /admin-management

Admin accounts, roles and per-flag permissions, password/signature resets, revoke, delete, IP unblock. Revoke, delete, deactivate and a role change end every session of the account first (fail closed). Router gate ADMIN or SUPER_ADMIN; role change, reset-signature, permissions, revoke, delete and unblock-ip are SUPER_ADMIN; an ADMIN may only add a USER or reset a USER's password.

- _endpoints:_ `GET /api/v1/admin-management/search`<br/>`GET /api/v1/admin-management`<br/>`POST /api/v1/admin-management`<br/>`PUT /api/v1/admin-management/:username`<br/>`PATCH /api/v1/admin-management/:username/reset-password`<br/>`PATCH /api/v1/admin-management/:username/reset-signature`<br/>`DELETE /api/v1/admin-management/:username`<br/>`POST /api/v1/admin-management/:username/revoke-backup`<br/>`POST /api/v1/admin-management/:username/revoke`<br/>`POST /api/v1/admin-management/security/unblock-ip`<br/>`PATCH /api/v1/admin-management/:username/permissions`
- _files:_ `Backend/src/routes/admin-management.route.ts`, `Backend/src/controllers/AdminManagementController.ts`, `Backend/src/services/AdminManagementService.ts`, `Backend/src/services/AdminAccessEmailService.ts`, `Backend/src/models/admin.model.ts`

**Integrity Center** — `api.integrity` · /integrity

Per-table tamper sweeps (ROW_HASH), browse/export, rescan, live SSE. Tables are registered in integrity.model.ts. SUPER_ADMIN only.

- _endpoints:_ `GET /api/v1/integrity/tables`<br/>`GET /api/v1/integrity/stream`<br/>`GET /api/v1/integrity/:table/tamper`<br/>`GET /api/v1/integrity/:table/filter-options`<br/>`GET /api/v1/integrity/:table/browse`<br/>`GET /api/v1/integrity/:table/export`<br/>`POST /api/v1/integrity/:table/rescan`
- _files:_ `Backend/src/routes/integrity.route.ts`, `Backend/src/controllers/IntegrityController.ts`, `Backend/src/controllers/IntegrityStreamController.ts`, `Backend/src/services/IntegrityService.ts`, `Backend/src/models/integrity.model.ts`

**Data Purge & Restore** — `api.purge` · /data-purge

Scope preview (FK closure), mandatory signed backup, password authorise, single atomic purge, restore, backup list/verify, two-person backup deletion votes. SUPER_ADMIN only. The backup token carries a signed high-water mark (highest backed-up PK) for append-only logs (appendOnlyLog in purgeTables.ts); execute re-counts and deletes only rows up to it, so log rows written after the backup are kept and are not drift. Other tables keep the exact whole-table re-count.

- _endpoints:_ `GET /api/v1/data-purge/scopes`<br/>`POST /api/v1/data-purge/preview`<br/>`POST /api/v1/data-purge/backup`<br/>`POST /api/v1/data-purge/authorise`<br/>`POST /api/v1/data-purge/execute`<br/>`POST /api/v1/data-purge/restore/preview`<br/>`POST /api/v1/data-purge/restore`<br/>`GET /api/v1/data-purge/backups`<br/>`POST /api/v1/data-purge/backups/run`<br/>`GET /api/v1/data-purge/backups/:id/download`<br/>`POST /api/v1/data-purge/backups/:id/verify`<br/>`POST /api/v1/data-purge/backups/:id/delete-request`<br/>`POST /api/v1/data-purge/backups/:id/vote`<br/>`DELETE /api/v1/data-purge/backups/:id/delete-request`
- _files:_ `Backend/src/models/backup-token.model.ts`, `Backend/src/models/backup-vote.model.ts`, `Backend/src/constants/purgeTables.ts`, `Backend/src/routes/data-purge.route.ts`, `Backend/src/controllers/DataPurgeController.ts`, `Backend/src/services/DataPurgeService.ts`, `Backend/src/services/DataRestoreService.ts`, `Backend/src/models/data-purge.model.ts`

**Logs** — `api.audit` · /audit-logs

Audit log search/stats/export, per-request trace export, live audit stream, system log tail + stream.

- _endpoints:_ `GET /api/v1/audit-logs/stats`<br/>`GET /api/v1/audit-logs/export/excel`<br/>`GET /api/v1/audit-logs/export/logs`<br/>`GET /api/v1/audit-logs/stream`<br/>`GET /api/v1/audit-logs/system-logs`<br/>`GET /api/v1/audit-logs/system-logs/stream`<br/>`GET /api/v1/audit-logs`<br/>`GET /api/v1/audit-logs/:requestId/export/trace`<br/>`GET /api/v1/audit-logs/:requestId/logs`<br/>`DELETE /api/v1/audit-logs`
- _files:_ `Backend/src/routes/audit-log.route.ts`, `Backend/src/controllers/AuditLogController.ts`, `Backend/src/services/AuditLogService.ts`, `Backend/src/services/SystemLogTailService.ts`, `Backend/src/models/audit.log.model.ts`

**Metrics & Alerts** — `api.metrics` · /metrics

Route metrics summary, alerts + history, ack/unack, frontend web-vitals ingestion, notification status/test.

- _endpoints:_ `GET /api/v1/metrics`<br/>`GET /api/v1/metrics/summary`<br/>`GET /api/v1/metrics/alerts`<br/>`POST /api/v1/metrics/frontend`<br/>`GET /api/v1/metrics/notifications/status`<br/>`POST /api/v1/metrics/notifications/test`<br/>`GET /api/v1/metrics/alerts/history`<br/>`POST /api/v1/metrics/alerts/ack`<br/>`DELETE /api/v1/metrics/alerts/ack`
- _files:_ `Backend/src/routes/metrics.route.ts`, `Backend/src/controllers/MetricsController.ts`, `Backend/src/services/MetricsService.ts`, `Backend/src/models/serverAlertAck.model.ts`, `Backend/src/models/serverAlertLog.model.ts`

**Changelog & Dev Docs** — `api.support` · /changelog · /dev-docs

Version history + release train (public read, stored in the encrypted data/changelog.enc), Dev Docs viewer serving Backend/dev-docs at request time (ADMIN/SUPER_ADMIN) with freshness badges.

- _endpoints:_ `GET /api/v1/changelog/public`<br/>`GET /api/v1/changelog/public/latest`<br/>`GET /api/v1/changelog`<br/>`GET /api/v1/changelog/release/current`<br/>`POST /api/v1/changelog`<br/>`PUT /api/v1/changelog/:id`<br/>`DELETE /api/v1/changelog/:id`<br/>`GET /api/v1/dev-docs/tree`<br/>`GET /api/v1/dev-docs/search`<br/>`GET /api/v1/dev-docs/doc/:section/:name`
- _files:_ `Backend/src/models/changelog.model.ts`, `Backend/src/routes/changelog.route.ts`, `Backend/src/routes/dev-docs.route.ts`, `Backend/src/controllers/ChangelogController.ts`, `Backend/src/controllers/ReleaseController.ts`, `Backend/src/controllers/DevDocsController.ts`, `Backend/src/services/ChangelogService.ts`, `Backend/src/services/DevDocsService.ts`, `Backend/src/services/ReleaseService.ts`

**System maps** — `api.architecture` · /architecture

Serves this map and the Runtime map (nodes, edges, flows, layout), each built once per process from its model in src/constants/. SUPER_ADMIN only; responses are private, no-store.

- _endpoints:_ `GET /api/v1/architecture`<br/>`GET /api/v1/architecture/runtime`
- _files:_ `Backend/src/routes/architecture.route.ts`, `Backend/src/controllers/ArchitectureController.ts`, `Backend/src/services/ArchitectureService.ts`, `Backend/src/constants/architectureModel.ts`, `Backend/src/constants/runtimeModel.ts`, `Backend/src/utils/systemMap.ts`

#### Shared services

_Cross-cutting engines and utilities used by several modules._

**CryptoVault** — `svc.crypto` · HMAC · argon2 · 3DES

HMAC-SHA256 row signatures (SYSSIGNATURE, ROW_HASH) with timingSafeEqual, argon2id or bcrypt admin passwords (PASSWORD_ENCRYPTION_MODE), temporary admin passwords.

- _files:_ `Backend/src/utils/encryption/CryptoVault.ts`, `Backend/src/utils/encryption/adminTempPassword.ts`

**Tamper detection** — `svc.tamper` · TamperDetectionService

Per-table row verifiers used by integrity sweeps and exports' Integrity column. Projects register their signed tables here.

- _files:_ `Backend/src/services/TamperDetectionService.ts`, `Backend/src/services/IntegrityService.ts`

**Excel I/O** — `svc.excel` · ExcelJS

Shared ExcelJS helpers: .xlsx magic-byte check, normalizeCellValue (every upload parser reads cell.value through it: formula → result, rich text → text, error → null; never "[object Object]"), money/date cell formatters, upload-outcome builder. Each module builds its own export workbook.

- _files:_ `Backend/src/utils/validateXlsxMagicBytes.ts`, `Backend/src/utils/excelCell.ts`, `Backend/src/utils/excelFormat.ts`, `Backend/src/utils/uploadOutcome.ts`

**Email subsystem** — `svc.email` · SharedTransporter · protection

Pooled nodemailer transport (10.2.1, exact pin), retry/classify SMTP errors, recipient resolution by permission flag (CAN_RECEIVE_*), HTML templates per feature. Typed addresses pass singleAddress (one plain address, max 254 chars) before they reach nodemailer.

- _files:_ `Backend/src/utils/emailAddress.ts`, `Backend/src/services/email/SharedTransporter.ts`, `Backend/src/services/email/EmailProtectionService.ts`, `Backend/src/services/email/RecipientResolver.ts`, `Backend/src/services/email/ServerNotificationService.ts`, `Backend/src/utils/email-templates/`

**SSE infrastructure** — `svc.sse` · ScopedSsePoller

ScopedSsePoller backs per-scope report streams. Integrity, audit-log and system-log run controller-level shared pollers. All register in SseConnectionRegistry (shutdown broadcast).

- _files:_ `Backend/src/utils/sse/ScopedSsePoller.ts`, `Backend/src/utils/sse/SseConnectionRegistry.ts`, `Backend/src/utils/sse/ssePreflight.ts`

**Mira (@paunlagui/mira)** — `svc.wrapper` · Mongo-style Oracle API

Query builder, aggregation pipelines, joins, CTEs, transactions and pool management with absolute bind-variable safety, from the @paunlagui/mira package. Every model goes through it (src/config/db.ts), and every call through the app adapter (request watchdog).

- _files:_ `Backend/src/config/index.ts`, `Backend/src/config/mira.ts`, `Backend/src/config/db.ts`, `Backend/src/utils/dbTimezone.ts`, `Backend/src/config/database.ts`

**Backup subsystem** — `svc.backup` · store · archive · token · restore

Streams tables to a signed .zip (JSONL + xlsx + manifest + HMAC), stores under db-backup/, single-use backup tokens, verify and restore.

- _files:_ `Backend/src/services/BackupStoreService.ts`, `Backend/src/services/BackupArchiveService.ts`, `Backend/src/services/BackupTokenService.ts`, `Backend/src/services/DataRestoreService.ts`, `Backend/src/services/BackupEmailService.ts`

**Logger** — `svc.logger` · daily rotation

In-house RFC 5424 8-level logger with millisecond timestamps, redaction, per-day log folders with 50 MB size roll-over, and LogRetentionService cleanup.

- _files:_ `Backend/src/constants/messages/`, `Backend/src/utils/logger.ts`, `Backend/src/utils/logRedaction.ts`, `Backend/src/services/LogRetentionService.ts`, `Backend/src/services/SystemLogTailService.ts`

**Scheduler state** — `svc.schedstate` · SchedulerStateService

Records each scheduled job run (see schedulerJobs.ts) for the scheduler-activity view; replicated to the primary over IPC.

- _files:_ `Backend/src/services/SchedulerStateService.ts`, `Backend/src/constants/schedulerJobs.ts`

#### Runtime & schedulers

_server.ts: cluster primary, HTTP workers, leader-only schedulers._

**Cluster primary** — `rt.primary` · ClusterSupervisor

Forks workers, respawns with backoff, elects the cron leader (CRON_LEADER=true on one worker), progress-aware graceful stop.

- _files:_ `Backend/server.ts`, `Backend/src/utils/cluster/ClusterSupervisor.ts`, `Backend/src/utils/clusterRole.ts`

**Cluster RPC hub** — `rt.rpc` · shared state over IPC

Primary-held shared state for workers: rate-limit counters, per-user login-lockout counters (lockout.check/fail/clear), ended session families (auth.revoke -> auth.revoked broadcast, auth.sync to a late worker), security filter, scheduler state, metrics merge, cache invalidation fan-out.

- _files:_ `Backend/src/utils/cluster/workerRpcWiring.ts`, `Backend/src/utils/cluster/ClusterRpcHub.ts`, `Backend/src/utils/cluster/ClusterRpcClient.ts`, `Backend/src/utils/cluster/PrimaryStateServices.ts`, `Backend/src/middleware/cache/ClusterCacheSync.ts`

**HTTP workers** — `rt.workers` · server.ts → app.ts

Each worker boots app.ts on the http server; RequestWatchdog/IdleWatchdog, HttpInFlightTracker and graceful shutdown with pool cleanup.

- _files:_ `Backend/src/utils/consoleManager.ts`, `Backend/server.ts`, `Backend/src/utils/progress/RequestWatchdog.ts`, `Backend/src/utils/shutdown/HttpInFlightTracker.ts`

**Scheduled DB backup** — `rt.backupsched` · BackupScheduleService

Separate leader-only schedule that runs a backup and emails CAN_RECEIVE_DB_BACKUP admins.

- _files:_ `Backend/src/services/BackupScheduleService.ts`

**Restart marker & boot emails** — `rt.runmarker` · ServerRunMarker · StartupNotifier

The cron leader keeps data/server-run.json (RUNNING at boot, 30 s heartbeat, STOPPING in gracefulShutdown, STOPPED from a synchronous exit hook). The next boot reads it before overwriting: RUNNING/STOPPING = unclean restart (one CRITICAL email), otherwise a 'Server started' notice, throttled to one per 15 min unless a shutdown, crash or forced-exit email went out since the last one. Forced exit and crash are already mailed, so they are not re-reported. Same APP_CLUSTER_RUN_ID = leader handover: silent if the old leader was STOPPING, one WARNING 'Cron-leader worker restarted unexpectedly' if it was still RUNNING. STOPPED is written as soon as the audit flush and pool close finish (noteTeardownComplete), a later crash raises the stored exit code (noteExitCodeRaised), and an unclean restart whose email failed stays as pendingUnclean (max 5) until a later boot reports it. WARNING/CRITICAL boot emails also write a SERVER_ALERT_LOG FIRED row and show in Alert History; NOTICE and the shutdown emails stay email only.

- _files:_ `Backend/src/utils/lifecycle/ServerRunMarker.ts`, `Backend/src/utils/lifecycle/StartupNotifier.ts`, `Backend/src/constants/serverRunMarker.ts`, `Backend/server.ts`

**Alerting** — `rt.alerts` · MetricsStore · AlertNotifier

Aggregates route metrics, raises server alerts (CRIT / DEPS / RED / SYS) and emails subscribed admins from the leader. Database outage: ORACLE_POOL_DEGRADED (warning, DEPS) after 1-2 failed pool checks, ORACLE_POOL_DOWN (critical, CRIT) after 3; reminders every ALERT_EMAIL_COOLDOWN_MIN (30 min) unless acknowledged; RESOLVED after 3 clear polls. Recipients by database state, never both (2.1.16): DB up = Access Control opt-ins only (SERVER_NOTIFY_TO if nobody opted in); DB down = SERVER_NOTIFY_TO only. 2.1.16: the critical HTML renders the rule + pool row with no raw placeholders, and a failed SERVER_ALERT_ACK read is retried each poll so a restart mid-outage does not re-send an acknowledged alert.

- _files:_ `Backend/src/middleware/metrics/MetricsStore.ts`, `Backend/src/services/AlertNotifierService.ts`, `Backend/src/services/MetricsService.ts`

#### Oracle data

_Two pools (appDb, appDbBulk) via Mira (@paunlagui/mira); table groups in the app schema._

**appDb pool** — `db.app` · interactive · gates readiness

Interactive Oracle pool; every model binds here unless it does bulk work. Skipped when DEMO_MODE=true.

- _files:_ `Backend/src/config/database.ts`

**appDbBulk pool** — `db.appbulk` · exports · purge · backup

Second pool on the same credentials for long-running bulk work so it cannot starve interactive queries.

- _files:_ `Backend/src/config/database.ts`

**Identity & admins** — `tbl.people` · T_USERS_DEV · T_ADMINS_DEV

Standalone user accounts T_USERS_DEV (Argon2id) and admin accounts T_ADMINS_DEV with ROLE, CAN_* flags and SYSSIGNATURE; the refresh-token ledger (SHA-256 of the jti, one-time use, family revocation).

- _files:_ `Backend/sql/01_schema.sql`

**System config** — `tbl.config` · key/value switches

Runtime key/value switches read by SystemConfigService. Projects register their own keys.


**Audit & alerts** — `tbl.audit` · T_AUDIT_LOGS_DEV · T_SERVER_ALERT_*

T_AUDIT_LOGS_DEV (per-request audit rows), T_SERVER_ALERT_LOG_DEV (sent alert emails) and T_SERVER_ALERT_ACK_DEV (acknowledged alerts, hydrated at notifier start).


**Two-person governance** — `tbl.gov` · BACKUP_*

T_SERVER_BACKUP_DELETE_VOTE_DEV (two-person backup deletion) and T_SERVER_BACKUP_TOKEN_CONSUMED_DEV (single-use purge backup tokens).


#### External

_SMTP relay and the local filesystem._

**SMTP relay** — `ext.smtp` · corporate mail

Receives all outbound mail: admin access, backups, server alerts and any project notifications.


**Filesystem** — `ext.fs` · db-backup/ · dev-docs/ · data/

Backup archives on disk, the Markdown dev-docs corpus read at request time, the restart marker (data/server-run.json, runtime state, never copied between machines) and the encrypted changelog (data/changelog.enc).


**Log files** — `ext.logs` · logs/YYYY/…

Daily-rotated application logs tailed by the Logs page.


### 2.4 Interface catalogue

**HTTP / REST** (`http`)

| From | To | Purpose |
| --- | --- | --- |
| User | Next.js app shell | uses browser |
| Admin / Super Admin | Next.js app shell | uses browser |
| HttpClient | Middleware chain | HTTPS /api/v1 + cookies |
| Next.js app shell | Middleware chain | POST /metrics/frontend (keepalive fetch) |
| /api/v1 router | Platform | public |
| /api/v1 router | Auth | public login |
| /api/v1 router | Changelog & Dev Docs | public changelog |
| AuthMiddleware | Platform | authenticate (client/*, csrf/refresh) |
| /api/v1 router | Metrics & Alerts | public web-vitals |
| AuthMiddleware | Auth | RBAC |
| AuthMiddleware | Access Control | RBAC |
| AuthMiddleware | Integrity Center | RBAC |
| AuthMiddleware | Data Purge & Restore | RBAC |
| AuthMiddleware | Logs | RBAC |
| AuthMiddleware | Metrics & Alerts | RBAC |
| AuthMiddleware | Changelog & Dev Docs | RBAC |
| AuthMiddleware | System maps | RBAC |

**Server-Sent Events** (`sse`)

| From | To | Purpose |
| --- | --- | --- |
| Live stream hooks | Middleware chain | GET …/stream |
| SSE infrastructure | Live stream hooks | push events |

**In-process call** (`call`)

| From | To | Purpose |
| --- | --- | --- |
| Next.js app shell | Route groups & guards | route tree |
| Route groups & guards | Auth views | — |
| Route groups & guards | System Admin | — |
| Route groups & guards | Support | — |
| Auth views | HttpClient | auth.api.ts |
| System Admin | HttpClient | *.api.ts |
| Support | HttpClient | *.api.ts |
| System Admin | Live stream hooks | useLiveStream |
| Next.js app shell | HttpClient | client/errors (ErrorBoundary) |
| Middleware chain | Abuse guards | steps 2, 11, 12 |
| Middleware chain | Traceability & metrics | steps 3–5a |
| Middleware chain | CSRF | step 9 |
| Middleware chain | /api/v1 router | step 13 → /api/v1 |
| /api/v1 router | AuthMiddleware | authenticate |
| /api/v1 router | Error funnel | 404 / AppError |
| Traceability & metrics | Alerting | route metrics |
| Error funnel | Logger | error log |
| Platform | CSRF | issue token |
| Platform | Logger | client errors |
| Auth | CryptoVault | verify pw + signature |
| Auth | Response cache | authProfile · adminList invalidate |
| Access Control | CryptoVault | hash pw · SYSSIGNATURE |
| Access Control | Email subsystem | access emails |
| Access Control | Response cache | adminList cache-aside + invalidate |
| Access Control | Abuse guards | unblock IP cluster-wide |
| Access Control | Backup subsystem | entity backup + token consume |
| Integrity Center | Tamper detection | verify ROW_HASH |
| Integrity Center | Response cache | sweep TTL 180s |
| Integrity Center | SSE infrastructure | live stream |
| Data Purge & Restore | Backup subsystem | mandatory backup |
| Data Purge & Restore | CryptoVault | verify admin pw |
| Data Purge & Restore | Response cache | flush all |
| Data Purge & Restore | Email subsystem | ops alert |
| Logs | Response cache | auditLog cache-aside |
| Logs | Logger | system log tail |
| Logs | SSE infrastructure | live logs |
| Metrics & Alerts | Alerting | summary / alerts |
| Metrics & Alerts | Email subsystem | test notification |
| Tamper detection | CryptoVault | verifyRecord |
| Backup subsystem | CryptoVault | manifest HMAC · restore: verify original ROW_HASH, then re-sign |
| Backup subsystem | Email subsystem | backup email |
| Cluster primary | Cluster RPC hub | hosts |
| HTTP workers | Middleware chain | serves app.ts |
| Scheduled DB backup | Email subsystem | backup email |
| Scheduled DB backup | Scheduler state | record dbBackup |
| Alerting | Email subsystem | server alerts |
| HTTP workers | Restart marker & boot emails | leader: read marker, then start |
| Restart marker & boot emails | Alerting | unclean / started notices |

**SQL (bind vars)** (`sql`)

| From | To | Purpose |
| --- | --- | --- |
| Traceability & metrics | Audit & alerts | audit row after res.end |
| Platform | appDb pool | readiness |
| Platform | appDbBulk pool | probed, non-gating |
| Auth | Identity & admins | T_USERS_DEV · T_ADMINS_DEV · refresh-token ledger |
| Access Control | Identity & admins | admins + flags |
| Data Purge & Restore | appDbBulk pool | purge txn |
| Data Purge & Restore | Two-person governance | token + votes |
| Data Purge & Restore | Audit & alerts | purge audit row |
| Data Purge & Restore | appDb pool | row counts (preview + drift re-count) |
| Data Purge & Restore | Identity & admins | admin re-verify + lockout ack |
| Logs | Audit & alerts | search / export |
| Metrics & Alerts | Audit & alerts | alert ack |
| Email subsystem | Identity & admins | CAN_RECEIVE_* recipients |
| Mira (@paunlagui/mira) | appDb pool | pool |
| Mira (@paunlagui/mira) | appDbBulk pool | pool |
| Backup subsystem | appDbBulk pool | READ ONLY stream |
| Backup subsystem | Two-person governance | consume jti + delete votes |
| Alerting | Audit & alerts | boot alert rows (Alert History) |

**Cluster IPC** (`ipc`)

| From | To | Purpose |
| --- | --- | --- |
| Abuse guards | Cluster RPC hub | shared counters |
| Response cache | Cluster RPC hub | ClusterCacheSync |
| Scheduler state | Cluster RPC hub | replicate state |
| Cluster primary | HTTP workers | fork / respawn |
| HTTP workers | Cluster RPC hub | RPC client |
| Alerting | Cluster RPC hub | metrics merge |

**Scheduled trigger** (`schedule`)

| From | To | Purpose |
| --- | --- | --- |
| Scheduled DB backup | Backup subsystem | run backup |

**SMTP** (`smtp`)

| From | To | Purpose |
| --- | --- | --- |
| Email subsystem | SMTP relay | send |

**Filesystem** (`fs`)

| From | To | Purpose |
| --- | --- | --- |
| Changelog & Dev Docs | Filesystem | dev-docs/*.md · changelog.enc |
| Backup subsystem | Filesystem | write .zip |
| Logger | Log files | rotate files |
| Restart marker & boot emails | Filesystem | data/server-run.json |

### 2.5 Key flows

- **Platform:** [Anatomy of an API request](#anatomy-of-an-api-request), [Health probes](#health-probes)
- **Auth:** [Login & session refresh](#login-session-refresh)
- **System Admin:** [Integrity tamper sweep (live)](#integrity-tamper-sweep-live), [Data purge with mandatory backup](#data-purge-with-mandatory-backup), [Metrics, alerts & logs](#metrics-alerts-logs), [Provision an admin account](#provision-an-admin-account), [Restore from a signed archive](#restore-from-a-signed-archive), [Restart detection & boot emails](#restart-detection-boot-emails)
- **Runtime:** [Scheduled DB backup](#scheduled-db-backup)
- **Support:** [Open the Architecture page](#open-the-architecture-page), [Version history and Dev Docs](#version-history-and-dev-docs)

#### Anatomy of an API request

_Category: Platform_

How any authenticated call travels from a feature view through the 13-step chain, RBAC, cache and Oracle, and how errors and audit rows are produced.

```mermaid
sequenceDiagram
    autonumber
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_guard as Abuse guards
    participant edge_trace as Traceability & metrics
    participant edge_csrf as CSRF
    participant edge_router as /api/v1 router
    participant edge_auth as AuthMiddleware
    participant svc_wrapper as Mira (@paunlagui/mira)
    participant db_app as appDb pool
    participant edge_error as Error funnel
    participant tbl_audit as Audit & alerts
    actor_admin->>fe_spa: Open a feature page
    fe_spa->>fe_router: Route guard
    fe_http->>edge_chain: HTTPS request
    edge_chain->>edge_guard: Abuse guards
    edge_chain->>edge_trace: Trace + measure
    edge_chain->>edge_csrf: CSRF check
    edge_chain->>edge_router: Mount /api/v1
    edge_router->>edge_auth: Authenticate
    svc_wrapper->>db_app: Acquire a pooled connection
    edge_router->>edge_error: Error path
    edge_trace->>tbl_audit: Persist audit row
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Admin / Super Admin → Next.js app shell | Open a feature page | e.g. System Admin → Logs. |
| 2 | Next.js app shell → Route groups & guards | Route guard | ProtectedRoute checks session + role before rendering. |
| 3 | HttpClient → Middleware chain | HTTPS request | GET /api/v1/audit-logs with the access-token cookie (x-csrf-token is attached only to POST/PUT/PATCH/DELETE). |
| 4 | Middleware chain → Abuse guards | Abuse guards | Security filter (step 2) early; IP filter (11) and sliding-window rate limit (12) late. |
| 5 | Middleware chain → Traceability & metrics | Trace + measure | X-Request-Id + ALS (3), audit hook (3a), response time (5), metrics (5a). |
| 6 | Middleware chain → CSRF | CSRF check | Double-submit cookie validated for unsafe methods (step 9). |
| 7 | Middleware chain → /api/v1 router | Mount /api/v1 | Prevent-redirects (13), then routes/index.ts. |
| 8 | /api/v1 router → AuthMiddleware | Authenticate | JWT cookie verified; expired → 440, which the client treats as session end (/login-timeout). |
| 9 | Mira (@paunlagui/mira) → appDb pool | Acquire a pooled connection | Interactive appDb pool; exports and purges use appDbBulk instead. A full queue is shed as 429, a dead pool fails fast as 503. |
| 10 | /api/v1 router → Error funnel | Error path | Any thrown AppError / ORA- code is mapped to the sendError shape. |
| 11 | Traceability & metrics → Audit & alerts | Persist audit row | Written after res.end via setImmediate, so latency is unaffected. |

#### Login & session refresh

_Category: Auth_

Credential check against the standalone user/admin tables, signature verification, JWT cookies; sessions are extended through the Extend Session prompt (a 440 ends the session).

```mermaid
sequenceDiagram
    autonumber
    participant actor_user as User
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_auth as Auth views
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_router as /api/v1 router
    participant api_auth as Auth
    participant tbl_people as Identity & admins
    participant svc_crypto as CryptoVault
    actor_user->>fe_spa: Open /auth
    fe_spa->>fe_router: Public route
    fe_router->>fe_auth: LoginView
    fe_auth->>fe_http: authApi.login
    fe_http->>edge_chain: POST /auth/login
    edge_chain->>edge_router: Through the chain
    edge_router->>api_auth: Public login route
    api_auth->>tbl_people: Look up the account
    api_auth->>svc_crypto: Verify password
    api_auth-->>edge_router: Issue tokens
    fe_auth-->>fe_router: Land by role
    fe_http->>edge_chain: Session expiry
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | User → Next.js app shell | Open /auth | Public route. |
| 2 | Next.js app shell → Route groups & guards | Public route | No guard on /auth. |
| 3 | Route groups & guards → Auth views | LoginView | useAuth().login({ username, password }). |
| 4 | Auth views → HttpClient | authApi.login | HttpClient fetches a CSRF token first if none is cached. |
| 5 | HttpClient → Middleware chain | POST /auth/login | withCredentials + x-csrf-token. |
| 6 | Middleware chain → /api/v1 router | Through the chain | Rate limit + CSRF apply to login too. |
| 7 | /api/v1 router → Auth | Public login route | AuthService lockout gate: 429 while the (user, IP) lock holds; escalates to at most 15 min, never permanent. |
| 8 | Auth → Identity & admins | Look up the account | T_USERS_DEV or T_ADMINS_DEV: IS_ACTIVE, SYSSIGNATURE check, ROLE. |
| 9 | Auth → CryptoVault | Verify password | Argon2id (users) / verifyAdminPassword (admins) after the IS_ACTIVE + SYSSIGNATURE gates. |
| 10 | Auth → /api/v1 router | Issue tokens | 200 + Set-Cookie app.access-token / app.refresh-token; temp password ⇒ requiresPasswordChange. |
| 11 | Auth views → Route groups & guards | Land by role | getLandingPath(role) navigates to the role's home. |
| 12 | HttpClient → Middleware chain | Session expiry | Before expiry useSessionWarning offers Extend Session → POST /auth/refresh. A 440 ends the session (sign-out + CSRF clear → /login-timeout); nothing is replayed. Only a CSRF 403 is retried once. |

#### Integrity tamper sweep (live)

_Category: System Admin_

SUPER_ADMIN sweeps a table's ROW_HASH signatures in keyset batches; results are cached and pushed live.

```mermaid
sequenceDiagram
    autonumber
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_sysadmin as System Admin
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_router as /api/v1 router
    participant edge_auth as AuthMiddleware
    participant api_integrity as Integrity Center
    participant edge_cache as Response cache
    participant svc_tamper as Tamper detection
    participant svc_crypto as CryptoVault
    participant fe_sse as Live stream hooks
    participant svc_sse as SSE infrastructure
    actor_admin->>fe_spa: Open Data Integrity
    fe_spa->>fe_router: Guard
    fe_router->>fe_sysadmin: IntegrityCenter
    fe_sysadmin->>fe_http: GET /integrity/tables, /:table/tamper
    fe_http->>edge_chain: HTTPS
    edge_chain->>edge_router: Route
    edge_router->>edge_auth: Authenticate
    edge_auth->>api_integrity: Tamper feed
    api_integrity->>edge_cache: Cache check
    api_integrity->>svc_tamper: Verify each row
    svc_tamper->>svc_crypto: HMAC + timingSafeEqual
    fe_sysadmin->>fe_sse: Open /integrity/stream
    api_integrity->>svc_sse: Register
    svc_sse->>fe_sse: Live updates
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Admin / Super Admin → Next.js app shell | Open Data Integrity | SUPER_ADMIN. |
| 2 | Next.js app shell → Route groups & guards | Guard |  |
| 3 | Route groups & guards → System Admin | IntegrityCenter |  |
| 4 | System Admin → HttpClient | GET /integrity/tables, /:table/tamper |  |
| 5 | HttpClient → Middleware chain | HTTPS |  |
| 6 | Middleware chain → /api/v1 router | Route |  |
| 7 | /api/v1 router → AuthMiddleware | Authenticate |  |
| 8 | AuthMiddleware → Integrity Center | Tamper feed |  |
| 9 | Integrity Center → Response cache | Cache check | TTL 180 s. |
| 10 | Integrity Center → Tamper detection | Verify each row |  |
| 11 | Tamper detection → CryptoVault | HMAC + timingSafeEqual |  |
| 12 | System Admin → Live stream hooks | Open /integrity/stream |  |
| 13 | Integrity Center → SSE infrastructure | Register |  |
| 14 | SSE infrastructure → Live stream hooks | Live updates |  |

#### Data purge with mandatory backup

_Category: System Admin_

Five-step stepper: scope, signed backup, password, phrase, then one atomic purge with drift check, audit and cache flush.

```mermaid
sequenceDiagram
    autonumber
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_sysadmin as System Admin
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_router as /api/v1 router
    participant edge_auth as AuthMiddleware
    participant api_purge as Data Purge & Restore
    participant db_app as appDb pool
    participant svc_backup as Backup subsystem
    participant db_appbulk as appDbBulk pool
    participant svc_crypto as CryptoVault
    participant ext_fs as Filesystem
    participant tbl_gov as Two-person governance
    participant tbl_audit as Audit & alerts
    participant edge_cache as Response cache
    participant svc_email as Email subsystem
    participant ext_smtp as SMTP relay
    actor_admin->>fe_spa: Open Data Management
    fe_spa->>fe_router: Guard
    fe_router->>fe_sysadmin: DataPurge stepper
    fe_sysadmin->>fe_http: POST /data-purge/preview
    fe_http->>edge_chain: HTTPS
    edge_chain->>edge_router: Route
    edge_router->>edge_auth: Authenticate
    edge_auth->>api_purge: Resolve scope
    api_purge->>db_app: Count rows
    api_purge->>svc_backup: POST /backup
    svc_backup->>db_appbulk: Stream tables
    svc_backup->>svc_crypto: Sign manifest
    svc_backup->>ext_fs: Disk copy
    svc_backup->>svc_crypto: Issue token
    api_purge->>svc_crypto: POST /authorise
    api_purge->>tbl_gov: POST /execute
    api_purge->>db_appbulk: Atomic purge
    api_purge->>tbl_audit: Audit row
    api_purge->>edge_cache: Flush caches
    api_purge->>svc_email: Ops alert
    svc_email->>ext_smtp: Send
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Admin / Super Admin → Next.js app shell | Open Data Management | SUPER_ADMIN. |
| 2 | Next.js app shell → Route groups & guards | Guard |  |
| 3 | Route groups & guards → System Admin | DataPurge stepper |  |
| 4 | System Admin → HttpClient | POST /data-purge/preview |  |
| 5 | HttpClient → Middleware chain | HTTPS |  |
| 6 | Middleware chain → /api/v1 router | Route |  |
| 7 | /api/v1 router → AuthMiddleware | Authenticate |  |
| 8 | AuthMiddleware → Data Purge & Restore | Resolve scope | FK closure + confirm phrase. |
| 9 | Data Purge & Restore → appDb pool | Count rows | Interactive appDb pool. |
| 10 | Data Purge & Restore → Backup subsystem | POST /backup | Mandatory before purge. |
| 11 | Backup subsystem → appDbBulk pool | Stream tables | READ ONLY transaction. |
| 12 | Backup subsystem → CryptoVault | Sign manifest | .zip = JSONL + xlsx + manifest + HMAC. |
| 13 | Backup subsystem → Filesystem | Disk copy | db-backup/. |
| 14 | Backup subsystem → CryptoVault | Issue token | Stateless HMAC-signed X-Backup-Token (CryptoVault.signData); no DB row until /execute consumes its jti. Carries the per-table row counts and the high-water PK for append-only log tables. |
| 15 | Data Purge & Restore → CryptoVault | POST /authorise | verifyAdminPassword. |
| 16 | Data Purge & Restore → Two-person governance | POST /execute | Consume token; lockout window, phrase, acknowledgement checks. |
| 17 | Data Purge & Restore → appDbBulk pool | Atomic purge | Drift re-count (tolerance 0, appDb pool) passed; append-only logs counted only up to the backup high-water. ONE appDbBulk transaction; those logs are deleted only up to the high-water. |
| 18 | Data Purge & Restore → Audit & alerts | Audit row | Outside the purge transaction. |
| 19 | Data Purge & Restore → Response cache | Flush caches | Every namespace. |
| 20 | Data Purge & Restore → Email subsystem | Ops alert |  |
| 21 | Email subsystem → SMTP relay | Send |  |

#### Scheduled DB backup

_Category: Runtime_

Leader-only backup schedule writing a signed archive and emailing subscribers.

```mermaid
sequenceDiagram
    autonumber
    participant rt_primary as Cluster primary
    participant rt_workers as HTTP workers
    participant rt_backupsched as Scheduled DB backup
    participant svc_backup as Backup subsystem
    participant db_appbulk as appDbBulk pool
    participant svc_crypto as CryptoVault
    participant ext_fs as Filesystem
    participant svc_email as Email subsystem
    participant ext_smtp as SMTP relay
    participant svc_schedstate as Scheduler state
    rt_primary->>rt_workers: Elect leader
    rt_backupsched->>svc_backup: Run backup
    svc_backup->>db_appbulk: Stream tables
    svc_backup->>svc_crypto: Sign
    svc_backup->>ext_fs: Store archive
    rt_backupsched->>svc_email: Backup email
    svc_email->>ext_smtp: Send
    rt_backupsched->>svc_schedstate: Record dbBackup
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Cluster primary → HTTP workers | Elect leader |  |
| 2 | Scheduled DB backup → Backup subsystem | Run backup |  |
| 3 | Backup subsystem → appDbBulk pool | Stream tables |  |
| 4 | Backup subsystem → CryptoVault | Sign |  |
| 5 | Backup subsystem → Filesystem | Store archive |  |
| 6 | Scheduled DB backup → Email subsystem | Backup email | CAN_RECEIVE_DB_BACKUP admins. |
| 7 | Email subsystem → SMTP relay | Send |  |
| 8 | Scheduled DB backup → Scheduler state | Record dbBackup |  |

#### Metrics, alerts & logs

_Category: System Admin_

Per-route metrics roll up to the primary, alerts email subscribers, and admins read metrics, alert history and live logs.

```mermaid
sequenceDiagram
    autonumber
    participant edge_chain as Middleware chain
    participant edge_trace as Traceability & metrics
    participant rt_alerts as Alerting
    participant rt_rpc as Cluster RPC hub
    participant svc_email as Email subsystem
    participant ext_smtp as SMTP relay
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_sysadmin as System Admin
    participant fe_http as HttpClient
    participant edge_router as /api/v1 router
    participant edge_auth as AuthMiddleware
    participant api_metrics as Metrics & Alerts
    participant tbl_audit as Audit & alerts
    participant api_audit as Logs
    participant svc_logger as Logger
    participant ext_logs as Log files
    edge_chain->>edge_trace: Measure request
    edge_trace->>rt_alerts: Feed MetricsStore
    rt_alerts->>rt_rpc: Merge across workers
    rt_alerts->>svc_email: Raise alert
    svc_email->>ext_smtp: Send
    actor_admin->>fe_spa: Open Logging & Observability
    fe_spa->>fe_router: Guard
    fe_router->>fe_sysadmin: LogsManagement / Metrics
    fe_sysadmin->>fe_http: GET /metrics/summary, /alerts
    fe_http->>edge_chain: HTTPS
    edge_chain->>edge_router: Route
    edge_router->>edge_auth: Authenticate
    edge_auth->>api_metrics: Metrics
    api_metrics->>rt_alerts: Read store
    api_metrics->>tbl_audit: Ack alert
    edge_auth->>api_audit: Logs
    api_audit->>svc_logger: Tail files
    svc_logger->>ext_logs: Daily-rotated logs
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Middleware chain → Traceability & metrics | Measure request | Response time + route-label metrics. |
| 2 | Traceability & metrics → Alerting | Feed MetricsStore |  |
| 3 | Alerting → Cluster RPC hub | Merge across workers |  |
| 4 | Alerting → Email subsystem | Raise alert | CRIT / DEPS / RED / SYS subscription flags. |
| 5 | Email subsystem → SMTP relay | Send |  |
| 6 | Admin / Super Admin → Next.js app shell | Open Logging & Observability |  |
| 7 | Next.js app shell → Route groups & guards | Guard |  |
| 8 | Route groups & guards → System Admin | LogsManagement / Metrics |  |
| 9 | System Admin → HttpClient | GET /metrics/summary, /alerts |  |
| 10 | HttpClient → Middleware chain | HTTPS |  |
| 11 | Middleware chain → /api/v1 router | Route |  |
| 12 | /api/v1 router → AuthMiddleware | Authenticate |  |
| 13 | AuthMiddleware → Metrics & Alerts | Metrics |  |
| 14 | Metrics & Alerts → Alerting | Read store |  |
| 15 | Metrics & Alerts → Audit & alerts | Ack alert | T_SERVER_ALERT_ACK_DEV. |
| 16 | AuthMiddleware → Logs | Logs | Audit search + system log tail. |
| 17 | Logs → Logger | Tail files |  |
| 18 | Logger → Log files | Daily-rotated logs |  |

#### Open the Architecture page

_Category: Support_

How this map reaches the browser: built in memory by the API, served behind a SUPER_ADMIN-only route, never bundled into the frontend.

```mermaid
sequenceDiagram
    autonumber
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_support as Support
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_router as /api/v1 router
    participant edge_auth as AuthMiddleware
    participant api_architecture as System maps
    actor_admin->>fe_spa: Open Support → Architecture
    fe_spa->>fe_router: Guard
    fe_router->>fe_support: ArchitectureView
    fe_support->>fe_http: GET /architecture
    fe_http->>edge_chain: HTTPS
    edge_chain->>edge_router: Route
    edge_router->>edge_auth: Authenticate
    edge_auth->>api_architecture: requireSuperAdmin → map
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Admin / Super Admin → Next.js app shell | Open Support → Architecture | Nav item exists only in the SUPER_ADMIN block. |
| 2 | Next.js app shell → Route groups & guards | Guard | ProtectedRoute SUPER_ADMIN — a convenience, not the control. |
| 3 | Route groups & guards → Support | ArchitectureView | Lazy-loaded route. |
| 4 | Support → HttpClient | GET /architecture | architecture.api.ts. |
| 5 | HttpClient → Middleware chain | HTTPS |  |
| 6 | Middleware chain → /api/v1 router | Route |  |
| 7 | /api/v1 router → AuthMiddleware | Authenticate |  |
| 8 | AuthMiddleware → System maps | requireSuperAdmin → map | The real gate: every other role gets 403 with no map content. The map is built once per process from architectureModel.ts and held in memory. |

#### Provision an admin account

_Category: System Admin_

A Super Admin (or an Admin, for USER accounts) creates an admin with a temporary password and per-flag permissions; the row is signed.

```mermaid
sequenceDiagram
    autonumber
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_sysadmin as System Admin
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_router as /api/v1 router
    participant edge_auth as AuthMiddleware
    participant api_admin as Access Control
    participant svc_crypto as CryptoVault
    participant tbl_people as Identity & admins
    participant svc_email as Email subsystem
    participant ext_smtp as SMTP relay
    actor_admin->>fe_spa: Open Access Control
    fe_spa->>fe_router: Guard
    fe_router->>fe_sysadmin: AdminManagementView
    fe_sysadmin->>fe_http: POST /admin-management
    fe_http->>edge_chain: HTTPS
    edge_chain->>edge_router: Route
    edge_router->>edge_auth: Authenticate
    edge_auth->>api_admin: Create
    api_admin->>svc_crypto: Temporary password + SYSSIGNATURE
    api_admin->>tbl_people: INSERT T_ADMINS_DEV
    api_admin->>svc_email: Access email
    svc_email->>ext_smtp: Send
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Admin / Super Admin → Next.js app shell | Open Access Control | ADMIN or SUPER_ADMIN; an ADMIN may create USER accounts only. |
| 2 | Next.js app shell → Route groups & guards | Guard |  |
| 3 | Route groups & guards → System Admin | AdminManagementView |  |
| 4 | System Admin → HttpClient | POST /admin-management | Role + CAN_* flags. |
| 5 | HttpClient → Middleware chain | HTTPS |  |
| 6 | Middleware chain → /api/v1 router | Route |  |
| 7 | /api/v1 router → AuthMiddleware | Authenticate |  |
| 8 | AuthMiddleware → Access Control | Create |  |
| 9 | Access Control → CryptoVault | Temporary password + SYSSIGNATURE | bcrypt/argon2 hash wrapped with a 72 h expiry; HMAC SYSSIGNATURE over the admin's fields incl. flags. |
| 10 | Access Control → Identity & admins | INSERT T_ADMINS_DEV |  |
| 11 | Access Control → Email subsystem | Access email | Temporary password to the new admin; first login forces a change. |
| 12 | Email subsystem → SMTP relay | Send |  |

#### Restore from a signed archive

_Category: System Admin_

A Super Admin restores a verified backup in one appDbBulk transaction; every signed row's original ROW_HASH is verified before it is re-signed.

```mermaid
sequenceDiagram
    autonumber
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_sysadmin as System Admin
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_router as /api/v1 router
    participant edge_auth as AuthMiddleware
    participant api_purge as Data Purge & Restore
    participant svc_backup as Backup subsystem
    participant db_appbulk as appDbBulk pool
    participant svc_crypto as CryptoVault
    actor_admin->>fe_spa: Open Data Management → Restore
    fe_spa->>fe_router: Guard
    fe_router->>fe_sysadmin: Restore stepper
    fe_sysadmin->>fe_http: POST /data-purge/restore
    fe_http->>edge_chain: HTTPS
    edge_chain->>edge_router: Route
    edge_router->>edge_auth: Authenticate
    edge_auth->>api_purge: Restore
    api_purge->>svc_backup: DataRestoreService.restore
    svc_backup->>db_appbulk: One restore transaction
    svc_backup->>svc_crypto: Verify, then re-sign
    fe_http-->>fe_sysadmin: Show result
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Admin / Super Admin → Next.js app shell | Open Data Management → Restore | SUPER_ADMIN. |
| 2 | Next.js app shell → Route groups & guards | Guard |  |
| 3 | Route groups & guards → System Admin | Restore stepper |  |
| 4 | System Admin → HttpClient | POST /data-purge/restore | Archive upload + password + confirm phrase. |
| 5 | HttpClient → Middleware chain | HTTPS |  |
| 6 | Middleware chain → /api/v1 router | Route |  |
| 7 | /api/v1 router → AuthMiddleware | Authenticate |  |
| 8 | AuthMiddleware → Data Purge & Restore | Restore | Archive HMAC verified before any write. |
| 9 | Data Purge & Restore → Backup subsystem | DataRestoreService.restore | Ordered inserts, identity FK remap of every IDENTITY parent in the archive. |
| 10 | Backup subsystem → appDbBulk pool | One restore transaction |  |
| 11 | Backup subsystem → CryptoVault | Verify, then re-sign | Original ROW_HASH verified over the ORIGINAL values; valid → re-signed over the new PK / FKs; invalid or NULL → restored with ROW_HASH NULL, TAMPER_DETECTED, counted in tamperedRowsRestoredUnsigned. |
| 12 | HttpClient → System Admin | Show result | RestorePanel renders the report; tamperedRowsRestoredUnsigned > 0 ⇒ TamperedRestoreAlert: persistent danger alert with the total, per-table counts and a link to /system-admin/data-integrity. |

#### Health probes

_Category: Platform_

Liveness never touches the database; readiness checks the pools that gate traffic.

```mermaid
sequenceDiagram
    autonumber
    participant edge_router as /api/v1 router
    participant api_platform as Platform
    participant db_app as appDb pool
    participant svc_wrapper as Mira (@paunlagui/mira)
    edge_router->>api_platform: GET /health/live
    edge_router->>api_platform: GET /health/ready
    api_platform->>db_app: appDb pool
    svc_wrapper->>db_app: Pool health
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | /api/v1 router → Platform | GET /health/live | Public, rate-limit exempt; 200 with the pid while the process runs. |
| 2 | /api/v1 router → Platform | GET /health/ready | 503 until every pool answers and every breaker is closed. |
| 3 | Platform → appDb pool | appDb pool | Gates readiness. |
| 4 | Mira (@paunlagui/mira) → appDb pool | Pool health | Mira's health monitor and breaker sit underneath every query. |

#### Version history and Dev Docs

_Category: Support_

Release notes are public; the developer docs are served from disk to admins only.

```mermaid
sequenceDiagram
    autonumber
    participant actor_admin as Admin / Super Admin
    participant fe_spa as Next.js app shell
    participant fe_router as Route groups & guards
    participant fe_support as Support
    participant fe_http as HttpClient
    participant edge_chain as Middleware chain
    participant edge_router as /api/v1 router
    participant api_support as Changelog & Dev Docs
    participant ext_fs as Filesystem
    participant edge_auth as AuthMiddleware
    actor_admin->>fe_spa: Open Support
    fe_spa->>fe_router: Guard
    fe_router->>fe_support: Changelog / DevDocs view
    fe_support->>fe_http: GET /changelog/public, /dev-docs/tree
    fe_http->>edge_chain: HTTPS
    edge_chain->>edge_router: Route
    edge_router->>api_support: Public changelog
    api_support->>ext_fs: Read data/changelog.enc
    edge_auth->>api_support: Dev Docs (admins)
    api_support->>ext_fs: Read dev-docs/*.md
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Admin / Super Admin → Next.js app shell | Open Support |  |
| 2 | Next.js app shell → Route groups & guards | Guard | Version History is public; Dev Docs is ADMIN / SUPER_ADMIN. |
| 3 | Route groups & guards → Support | Changelog / DevDocs view |  |
| 4 | Support → HttpClient | GET /changelog/public, /dev-docs/tree |  |
| 5 | HttpClient → Middleware chain | HTTPS |  |
| 6 | Middleware chain → /api/v1 router | Route |  |
| 7 | /api/v1 router → Changelog & Dev Docs | Public changelog | No session needed. |
| 8 | Changelog & Dev Docs → Filesystem | Read data/changelog.enc | Changelog and release state live in an AES-256-GCM encrypted JSON file, not a table. |
| 9 | AuthMiddleware → Changelog & Dev Docs | Dev Docs (admins) | requireAdminAccess on every /dev-docs route. |
| 10 | Changelog & Dev Docs → Filesystem | Read dev-docs/*.md | Served at request time; never bundled into the frontend. |

#### Restart detection & boot emails

_Category: System Admin_

How the server notices it was killed or lost power, what it emails on every start, and the Alert History row a WARNING or CRITICAL boot email leaves.

```mermaid
sequenceDiagram
    autonumber
    participant rt_workers as HTTP workers
    participant rt_runmarker as Restart marker & boot emails
    participant ext_fs as Filesystem
    participant rt_alerts as Alerting
    participant svc_email as Email subsystem
    participant ext_smtp as SMTP relay
    participant tbl_audit as Audit & alerts
    rt_workers->>rt_runmarker: Leader reads the marker
    rt_runmarker->>ext_fs: Write RUNNING, heartbeat 30 s
    rt_runmarker->>rt_alerts: Notices after pool init
    rt_alerts->>svc_email: Lifecycle email
    svc_email->>ext_smtp: Send
    rt_alerts->>tbl_audit: Alert History row
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP workers → Restart marker & boot emails | Leader reads the marker | Read BEFORE the first write: UNCLEAN (RUNNING/STOPPING), CLEAN, FIRST_BOOT, UNREADABLE or HANDOVER. |
| 2 | Restart marker & boot emails → Filesystem | Write RUNNING, heartbeat 30 s | Atomic tmp + rename; a synchronous exit hook writes STOPPED (exit code, reason) on every process.exit. |
| 3 | Restart marker & boot emails → Alerting | Notices after pool init | UNCLEAN: one CRITICAL 'restarted without a clean shutdown'. Otherwise 'Server started' (NOTICE/WARNING, at most one per 15 min, but always sent when the previous stop emailed since the last started notice). Forced exit and crash are not re-reported. |
| 4 | Alerting → Email subsystem | Lifecycle email | notifyLifecycleNow, bounded at 5 s, gated by ENABLE_SERVER_NOTIFICATIONS. |
| 5 | Email subsystem → SMTP relay | Send |  |
| 6 | Alerting → Audit & alerts | Alert History row | A WARNING or CRITICAL boot email writes one T_SERVER_ALERT_LOG_DEV FIRED row (ALERT_KEY <RULE>::process, the real EMAIL_STATUS, DISABLED when mail is off) after the send settles. NOTICE is never written. |

### 2.6 Caveats

- Project modules are folded into their API module node; only cross-cutting services are separate nodes.
- Table groups bundle related tables; see each node's subtitle/description for the members.

## 3. Runtime view

Dynamic behaviour of the backend process: what triggers it, the cluster processes, scheduled jobs, guards and limits, shutdown/crash handling, observability and the resources it holds.

> CATHERINE — backend runtime: scheduling, backup, resilience, shutdown — map verified **2026-11-03**. 44 components, 95 connections, 21 flows.

### 3.1 Layers

| Layer | Components | Responsibility |
| --- | ---: | --- |
| Triggers | 5 | What sets the server in motion: the Windows service manager, OS signals, the clock, HTTP clients and faults. |
| Processes | 5 | Boot, the cluster primary, HTTP workers, the cron-leader role and the primary-owned shared state. |
| Schedulers & jobs | 3 | Everything that runs on a timer: scheduled backups, log retention, the alert poll. Projects add their own jobs here. |
| Guards & limits | 8 | What stops one bad request, job or dependency from taking the server down. |
| Shutdown & crash | 9 | Graceful stop, the forced-exit failsafe and crash handling, in teardown order. |
| Observability | 8 | Logs, metrics, health probes and the alert emails they drive. |
| Resources | 6 | What the runtime holds and touches: Oracle pools, tables, the backup directory, log files, SMTP. |

### 3.2 Diagrams

**Layer context** — how the layers talk to each other (connection kinds and counts).

```mermaid
flowchart LR
    L_trigger["<b>Triggers</b><br/><small>5 components</small>"]:::trigger
    L_process["<b>Processes</b><br/><small>5 components</small>"]:::process
    L_schedule["<b>Schedulers & jobs</b><br/><small>3 components</small>"]:::schedule
    L_guard["<b>Guards & limits</b><br/><small>8 components</small>"]:::guard
    L_lifecycle["<b>Shutdown & crash</b><br/><small>9 components</small>"]:::lifecycle
    L_observe["<b>Observability</b><br/><small>8 components</small>"]:::observe
    L_resource["<b>Resources</b><br/><small>6 components</small>"]:::resource
    L_trigger -->|"Signal / exit code ×2, HTTP ×1"| L_process
    L_trigger -->|"Signal / exit code ×2"| L_lifecycle
    L_trigger -->|"Scheduled trigger ×3"| L_schedule
    L_process -->|"Signal / exit code ×2"| L_trigger
    L_process -->|"Cluster IPC ×1, In-process call ×1"| L_lifecycle
    L_process -->|"Oracle ×1"| L_resource
    L_process -->|"In-process call ×1, Log event ×1"| L_observe
    L_process -->|"In-process call ×5"| L_guard
    L_process -->|"In-process call ×3"| L_schedule
    L_schedule -->|"In-process call ×1"| L_guard
    L_schedule -->|"SMTP ×1, Filesystem ×1"| L_resource
    L_schedule -->|"In-process call ×3"| L_observe
    L_guard -->|"Oracle ×5, Filesystem ×1"| L_resource
    L_guard -->|"HTTP ×4"| L_trigger
    L_guard -->|"Log event ×5, In-process call ×1"| L_observe
    L_guard -->|"Cluster IPC ×2"| L_process
    L_lifecycle -->|"In-process call ×7"| L_observe
    L_lifecycle -->|"In-process call ×2"| L_schedule
    L_lifecycle -->|"In-process call ×1"| L_guard
    L_lifecycle -->|"Server-Sent Events ×1, Signal / exit code ×2"| L_trigger
    L_lifecycle -->|"Oracle ×2, Filesystem ×1"| L_resource
    L_observe -->|"Filesystem ×1, SMTP ×1, Oracle ×2"| L_resource
    L_observe -->|"Cluster IPC ×2"| L_process
    classDef trigger fill:#f59e0b33,stroke:#f59e0b,stroke-width:2px,color:#111
    classDef process fill:#38bdf833,stroke:#38bdf8,stroke-width:2px,color:#111
    classDef schedule fill:#fb923c33,stroke:#fb923c,stroke-width:2px,color:#111
    classDef guard fill:#a78bfa33,stroke:#a78bfa,stroke-width:2px,color:#111
    classDef lifecycle fill:#f8717133,stroke:#f87171,stroke-width:2px,color:#111
    classDef observe fill:#2dd4bf33,stroke:#2dd4bf,stroke-width:2px,color:#111
    classDef resource fill:#f472b633,stroke:#f472b6,stroke-width:2px,color:#111
```

**Component detail** — every component and connection, coloured by kind. Labels for each connection are in the interface catalogue below.

```mermaid
flowchart LR
    subgraph L_trigger["Triggers"]
        direction TB
        trg_winsw["<b>WinSW service</b><br/><small>start · stop · restart</small>"]:::trigger
        trg_signal["<b>OS signals</b><br/><small>SIGTERM · SIGINT · SIGBREAK</small>"]:::trigger
        trg_clock["<b>Clock</b><br/><small>interval sweeps · exact timers</small>"]:::trigger
        trg_http["<b>HTTP clients</b><br/><small>browser · SSE · probes</small>"]:::trigger
        trg_fault["<b>Faults</b><br/><small>uncaught · unhandled · EADDRINUSE</small>"]:::trigger
    end
    subgraph L_process["Processes"]
        direction TB
        proc_boot["<b>Boot sequence</b><br/><small>dotenv · bootGuard</small>"]:::process
        proc_primary["<b>Cluster primary</b><br/><small>ClusterSupervisor</small>"]:::process
        proc_worker["<b>HTTP worker</b><br/><small>server.ts → app.ts</small>"]:::process
        proc_leader["<b>Cron leader</b><br/><small>CRON_LEADER=true</small>"]:::process
        proc_rpc["<b>Shared state (RPC)</b><br/><small>ClusterRpcHub · PrimaryStateServices</small>"]:::process
    end
    subgraph L_schedule["Schedulers & jobs"]
        direction TB
        sch_alertpoll["<b>Alert poll</b><br/><small>AlertNotifierService.start</small>"]:::schedule
        sch_logret["<b>Log retention</b><br/><small>LogRetentionService</small>"]:::schedule
        sch_backup["<b>DB-backup scheduler</b><br/><small>_scheduleDbBackup</small>"]:::schedule
    end
    subgraph L_guard["Guards & limits"]
        direction TB
        grd_secf["<b>Security filter</b><br/><small>strikes → IP block · step 2</small>"]:::guard
        grd_rate["<b>Rate limiter</b><br/><small>sliding window · step 12</small>"]:::guard
        grd_reqwd["<b>Request watchdog</b><br/><small>RequestWatchdog · IdleWatchdog</small>"]:::guard
        grd_burst["<b>Stall-burst detector</b><br/><small>WatchdogBurstDetector</small>"]:::guard
        grd_pool["<b>Pool health + breaker</b><br/><small>PoolHealthMonitor · withConnection</small>"]:::guard
        grd_batch["<b>BatchGuard</b><br/><small>bounded concurrency · retry budget</small>"]:::guard
        grd_backupwd["<b>Backup watchdog + lease</b><br/><small>runGuarded · FileLease</small>"]:::guard
        grd_resign["<b>Restore verify-then-sign</b><br/><small>DataRestoreService._verifyThenSign</small>"]:::guard
    end
    subgraph L_lifecycle["Shutdown & crash"]
        direction TB
        lc_crash["<b>Crash handler</b><br/><small>[FATAL] · grace 10 s · exit 1</small>"]:::lifecycle
        lc_shutdown["<b>gracefulShutdown</b><br/><small>isShuttingDown · single entry</small>"]:::lifecycle
        lc_failsafe["<b>Forced-exit failsafe</b><br/><small>FORCED_EXIT_MS ≤ 1 834 000</small>"]:::lifecycle
        lc_inflight["<b>In-flight wait</b><br/><small>HttpInFlightTracker</small>"]:::lifecycle
        lc_sse["<b>SSE drain</b><br/><small>SseConnectionRegistry</small>"]:::lifecycle
        lc_drain["<b>Notify drain</b><br/><small>InFlightTaskRegistry</small>"]:::lifecycle
        lc_audit["<b>Audit flush</b><br/><small>AuditLogService.flushPending</small>"]:::lifecycle
        lc_close["<b>Close & exit</b><br/><small>pools · transporter · exit code</small>"]:::lifecycle
        lc_marker["<b>Restart marker</b><br/><small>ServerRunMarker · server-run.json</small>"]:::lifecycle
    end
    subgraph L_observe["Observability"]
        direction TB
        obs_health["<b>Health probes</b><br/><small>/health/live · /ready · /</small>"]:::observe
        obs_logger["<b>Logger</b><br/><small>RFC 5424 · redaction · queue cap</small>"]:::observe
        obs_relay["<b>Critical relay</b><br/><small>critRelay</small>"]:::observe
        obs_notifier["<b>Alert notifier</b><br/><small>AlertNotifierService</small>"]:::observe
        obs_shutdownmail["<b>Shutdown notifier</b><br/><small>ShutdownNotifier</small>"]:::observe
        obs_startmail["<b>Startup notifier</b><br/><small>StartupNotifier</small>"]:::observe
        obs_metrics["<b>Metrics</b><br/><small>MetricsStore · MetricsService</small>"]:::observe
        obs_sched["<b>Scheduler state</b><br/><small>SchedulerStateService</small>"]:::observe
    end
    subgraph L_resource["Resources"]
        direction TB
        res_pools["<b>Oracle pools</b><br/><small>appDb · appDbBulk</small>"]:::resource
        res_db["<b>App tables</b><br/><small>audit · alerts</small>"]:::resource
        res_backupdir["<b>Backup directory</b><br/><small>.zip · .part · .backup-run.lease</small>"]:::resource
        res_marker["<b>Run marker file</b><br/><small>data/server-run.json</small>"]:::resource
        res_logs["<b>Log files</b><br/><small>logs/YYYY/MM/DD/</small>"]:::resource
        res_smtp["<b>SMTP relay</b><br/><small>SharedTransporter</small>"]:::resource
    end
    subgraph L_process["Processes"]
        direction TB
    end
    trg_winsw -.-> proc_boot
    linkStyle 0 stroke:#f87171
    trg_winsw -.-> trg_signal
    linkStyle 1 stroke:#f87171
    trg_signal -.-> lc_shutdown
    linkStyle 2 stroke:#f87171
    trg_signal -.-> proc_primary
    linkStyle 3 stroke:#f87171
    trg_fault -.-> lc_crash
    linkStyle 4 stroke:#f87171
    trg_http ==> proc_worker
    linkStyle 5 stroke:#38bdf8
    trg_clock -.-> sch_backup
    linkStyle 6 stroke:#fb923c
    trg_clock -.-> sch_logret
    linkStyle 7 stroke:#fb923c
    trg_clock -.-> sch_alertpoll
    linkStyle 8 stroke:#fb923c
    proc_boot -.-> trg_winsw
    linkStyle 9 stroke:#f87171
    proc_boot --> proc_worker
    linkStyle 10 stroke:#94a3b8
    proc_boot --> proc_primary
    linkStyle 11 stroke:#94a3b8
    proc_primary -.-> proc_worker
    linkStyle 12 stroke:#c084fc
    proc_primary -.-> proc_leader
    linkStyle 13 stroke:#c084fc
    proc_primary --> proc_rpc
    linkStyle 14 stroke:#94a3b8
    proc_primary -.-> lc_shutdown
    linkStyle 15 stroke:#c084fc
    proc_primary -.-> trg_winsw
    linkStyle 16 stroke:#f87171
    proc_worker -.-> proc_rpc
    linkStyle 17 stroke:#c084fc
    proc_worker ==> res_pools
    linkStyle 18 stroke:#fbbf24
    proc_worker --> obs_health
    linkStyle 19 stroke:#94a3b8
    proc_worker --> proc_leader
    linkStyle 20 stroke:#94a3b8
    proc_worker --> grd_secf
    linkStyle 21 stroke:#94a3b8
    proc_worker --> grd_rate
    linkStyle 22 stroke:#94a3b8
    proc_worker --> grd_reqwd
    linkStyle 23 stroke:#94a3b8
    proc_worker --> grd_pool
    linkStyle 24 stroke:#94a3b8
    proc_worker -.-> obs_logger
    linkStyle 25 stroke:#2dd4bf
    proc_worker --> grd_resign
    linkStyle 26 stroke:#94a3b8
    proc_leader --> sch_alertpoll
    linkStyle 27 stroke:#94a3b8
    proc_leader --> sch_logret
    linkStyle 28 stroke:#94a3b8
    proc_leader --> sch_backup
    linkStyle 29 stroke:#94a3b8
    proc_leader --> lc_marker
    linkStyle 30 stroke:#94a3b8
    sch_backup --> grd_backupwd
    linkStyle 31 stroke:#94a3b8
    sch_backup -.-> res_smtp
    linkStyle 32 stroke:#f472b6
    sch_backup --> obs_sched
    linkStyle 33 stroke:#94a3b8
    sch_logret -.-> res_logs
    linkStyle 34 stroke:#a3e635
    sch_alertpoll --> obs_metrics
    linkStyle 35 stroke:#94a3b8
    sch_alertpoll --> obs_notifier
    linkStyle 36 stroke:#94a3b8
    grd_reqwd ==> res_pools
    linkStyle 37 stroke:#fbbf24
    grd_reqwd ==> trg_http
    linkStyle 38 stroke:#38bdf8
    grd_reqwd --> grd_burst
    linkStyle 39 stroke:#94a3b8
    grd_burst -.-> obs_logger
    linkStyle 40 stroke:#2dd4bf
    grd_backupwd -.-> res_backupdir
    linkStyle 41 stroke:#a3e635
    grd_backupwd ==> res_pools
    linkStyle 42 stroke:#fbbf24
    grd_backupwd -.-> obs_logger
    linkStyle 43 stroke:#2dd4bf
    grd_pool ==> res_pools
    linkStyle 44 stroke:#fbbf24
    grd_pool -.-> obs_logger
    linkStyle 45 stroke:#2dd4bf
    grd_pool --> obs_metrics
    linkStyle 46 stroke:#94a3b8
    grd_pool ==> trg_http
    linkStyle 47 stroke:#38bdf8
    grd_rate -.-> proc_rpc
    linkStyle 48 stroke:#c084fc
    grd_rate ==> trg_http
    linkStyle 49 stroke:#38bdf8
    grd_secf -.-> proc_rpc
    linkStyle 50 stroke:#c084fc
    grd_secf ==> trg_http
    linkStyle 51 stroke:#38bdf8
    grd_secf -.-> obs_logger
    linkStyle 52 stroke:#2dd4bf
    grd_batch ==> res_pools
    linkStyle 53 stroke:#fbbf24
    grd_resign ==> res_db
    linkStyle 54 stroke:#fbbf24
    grd_resign -.-> obs_logger
    linkStyle 55 stroke:#2dd4bf
    lc_crash --> obs_notifier
    linkStyle 56 stroke:#94a3b8
    lc_crash --> lc_shutdown
    linkStyle 57 stroke:#94a3b8
    lc_shutdown --> lc_failsafe
    linkStyle 58 stroke:#94a3b8
    lc_shutdown --> lc_marker
    linkStyle 59 stroke:#94a3b8
    lc_shutdown --> sch_alertpoll
    linkStyle 60 stroke:#94a3b8
    lc_shutdown --> sch_logret
    linkStyle 61 stroke:#94a3b8
    lc_shutdown --> lc_audit
    linkStyle 62 stroke:#94a3b8
    lc_shutdown --> obs_shutdownmail
    linkStyle 63 stroke:#94a3b8
    lc_shutdown --> lc_inflight
    linkStyle 64 stroke:#94a3b8
    lc_inflight --> lc_sse
    linkStyle 65 stroke:#94a3b8
    lc_inflight --> grd_reqwd
    linkStyle 66 stroke:#94a3b8
    lc_inflight --> obs_shutdownmail
    linkStyle 67 stroke:#94a3b8
    lc_inflight --> lc_drain
    linkStyle 68 stroke:#94a3b8
    lc_sse -.-> trg_http
    linkStyle 69 stroke:#e879f9
    lc_drain --> lc_audit
    linkStyle 70 stroke:#94a3b8
    lc_drain --> lc_close
    linkStyle 71 stroke:#94a3b8
    lc_audit ==> res_db
    linkStyle 72 stroke:#fbbf24
    lc_close ==> res_pools
    linkStyle 73 stroke:#fbbf24
    lc_close --> obs_notifier
    linkStyle 74 stroke:#94a3b8
    lc_failsafe --> obs_notifier
    linkStyle 75 stroke:#94a3b8
    lc_close -.-> trg_winsw
    linkStyle 76 stroke:#f87171
    lc_failsafe --> obs_shutdownmail
    linkStyle 77 stroke:#94a3b8
    lc_failsafe --> lc_marker
    linkStyle 78 stroke:#94a3b8
    lc_close --> lc_marker
    linkStyle 79 stroke:#94a3b8
    lc_crash --> lc_marker
    linkStyle 80 stroke:#94a3b8
    lc_marker -.-> res_marker
    linkStyle 81 stroke:#a3e635
    lc_marker --> obs_startmail
    linkStyle 82 stroke:#94a3b8
    obs_startmail --> obs_notifier
    linkStyle 83 stroke:#94a3b8
    lc_failsafe -.-> trg_winsw
    linkStyle 84 stroke:#f87171
    obs_logger -.-> res_logs
    linkStyle 85 stroke:#a3e635
    obs_logger -.-> obs_notifier
    linkStyle 86 stroke:#2dd4bf
    obs_logger -.-> obs_relay
    linkStyle 87 stroke:#2dd4bf
    obs_relay -.-> obs_notifier
    linkStyle 88 stroke:#c084fc
    obs_notifier -.-> res_smtp
    linkStyle 89 stroke:#f472b6
    obs_notifier ==> res_db
    linkStyle 90 stroke:#fbbf24
    obs_metrics -.-> proc_rpc
    linkStyle 91 stroke:#c084fc
    obs_sched -.-> proc_rpc
    linkStyle 92 stroke:#c084fc
    obs_health ==> res_pools
    linkStyle 93 stroke:#fbbf24
    obs_shutdownmail --> obs_notifier
    linkStyle 94 stroke:#94a3b8
    classDef trigger fill:#f59e0b22,stroke:#f59e0b,color:#111
    classDef process fill:#38bdf822,stroke:#38bdf8,color:#111
    classDef schedule fill:#fb923c22,stroke:#fb923c,color:#111
    classDef guard fill:#a78bfa22,stroke:#a78bfa,color:#111
    classDef lifecycle fill:#f8717122,stroke:#f87171,color:#111
    classDef observe fill:#2dd4bf22,stroke:#2dd4bf,color:#111
    classDef resource fill:#f472b622,stroke:#f472b6,color:#111
```

| Kind | Meaning | Arrow | Edges |
| --- | --- | --- | ---: |
| `signal` | Signal / exit code | `-.->` | 9 |
| `schedule` | Scheduled trigger | `-.->` | 3 |
| `call` | In-process call | `-->` | 44 |
| `ipc` | Cluster IPC | `-.->` | 9 |
| `http` | HTTP | `==>` | 5 |
| `sse` | Server-Sent Events | `-.->` | 1 |
| `log` | Log event | `-.->` | 8 |
| `sql` | Oracle | `==>` | 10 |
| `fs` | Filesystem | `-.->` | 4 |
| `smtp` | SMTP | `-.->` | 2 |

### 3.3 Component catalogue

#### Triggers

_What sets the server in motion: the Windows service manager, OS signals, the clock, HTTP clients and faults._

**WinSW service** — `trg.winsw` · start · stop · restart

Runs backend.exe as a Windows service. Restarts it on a non-zero exit (onfailure restart). <stoptimeout> 1860 s must stay above the forced-exit failsafe; <preshutdown> gives a host reboot 5 min (WinSW v3 only).

- _files:_ `Backend/deploy/winsw/catherine-backend-service.xml`, `Backend/deploy/winsw/README.md`

**OS signals** — `trg.signal` · SIGTERM · SIGINT · SIGBREAK

A stop request. On Windows Ctrl+C maps to SIGINT and Ctrl+Break to SIGBREAK (SIGTERM never fires there), so all three start the same graceful shutdown. A second signal is ignored.

- _files:_ `Backend/server.ts`

**Clock** — `trg.clock` · interval sweeps · exact timers

Backup event timers use a configurable post-event delay (default 15 min), with a 15-min interval sweep and optional boot catch-up. Log retention checks every 15 min; alert polling uses an interval (default 60 s). bootEnv.ts sets process TZ from APP_TZ (default Asia/Manila) before the other server imports.

- _files:_ `Backend/server.ts`, `Backend/src/config/bootEnv.ts`

**HTTP clients** — `trg.http` · browser · SSE · probes

Every inbound request and held-open SSE stream; also the WinSW / load-balancer health probes.

- _files:_ `Backend/src/app.ts`

**Faults** — `trg.fault` · uncaught · unhandled · EADDRINUSE

An uncaught exception, an unhandled promise rejection, or a listen error such as a port already in use.

- _files:_ `Backend/server.ts`

#### Processes

_Boot, the cluster primary, HTTP workers, the cron-leader role and the primary-owned shared state._

**Boot sequence** — `proc.boot` · dotenv · bootGuard

.env resolved beside the exe (runtimePaths), TZ pinned, then validateSecrets (production: weak/placeholder secrets, DEMO_MODE=true, unset CORS_ORIGINS, invalid MONEY_* config → BOOT GUARD banner, exit 1). A missing HTTPS PFX is a [FATAL] line + exit 1. The port is never bound in any of these.

- _files:_ `Backend/server.ts`, `Backend/src/config/bootGuard.ts`, `Backend/src/utils/runtimePaths.ts`

**Cluster primary** — `proc.primary` · ClusterSupervisor

ENABLE_CLUSTERING=true only. Supervises — no pools, no HTTP. Forks NUM_WORKERS, respawns with backoff 1→30 s, elects one cron leader, trips a crash-loop cap (5 exits / 60 s), stops leaderless clusters with exit 1, forwards stop signals over IPC.

- _files:_ `Backend/src/utils/cluster/ClusterSupervisor.ts`, `Backend/src/utils/clusterRole.ts`, `Backend/src/constants/clusterIpc.ts`

**HTTP worker** — `proc.worker` · server.ts → app.ts

Initialises the Oracle pools (then reloads the session families ended within the access-token lifetime, so a restart does not revive a signed-out token), serves app.ts through the 13-step middleware chain, and installs the server-level request listeners (watchdog, in-flight tracker). In single-process mode it is the only process and always the cron leader. Request intake: Brotli bodies 415; a gzip body with extra bytes after the compressed data no longer crashes it (body-parser 2.4.0); multipart field-name index max 100 on every upload route (multer); client address from proxy-addr 2.0.8 with trust proxy from TRUST_PROXY (deployed as off or a hop count, never a subnet) and compression 1.8.2.

- _files:_ `Backend/src/utils/consoleManager.ts`, `Backend/server.ts`, `Backend/src/app.ts`, `Backend/src/config/database.ts`

**Cron leader** — `proc.leader` · CRON_LEADER=true

The one worker that runs scheduled work: AlertNotifier (started before pool init so a pool-init failure is caught), log retention and the DB-backup scheduler. On its death the replacement inherits leadership.

- _files:_ `Backend/src/utils/clusterRole.ts`, `Backend/server.ts`

**Shared state (RPC)** — `proc.rpc` · ClusterRpcHub · PrimaryStateServices

Primary-owned state workers query over validated IPC: rate-limit counters, login-lockout counters, ended session families (access-token revocation), security-filter strikes and blocks, scheduler state, merged metrics, recipient-cache invalidation. Single-process mode registers no IPC listener at all.

- _files:_ `Backend/src/utils/cluster/workerRpcWiring.ts`, `Backend/src/utils/cluster/ClusterRpcHub.ts`, `Backend/src/utils/cluster/ClusterRpcClient.ts`, `Backend/src/utils/cluster/PrimaryStateServices.ts`, `Backend/src/utils/cluster/ipcSchemas.ts`

#### Schedulers & jobs

_Everything that runs on a timer: scheduled backups, log retention, the alert poll. Projects add their own jobs here._

**DB-backup scheduler** — `sch.backup` · _scheduleDbBackup

Its own exact-time timers fire DB_BACKUP_EVENT_DELAY_MS (15 min) after a scheduled backup event; a 15-min sweep and boot catch-up back it up. triggerScheduledBackup is idempotent when nothing is due. Re-arms whatever the outcome.

- _files:_ `Backend/server.ts`, `Backend/src/services/BackupScheduleService.ts`, `Backend/src/services/BackupEmailService.ts`

**Log retention** — `sch.logret` · LogRetentionService

Leader only, outside the pool-init chain so a DB outage cannot suspend it. Checks every 15 min whether today was swept; deletes logs/YYYY/MM/DD day folders older than LOG_RETENTION_DAYS (90). Today and yesterday can never be deleted.

- _files:_ `Backend/src/services/LogRetentionService.ts`

**Alert poll** — `sch.alertpoll` · AlertNotifierService.start

A plain setInterval (never node-cron) calling MetricsService.evaluateAlerts every ALERT_POLL_INTERVAL_MS (60 s); Emails on FIRED / ESCALATED, re-notifies a still-firing alert every ALERT_EMAIL_COOLDOWN_MIN (30 min) unless acked, RESOLVED after 3 clear polls. Off unless ENABLE_SERVER_NOTIFICATIONS=true. 2.1.16: until SERVER_ALERT_ACK has been read once, each tick retries the read (single-flight with start) and, with alerts active, waits for it at most ACK_HYDRATE_WAIT_MS (2 s), so a restart mid-outage never re-sends FIRED for an acked incident.

- _files:_ `Backend/src/services/AlertNotifierService.ts`, `Backend/src/services/MetricsService.ts`

#### Guards & limits

_What stops one bad request, job or dependency from taking the server down._

**Request watchdog** — `grd.reqwd` · RequestWatchdog · IdleWatchdog

One ProgressScope per request. Progress = a finished or in-flight DB call (up to 30 min), SMTP steps, BatchGuard items, socket bytes, explicit touch(). Idle past 120 s (10 min on LONG routes, floor 65 s) → scope aborted, 504 RequestStalledError, later DB calls refused. SSE streams exempt.

- _files:_ `Backend/src/utils/progress/RequestWatchdog.ts`, `Backend/src/utils/progress/IdleWatchdog.ts`, `Backend/src/utils/progress/ProgressScope.ts`, `Backend/src/utils/progress/progress.ts`, `Backend/src/constants/requestWatchdog.ts`

**Stall-burst detector** — `grd.burst` · WatchdogBurstDetector

One cut sends no email; WATCHDOG_ALERT_BURST (3) cuts within 10 min emit ONE critical WATCHDOG_BURST_ALERT naming the top routes and last-progress sources. Per process.

- _files:_ `Backend/src/utils/progress/WatchdogBurstDetector.ts`

**Backup watchdog + lease** — `grd.backupwd` · runGuarded · FileLease

A backup idle for DB_BACKUP_IDLE_TIMEOUT_MS (10 min) is cancelled and nothing is published (no .zip, no .part). Cross-process exclusion is .backup-run.lease (atomic create, token-checked release, heartbeat only while progressing, stale holders stealable).

- _files:_ `Backend/src/services/BackupStoreService.ts`, `Backend/src/utils/locks/FileLease.ts`

**Pool health + breaker** — `grd.pool` · PoolHealthMonitor · withConnection

Periodic health checks (30 s; 5 s while any pool fails or a /health/stream client watches; a connectivity error in withConnection nudges an immediate check); 3 consecutive failures mark a pool UNHEALTHY (critical log) and open the circuit breaker, which fails fast with 503 instead of queueing on a dead pool. A full acquire queue (NJS-076) is load-shed as 429 PoolOverloadedError.

- _files:_ `Backend/src/config/adapters/oracle.ts`, `Backend/src/middleware/errorHandling/NjsCode.ts`

**Rate limiter** — `grd.rate` · sliding window · step 12

Sliding-window counter per IP; the 429 carries RateLimitExceeded, Retry-After (the real earliest admit time) and RateLimit-* headers. Health probes are exempt. Auth routes use four route-level limiters instead of one shared bucket: failed sign-ins per IP (ceiling) and per IP+user, refreshes per session family, password changes per user. Clustered: counted on the primary so the limit is cluster-wide (falls open to per-worker if the primary is slow); successful sign-ins are refunded via rl.refund.

- _files:_ `Backend/src/middleware/security/RateLimiterMiddleware.ts`, `Backend/src/middleware/security/SlidingWindowCounter.ts`, `Backend/src/middleware/security/authRateLimiters.ts`

**Security filter** — `grd.secf` · strikes → IP block · step 2

Scanner-style requests count as strikes; enough strikes block the IP (403 ForbiddenError, even on health routes) until the block expires or an admin unblocks it. Clustered: strikes on the primary, blocks mirrored to every worker.

- _files:_ `Backend/src/middleware/security/SecurityFilterMiddleware.ts`, `Backend/src/middleware/security/SuspiciousIpTracker.ts`

**BatchGuard** — `grd.batch` · bounded concurrency · retry budget

Runs batch items with a RetryPolicy each; once the retryBudget constructor option is spent on failing items, remaining items go PENDING (BATCH_BUDGET_EXHAUSTED) instead of hammering a failing database.

- _files:_ `Backend/src/utils/concurrency.ts`, `Backend/src/utils/resilience/index.ts`, `Backend/src/utils/resilience/BatchGuard.ts`, `Backend/src/utils/resilience/RetryPolicy.ts`

**Restore verify-then-sign** — `grd.resign` · DataRestoreService._verifyThenSign

Every restored row of a table with a rowHashDomain has its ORIGINAL ROW_HASH verified over its original values before it is re-signed over the new PK / FKs. Invalid or NULL → restored with ROW_HASH NULL, TAMPER_DETECTED (table + original PK), counted in tamperedRowsRestoredUnsigned; the restore does not fail. canonicalTimestampColumns are read back as the FF6 string before signing.

- _files:_ `Backend/src/services/DataRestoreService.ts`, `Backend/src/constants/purgeTables.ts`

#### Shutdown & crash

_Graceful stop, the forced-exit failsafe and crash handling, in teardown order._

**Restart marker** — `lc.marker` · ServerRunMarker · server-run.json

Cron leader only. Boot verdict first (read the previous record: FIRST_BOOT / CLEAN / UNCLEAN / UNREADABLE / HANDOVER; a forced exit or crash is recorded STOPPED with exit code 1, so it is not UNCLEAN), then start(): RUNNING + 30 s heartbeat (unref'd). gracefulShutdown writes STOPPING after armFailsafe; the failsafe records FORCED_EXIT first; a synchronous process.on('exit') hook writes STOPPED + exit code + reason on every process.exit (no logger calls inside it; registered only in start()). Writes are atomic, followed by a best-effort fsync, and never throw. noteStopUnreported() records a crash / forced-exit email that was not sent (the next started notice says so and is not throttled); a cron-leader loss whose email failed is kept as pendingLeaderLost and re-sent by a later boot.

- _files:_ `Backend/src/utils/lifecycle/ServerRunMarker.ts`, `Backend/src/constants/serverRunMarker.ts`, `Backend/server.ts`

**gracefulShutdown** — `lc.shutdown` · isShuttingDown · single entry

The one stop path for signals, IPC SHUTDOWN and crashes. Sets isShuttingDown, arms the failsafe FIRST (crash: min(FORCED_EXIT_MS, 44 s)), fires an early detached audit flush, stops the alert poller and its retention sweep (the critical tap stays live) and the log retention sweep, sends the 'shutdown started' email (requested stops only; a crash already sent EMERGENCY), then hands over to the teardown sequence — which drains live SSE streams and waits for in-flight requests. Buffered criticals: phase 1 (flushForShutdown, before the drain) only SAVES their SERVER_ALERT_LOG rows (EMAIL_STATUS SKIPPED + note, save-first); they are emailed in phase 2 (drainAndStop, email only) after the pools close and before the transporter closes.

- _files:_ `Backend/server.ts`, `Backend/src/utils/shutdown/TeardownSequence.ts`

**Forced-exit failsafe** — `lc.failsafe` · FORCED_EXIT_MS ≤ 1 834 000

30 min wait + 15 s drain + 13 s reserve + 6 s margin. SHUTDOWN_FORCED_EXIT_MS may only lower it (min 35 s). Crash schedule 10+15+13+6 = 44 s; on fire the forced-exit email and the final critical flush run in parallel. If teardown is still running when it fires: 'Forced shutdown after timeout', forced-exit email, exit 1.

- _files:_ `Backend/server.ts`

**In-flight wait** — `lc.inflight` · HttpInFlightTracker

New connections refused at once; a request that still reaches the app gets 503 ServerShuttingDown + Retry-After 5 (ShutdownGateMiddleware) and /health/ready answers 503 draining; open responses marked Connection: close; requests that keep making progress may finish (cap 30 min); idle ones are cut by the watchdog. Periodic SHUTDOWN_WAITING notices name the count and oldest request. Nothing in flight → exits in about a second.

- _files:_ `Backend/src/utils/shutdown/HttpInFlightTracker.ts`, `Backend/src/utils/shutdown/TeardownSequence.ts`, `Backend/src/middleware/security/ShutdownGateMiddleware.ts`, `Backend/src/constants/shutdownGate.ts`

**SSE drain** — `lc.sse` · SseConnectionRegistry

Before server.close(), every live stream on every SSE surface gets a terminal `event: shutdown` frame and is ended, so connected dashboards never hold the process open.

- _files:_ `Backend/src/utils/sse/SseConnectionRegistry.ts`

**Notify drain** — `lc.drain` · InFlightTaskRegistry

Waits (NOTIFY_DRAIN_MS, only when something is pending) for tracked background tasks — alert-log writes / in-flight alert digests and any project-registered task — before the pools close.

- _files:_ `Backend/src/utils/InFlightTaskRegistry.ts`

**Audit flush** — `lc.audit` · AuditLogService.flushPending

Single-flight batch writer. Early non-final detached flush at stop; final flush waits ≤ 2 s for a running one, then one 2 s attempt. Failed batches are requeued at the front (cap 1000).

- _files:_ `Backend/src/services/AuditLogService.ts`

**Close & exit** — `lc.close` · pools · transporter · exit code

Closes the Oracle pools, marks the restart marker STOPPED (before any further wait), then waits for the shutdown emails and the final critical-digest flush (phase 2), which run concurrently, closes the mail transporter, logs 'All resources cleaned up.', and exits: 0 for a clean stop, 1 for a crash, a forced exit or a cluster failure — which is what makes WinSW restart.

- _files:_ `Backend/server.ts`, `Backend/src/config/database.ts`

**Crash handler** — `lc.crash` · [FATAL] · grace 10 s · exit 1

uncaughtException / unhandledRejection: [FATAL] on stderr, an EMERGENCY email that bypasses the hourly ceiling, then gracefulShutdown(sig, 1) with in-flight requests given at most CRASH_REQUEST_GRACE_MS (10 s). A fresh crash arms the failsafe at the crash schedule (10 s grace + 15 s drain + 13 s reserve + 6 s margin = 44 s, or FORCED_EXIT_MS if lower); a crash during a stop pulls it in to 44 s from the moment the crash reaches gracefulShutdown (after the EMERGENCY email, ≤ 5 s).

- _files:_ `Backend/server.ts`

#### Observability

_Logs, metrics, health probes and the alert emails they drive._

**Logger** — `obs.logger` · RFC 5424 · redaction · queue cap

Daily-rotated files with millisecond timestamps. User identifiers and emails are redacted before writing. The write queue is capped (LOG_MAX_QUEUE_LENGTH 10 000): on overflow the OLDEST entries drop and the loss is reported, never silent. Critical levels feed the alert tap.

- _files:_ `Backend/src/constants/messages/`, `Backend/src/utils/logger.ts`, `Backend/src/utils/logRedaction.ts`

**Metrics** — `obs.metrics` · MetricsStore · MetricsService

RED metrics per route, pool saturation, watchdog cuts. Alert rules: HIGH_ERROR_RATE (5-min window, 50-sample floor), HIGH_LATENCY (5-min window), ORACLE_POOL_DEGRADED / DOWN. Clustered: merged across workers through the primary.

- _files:_ `Backend/src/middleware/metrics/MetricsStore.ts`, `Backend/src/middleware/metrics/metricsMerge.ts`, `Backend/src/services/MetricsService.ts`

**Alert notifier** — `obs.notifier` · AlertNotifierService

Owns all email dedup and throttling. Critical-log tap: events buffered for CRITICAL_DIGEST_WINDOW_MS (30 s) into one digest, CRITICAL_MAX_EMAILS_PER_HOUR (10) ceiling; EMERGENCY bypasses it. Acks silence re-notify for 24 h, cleared on escalation or recovery. Recipients by database state, never both (2.1.16): DB up = Access Control opt-ins only (SERVER_NOTIFY_TO if nobody opted in); DB down (pool unhealthy, lookup failed or over 2 s) = SERVER_NOTIFY_TO only. Failed SERVER_ALERT_LOG writes queue (cap 500, oldest dropped with a _noNotify warning) and flush once, in order, on recovery. 2.1.16: ORACLE_POOL_DOWN and its RESOLVED render the rule + pool row on the critical channel (row-shape dispatch) with eventCount / windowLabel / firstEventAt filled.

- _files:_ `Backend/src/services/AlertNotifierService.ts`, `Backend/src/services/email/ServerNotificationService.ts`

**Critical relay** — `obs.relay` · critRelay

Clustered: a critical log on a non-leader worker is relayed to the leader's notifier, so one process owns digests and caps.

- _files:_ `Backend/src/utils/cluster/critRelay.ts`

**Scheduler state** — `obs.sched` · SchedulerStateService

Records every scheduled job run (see schedulerJobs.ts) for the scheduler activity view; mirrored to every worker through the primary.

- _files:_ `Backend/src/services/SchedulerStateService.ts`, `Backend/src/constants/schedulerJobs.ts`

**Health probes** — `obs.health` · /health/live · /ready · /

/live is always 200 with the pid. /ready is 503 until every pool (appDb, appDbBulk; a saturated appDbBulk still counts as up) answers AND every circuit breaker is closed (a successful probe closes the breaker), and never leaks ORA-/NJS- text. While the server drains /ready answers 503 ServerShuttingDown with data {ready:false, draining:true} at once, without probing the pools; the shutdown gate lets /health* through. /ready carries Retry-After (shared constant with the gate), and the legacy GET / answers 200 with database 'draining' and no pool call. The UI's reachability probe reads only /ready: 200 = healthy, 503 ServerShuttingDown = restarting, 503 ServiceUnavailableError / data.ready false = the database is down, no API envelope or a network error = the server is down. Every response carries X-Request-Id (23 chars) and X-Response-Time.

- _files:_ `Backend/src/routes/health.route.ts`, `Backend/src/services/ReadinessService.ts`, `Backend/src/services/HealthStreamHub.ts`

**Startup notifier** — `obs.startmail` · StartupNotifier

After db.initializePools() settles (success or failure, so DB opt-in recipients resolve; tracked in InFlightTaskRegistry) the leader sends ONE boot email through notifyLifecycleNow: UNCLEAN = CRITICAL 'Server restarted without a clean shutdown' (last-alive time, downtime, never throttled; logged at error, not critical, so the tap does not double it); otherwise 'Server started' (NOTICE, WARNING after a non-zero exit or unreadable marker), skipped inside 15 min of the last one. HANDOVER sends nothing unless the previous leader was still RUNNING (a lost cron leader: one WARNING, re-sent by a later boot if that send failed). The boot email waits for the pools at most 10 s (then recipients fall back to SERVER_NOTIFY_TO), and a started notice after a crash or forced exit whose email was never sent says so instead of 'reported when it happened' and is not throttled. Sent with persist, so a WARNING/CRITICAL boot email also writes SERVER_ALERT_LOG FIRED rows (Alert History) once the send settles; NOTICE and the shutdown emails stay email-only and their footer names the server logs only. The 15-minute skip never applies once a shutdown, crash or forced-exit email has gone out since the last started notice (announcedStopSince), so every announced stop is followed by a started email.

- _files:_ `Backend/src/utils/lifecycle/StartupNotifier.ts`, `Backend/src/constants/serverRunMarker.ts`

**Shutdown notifier** — `obs.shutdownmail` · ShutdownNotifier

Three lifecycle emails, each bounded at 5 s: shutdown started (WARNING, states the wait rule), requests cut (CRITICAL, route templates only), forced exit (CRITICAL).

- _files:_ `Backend/src/utils/shutdown/ShutdownNotifier.ts`

#### Resources

_What the runtime holds and touches: Oracle pools, tables, the backup directory, log files, SMTP._

**Oracle pools** — `res.pools` · appDb · appDbBulk

appDb (interactive), appDbBulk (exports, purge, restore, backup — same credentials, small on purpose). Pools are per worker.

- _files:_ `Backend/src/config/database.ts`

**App tables** — `res.db` · audit · alerts

T_AUDIT_LOGS_DEV (audit flush) and T_SERVER_ALERT_LOG_DEV / T_SERVER_ALERT_ACK_DEV (alert history). Projects add their own job tables here.


**Backup directory** — `res.backupdir` · .zip · .part · .backup-run.lease

DB_BACKUP_DIR: signed backup archives, in-progress .part files (swept by the next lease holder) and the cross-process lease file.


**Run marker file** — `res.marker` · data/server-run.json

Beside the compiled exe (dist\data\), gitignored. Runtime state: never stage it from the build machine, never delete it on the server (that skips one unclean-restart check). SERVER_RUN_MARKER_PATH (absolute, tests/sim only) redirects it.


**Log files** — `res.logs` · logs/YYYY/MM/DD/

RFC 5424 level files per day.


**SMTP relay** — `res.smtp` · SharedTransporter

Every alert, lifecycle and backup email.

- _files:_ `Backend/src/services/email/SharedTransporter.ts`, `Backend/src/services/email/EmailProtectionService.ts`

### 3.4 Interface catalogue

**Signal / exit code** (`signal`)

| From | To | Purpose |
| --- | --- | --- |
| WinSW service | Boot sequence | start / restart |
| WinSW service | OS signals | service stop |
| OS signals | gracefulShutdown | single process |
| OS signals | Cluster primary | clustered |
| Faults | Crash handler | uncaught / unhandled |
| Boot sequence | WinSW service | guard refuses → exit 1 |
| Cluster primary | WinSW service | exit code |
| Close & exit | WinSW service | exit 0 / 1 |
| Forced-exit failsafe | WinSW service | exit 1 |

**Scheduled trigger** (`schedule`)

| From | To | Purpose |
| --- | --- | --- |
| Clock | DB-backup scheduler | timers +15 min · sweep |
| Clock | Log retention | 15-min check |
| Clock | Alert poll | 60 s poll |

**In-process call** (`call`)

| From | To | Purpose |
| --- | --- | --- |
| Boot sequence | HTTP worker | single-process |
| Boot sequence | Cluster primary | ENABLE_CLUSTERING |
| Cluster primary | Shared state (RPC) | hosts |
| HTTP worker | Health probes | serves |
| HTTP worker | Cron leader | is leader? |
| HTTP worker | Security filter | step 2 |
| HTTP worker | Rate limiter | step 12 |
| HTTP worker | Request watchdog | scope per request |
| HTTP worker | Pool health + breaker | withConnection |
| HTTP worker | Restore verify-then-sign | data restore |
| Cron leader | Alert poll | start (before pools) |
| Cron leader | Log retention | start |
| Cron leader | DB-backup scheduler | schedule |
| Cron leader | Restart marker | read previous record, then start |
| DB-backup scheduler | Backup watchdog + lease | runBackup |
| DB-backup scheduler | Scheduler state | record dbBackup |
| Alert poll | Metrics | evaluateAlerts |
| Alert poll | Alert notifier | transitions |
| Request watchdog | Stall-burst detector | each cut |
| Pool health + breaker | Metrics | pool status |
| Crash handler | Alert notifier | EMERGENCY |
| Crash handler | gracefulShutdown | exit code 1 · grace 10 s |
| gracefulShutdown | Forced-exit failsafe | armed first |
| gracefulShutdown | Restart marker | STOPPING (after the failsafe is armed) |
| gracefulShutdown | Alert poll | stop poll (tap stays) |
| gracefulShutdown | Log retention | stop |
| gracefulShutdown | Audit flush | early flush |
| gracefulShutdown | Shutdown notifier | started |
| gracefulShutdown | In-flight wait | teardown |
| In-flight wait | SSE drain | end streams |
| In-flight wait | Request watchdog | idle limit decides |
| In-flight wait | Shutdown notifier | requests cut |
| In-flight wait | Notify drain | then drain |
| Notify drain | Audit flush | final flush |
| Notify drain | Close & exit | close |
| Close & exit | Alert notifier | criticals: save rows before drain · email after pool close, concurrent with the lifecycle emails |
| Forced-exit failsafe | Alert notifier | final critical flush |
| Forced-exit failsafe | Shutdown notifier | forced exit |
| Forced-exit failsafe | Restart marker | FORCED_EXIT (first statement) |
| Close & exit | Restart marker | STOPPED once records are saved and pools closed |
| Crash handler | Restart marker | noteExitCodeRaised(1) before the EMERGENCY email |
| Restart marker | Startup notifier | boot verdict |
| Startup notifier | Alert notifier | notifyLifecycleNow (after pool init) |
| Shutdown notifier | Alert notifier | notifyLifecycleNow |

**Cluster IPC** (`ipc`)

| From | To | Purpose |
| --- | --- | --- |
| Cluster primary | HTTP worker | fork / respawn |
| Cluster primary | Cron leader | elect leader |
| Cluster primary | gracefulShutdown | SHUTDOWN to workers |
| HTTP worker | Shared state (RPC) | RPC client |
| Rate limiter | Shared state (RPC) | rl.hit · rl.refund |
| Security filter | Shared state (RPC) | sf.strike / sf.block |
| Critical relay | Alert notifier | to leader |
| Metrics | Shared state (RPC) | cluster merge |
| Scheduler state | Shared state (RPC) | mirror |

**HTTP** (`http`)

| From | To | Purpose |
| --- | --- | --- |
| HTTP clients | HTTP worker | requests |
| Request watchdog | HTTP clients | 504 RequestStalled |
| Pool health + breaker | HTTP clients | 503 breaker · 429 shed |
| Rate limiter | HTTP clients | 429 + Retry-After |
| Security filter | HTTP clients | 403 blocked |

**Server-Sent Events** (`sse`)

| From | To | Purpose |
| --- | --- | --- |
| SSE drain | HTTP clients | event: shutdown |

**Log event** (`log`)

| From | To | Purpose |
| --- | --- | --- |
| HTTP worker | Logger | app logs |
| Stall-burst detector | Logger | WATCHDOG_BURST_ALERT |
| Backup watchdog + lease | Logger | BACKUP_WATCHDOG_CANCELLED |
| Pool health + breaker | Logger | UNHEALTHY |
| Security filter | Logger | IP blocked until |
| Restore verify-then-sign | Logger | TAMPER_DETECTED |
| Logger | Alert notifier | critical tap |
| Logger | Critical relay | non-leader critical |

**Oracle** (`sql`)

| From | To | Purpose |
| --- | --- | --- |
| HTTP worker | Oracle pools | init 3 pools |
| Request watchdog | Oracle pools | DB call = progress |
| Backup watchdog + lease | Oracle pools | stream (appDbBulk) |
| Pool health + breaker | Oracle pools | health check |
| BatchGuard | Oracle pools | retry per item |
| Restore verify-then-sign | App tables | verify original ROW_HASH · re-sign or NULL |
| Audit flush | App tables | T_AUDIT_LOGS |
| Close & exit | Oracle pools | pool.close() |
| Alert notifier | App tables | SERVER_ALERT_LOG rows (Alert History) |
| Health probes | Oracle pools | ready probe |

**Filesystem** (`fs`)

| From | To | Purpose |
| --- | --- | --- |
| Log retention | Log files | delete > 90 days |
| Backup watchdog + lease | Backup directory | lease · .part · .zip |
| Restart marker | Run marker file | RUNNING · 30 s heartbeat · STOPPING · STOPPED (data teardown, then exit hook) |
| Logger | Log files | write queue |

**SMTP** (`smtp`)

| From | To | Purpose |
| --- | --- | --- |
| DB-backup scheduler | SMTP relay | backup email |
| Alert notifier | SMTP relay | digest / alerts |

### 3.5 Key flows

- **Boot:** [Boot and readiness](#boot-and-readiness)
- **Scheduling:** [Leader arms the schedulers](#leader-arms-the-schedulers)
- **Backup:** [Scheduled backup with watchdog](#scheduled-backup-with-watchdog), [Restore verifies before it re-signs](#restore-verifies-before-it-re-signs)
- **Resilience:** [Database outage](#database-outage), [Request watchdog](#request-watchdog), [Rate limit and security filter](#rate-limit-and-security-filter), [Compressed request bodies](#compressed-request-bodies), [Multipart field-name index](#multipart-field-name-index), [Readiness: server vs database](#readiness-server-vs-database), [Readiness push stream](#readiness-push-stream), [Sign-in lockout](#sign-in-lockout)
- **Alerting:** [Critical alert storm](#critical-alert-storm), [Logging under pressure](#logging-under-pressure)
- **Shutdown & crash:** [Crash and restart](#crash-and-restart), [Graceful stop](#graceful-stop), [Shutdown failsafe](#shutdown-failsafe), [Restart detection and boot emails](#restart-detection-and-boot-emails)
- **Cluster:** [Cluster lifecycle](#cluster-lifecycle), [Cluster shared state](#cluster-shared-state), [Ended session across the cluster](#ended-session-across-the-cluster)

#### Boot and readiness

_Category: Boot · ref: `server.ts`_

From service start to a serving process — and the four ways boot refuses to start.

```mermaid
sequenceDiagram
    autonumber
    participant trg_winsw as WinSW service
    participant proc_boot as Boot sequence
    participant proc_worker as HTTP worker
    participant obs_health as Health probes
    participant proc_leader as Cron leader
    participant sch_alertpoll as Alert poll
    participant res_pools as Oracle pools
    trg_winsw->>proc_boot: Service starts backend.exe
    proc_boot->>trg_winsw: Boot guard refuses
    proc_boot->>proc_worker: Start the HTTP worker
    proc_worker->>obs_health: Listening
    proc_worker->>proc_leader: Am I the cron leader?
    proc_leader->>sch_alertpoll: Notifier starts before pools
    proc_worker->>res_pools: Initialise the pools
    obs_health->>res_pools: Readiness
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | WinSW service → Boot sequence | Service starts backend.exe | .env is resolved beside the exe (runtimePaths), wherever the service started it. |
| 2 | Boot sequence → WinSW service | Boot guard refuses | Boot guard (secrets/DEMO_MODE/CORS_ORIGINS/MONEY_*) → BOOT GUARD banner names the variable, exit 1; missing PFX → [FATAL] + exit 1. Port in use is NOT this path — it is the crash handler (see flow Crash and restart). |
| 3 | Boot sequence → HTTP worker | Start the HTTP worker | Single-process mode; with ENABLE_CLUSTERING the primary forks workers instead. |
| 4 | HTTP worker → Health probes | Listening | 'Server listening on …' notice; /health/live 200 with the pid. |
| 5 | HTTP worker → Cron leader | Am I the cron leader? | Always yes in single-process mode. |
| 6 | Cron leader → Alert poll | Notifier starts before pools | So a pool-init failure's critical log is already caught. |
| 7 | HTTP worker → Oracle pools | Initialise the pools | appDb, appDbBulk. A failure is a critical log + alert, not a crash. |
| 8 | Health probes → Oracle pools | Readiness | /health/ready 503 until every pool answers and every breaker is closed; /health/stream pushes {ready, cause}; no ORA-/NJS- text in the body. |

#### Leader arms the schedulers

_Category: Scheduling · ref: `server.ts`_

Exactly one process owns scheduled work. What it starts, and why each runs on its own timer.

```mermaid
sequenceDiagram
    autonumber
    participant proc_primary as Cluster primary
    participant proc_leader as Cron leader
    participant sch_alertpoll as Alert poll
    participant sch_logret as Log retention
    participant sch_backup as DB-backup scheduler
    proc_primary->>proc_leader: Elect the cron leader
    proc_leader->>sch_alertpoll: Alert notifier
    proc_leader->>sch_logret: Log retention
    proc_leader->>sch_backup: DB-backup scheduler
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Cluster primary → Cron leader | Elect the cron leader | Clustered: CRON_LEADER=true on one worker ('Cron leader elected …'). Single-process: the only process. |
| 2 | Cron leader → Alert poll | Alert notifier | 'AlertNotifierService started — polling metrics every …'. |
| 3 | Cron leader → Log retention | Log retention | Outside the pool chain — a DB outage must not stop it. |
| 4 | Cron leader → DB-backup scheduler | DB-backup scheduler | Skipped entirely when DB_BACKUP_ENABLED=false. |

#### Scheduled backup with watchdog

_Category: Backup · ref: `server.ts`_

A backup that hangs is cancelled and publishes nothing; a healthy one writes exactly one archive.

```mermaid
sequenceDiagram
    autonumber
    participant trg_clock as Clock
    participant sch_backup as DB-backup scheduler
    participant grd_backupwd as Backup watchdog + lease
    participant res_backupdir as Backup directory
    participant res_pools as Oracle pools
    participant obs_logger as Logger
    participant res_smtp as SMTP relay
    participant obs_sched as Scheduler state
    trg_clock->>sch_backup: Backup due
    sch_backup->>grd_backupwd: runBackup under the watchdog
    grd_backupwd->>res_backupdir: Take the lease
    grd_backupwd->>res_pools: Stream every table
    grd_backupwd->>obs_logger: Hung → cancelled
    grd_backupwd->>res_backupdir: Healthy → publish
    sch_backup->>res_smtp: Backup email
    sch_backup->>obs_sched: Record dbBackup
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Clock → DB-backup scheduler | Backup due | Exact timer (backup event + 15 min), 15-min sweep, or boot catch-up. Idempotent when nothing is due. |
| 2 | DB-backup scheduler → Backup watchdog + lease | runBackup under the watchdog | runGuarded with DB_BACKUP_IDLE_TIMEOUT_MS (10 min, floor 65 s). |
| 3 | Backup watchdog + lease → Backup directory | Take the lease | .backup-run.lease, atomic create; stale .part files from a dead holder are swept. |
| 4 | Backup watchdog + lease → Oracle pools | Stream every table | appDbBulk, READ ONLY. Each batch is progress and keeps the lease heartbeat fresh. |
| 5 | Backup watchdog + lease → Logger | Hung → cancelled | No progress for the idle limit: BACKUP_WATCHDOG_CANCELLED (critical for a scheduled run); no .zip, no .part, lease released. |
| 6 | Backup watchdog + lease → Backup directory | Healthy → publish | Rename .part to .zip — exactly one archive. |
| 7 | DB-backup scheduler → SMTP relay | Backup email | To CAN_RECEIVE_DB_BACKUP admins. |
| 8 | DB-backup scheduler → Scheduler state | Record dbBackup |  |

#### Database outage

_Category: Resilience · ref: `server.ts`_

Pool-init failure, health checks, the circuit breaker and load-shedding, and the alerts they raise.

```mermaid
sequenceDiagram
    autonumber
    participant proc_worker as HTTP worker
    participant res_pools as Oracle pools
    participant obs_logger as Logger
    participant obs_notifier as Alert notifier
    participant grd_pool as Pool health + breaker
    participant sch_alertpoll as Alert poll
    participant obs_metrics as Metrics
    participant res_smtp as SMTP relay
    participant trg_http as HTTP clients
    proc_worker->>res_pools: Pool init fails
    obs_logger->>obs_notifier: Critical tap
    grd_pool->>res_pools: Health checks fail
    grd_pool->>obs_logger: Pool marked UNHEALTHY
    sch_alertpoll->>obs_metrics: Poll sees pool state
    obs_notifier->>res_smtp: Alert emails
    proc_worker->>grd_pool: Request needs a connection
    grd_pool->>trg_http: Fail fast
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP worker → Oracle pools | Pool init fails | 'Failed to initialize pool …' (critical) per pool; '3/3 pool(s) failed' warning. The server keeps running. |
| 2 | Logger → Alert notifier | Critical tap | The pool-init critical lines become one alert email. |
| 3 | Pool health + breaker → Oracle pools | Health checks fail | Every 30 s, every 5 s while failing; consecutive failures 1, 2, 3 logged as warnings. |
| 4 | Pool health + breaker → Logger | Pool marked UNHEALTHY | Critical log after 3 failures; breaker opens. |
| 5 | Alert poll → Metrics | Poll sees pool state | Every ALERT_POLL_INTERVAL_MS (60 s): ORACLE_POOL_DEGRADED (warning, 1-2 failures, server-dependencies-notification) / ORACLE_POOL_DOWN (critical, 3 failures, server-critical-notification). |
| 6 | Alert notifier → SMTP relay | Alert emails | On the transition, then every ALERT_EMAIL_COOLDOWN_MIN (30 min) unless acknowledged; RESOLVED (rule + pool, no raw placeholders, 2.1.16) after 3 clear polls. To opt-ins while the DB is up, SERVER_NOTIFY_TO while it is down (never both). During graceful shutdown beginShutdown stops the poll first, so draining pools page nothing. |
| 7 | HTTP worker → Pool health + breaker | Request needs a connection |  |
| 8 | Pool health + breaker → HTTP clients | Fail fast | Breaker open → 503 in milliseconds instead of queueing; full acquire queue → 429 PoolOverloadedError (GETs retried by the frontend). |

#### Critical alert storm

_Category: Alerting · ref: `server.ts`_

A burst of critical events becomes one email; an hourly ceiling caps the rest; emergencies always get through.

```mermaid
sequenceDiagram
    autonumber
    participant obs_logger as Logger
    participant obs_notifier as Alert notifier
    participant res_smtp as SMTP relay
    participant obs_relay as Critical relay
    participant lc_crash as Crash handler
    obs_logger->>obs_notifier: Critical events arrive
    obs_notifier->>res_smtp: One digest
    obs_notifier->>res_smtp: Hourly ceiling
    obs_logger->>obs_relay: Clustered: other workers
    obs_relay->>obs_notifier: …to the leader
    lc_crash->>obs_notifier: EMERGENCY bypasses the cap
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Logger → Alert notifier | Critical events arrive | Buffered for CRITICAL_DIGEST_WINDOW_MS (30 s). |
| 2 | Alert notifier → SMTP relay | One digest | 'N critical events in …' — the body names up to 200 events (CRITICAL_BUFFER_MAX); any beyond are counted ('not itemised'). |
| 3 | Alert notifier → SMTP relay | Hourly ceiling | Past CRITICAL_MAX_EMAILS_PER_HOUR (10) windows are counted, not sent; the next digest reports how many were suppressed. |
| 4 | Logger → Critical relay | Clustered: other workers | A non-leader's critical log is relayed… |
| 5 | Critical relay → Alert notifier | …to the leader | One process owns the digest and the ceiling. |
| 6 | Crash handler → Alert notifier | EMERGENCY bypasses the cap | A crash is always mailed. |

#### Crash and restart

_Category: Shutdown & crash · ref: `server.ts`_

An uncaught exception or unhandled rejection: EMERGENCY email (≤ 5 s), in-progress requests get at most 10 s, then drain/flush/close and exit 1, so the service manager restarts it.

```mermaid
sequenceDiagram
    autonumber
    participant trg_fault as Faults
    participant lc_crash as Crash handler
    participant obs_notifier as Alert notifier
    participant res_smtp as SMTP relay
    participant lc_shutdown as gracefulShutdown
    participant lc_failsafe as Forced-exit failsafe
    participant lc_inflight as In-flight wait
    participant lc_drain as Notify drain
    participant lc_close as Close & exit
    participant trg_winsw as WinSW service
    participant proc_boot as Boot sequence
    trg_fault->>lc_crash: Uncaught exception / unhandled rejection
    lc_crash->>obs_notifier: EMERGENCY email
    obs_notifier->>res_smtp: Send
    lc_crash->>lc_shutdown: gracefulShutdown(sig, 1)
    lc_shutdown->>lc_failsafe: Failsafe armed
    lc_shutdown->>lc_inflight: Crash grace
    lc_drain->>lc_close: Close
    lc_close->>trg_winsw: Exit 1
    trg_winsw->>proc_boot: Restart
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Faults → Crash handler | Uncaught exception / unhandled rejection | '[FATAL] …' on stderr. |
| 2 | Crash handler → Alert notifier | EMERGENCY email | Bypasses the hourly ceiling. |
| 3 | Alert notifier → SMTP relay | Send |  |
| 4 | Crash handler → gracefulShutdown | gracefulShutdown(sig, 1) | A crash during a stop only shortens the wait — never extends it. |
| 5 | gracefulShutdown → Forced-exit failsafe | Failsafe armed | Fresh crash: min(FORCED_EXIT_MS, 44 s). A crash during a running stop is pulled in to the same by shortenForCrash. |
| 6 | gracefulShutdown → In-flight wait | Crash grace | In-progress requests get at most CRASH_REQUEST_GRACE_MS (10 s). |
| 7 | Notify drain → Close & exit | Close |  |
| 8 | Close & exit → WinSW service | Exit 1 | It used to exit 0, so WinSW never restarted a crashed service. |
| 9 | WinSW service → Boot sequence | Restart | A recurring boot fault means a restart loop with one EMERGENCY email per restart — an accepted trade-off. |

#### Graceful stop

_Category: Shutdown & crash · ref: `server.ts`_

New requests refused at once; requests that keep making progress may finish (up to 30 min); idle ones are cut; exit 0.

```mermaid
sequenceDiagram
    autonumber
    participant trg_winsw as WinSW service
    participant trg_signal as OS signals
    participant lc_shutdown as gracefulShutdown
    participant lc_failsafe as Forced-exit failsafe
    participant lc_audit as Audit flush
    participant obs_shutdownmail as Shutdown notifier
    participant obs_notifier as Alert notifier
    participant lc_inflight as In-flight wait
    participant lc_sse as SSE drain
    participant trg_http as HTTP clients
    participant grd_reqwd as Request watchdog
    participant lc_drain as Notify drain
    participant lc_close as Close & exit
    participant res_pools as Oracle pools
    trg_winsw->>trg_signal: Service stop
    trg_signal->>lc_shutdown: 'SIGINT / SIGBREAK received — shutting down gracefully…' (SIGTERM off Windows)
    lc_shutdown->>lc_failsafe: Arm the failsafe first
    lc_shutdown->>lc_audit: Early audit flush
    lc_shutdown->>obs_shutdownmail: 'Shutdown started' email
    obs_shutdownmail->>obs_notifier: Deliver (≤ 5 s)
    lc_shutdown->>lc_inflight: Refuse new connections
    lc_inflight->>lc_sse: End SSE streams
    lc_sse->>trg_http: event: shutdown
    lc_inflight->>grd_reqwd: Wait while requests progress
    lc_inflight->>obs_shutdownmail: Idle request cut
    lc_inflight->>lc_drain: Drain background tasks
    lc_drain->>lc_audit: Final audit flush
    lc_drain->>lc_close: Close pools + transporter
    lc_close->>res_pools: pool.close()
    lc_close->>trg_winsw: Exit 0
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | WinSW service → OS signals | Service stop | Or Ctrl+C / SIGTERM; a second signal is ignored (one banner). |
| 2 | OS signals → gracefulShutdown | 'SIGINT / SIGBREAK received — shutting down gracefully…' (SIGTERM off Windows) |  |
| 3 | gracefulShutdown → Forced-exit failsafe | Arm the failsafe first | So a throw later in teardown can never leave the process without one. |
| 4 | gracefulShutdown → Audit flush | Early audit flush | Detached, non-final — buffered rows persist before the long wait. |
| 5 | gracefulShutdown → Shutdown notifier | 'Shutdown started' email | States the wait rule. |
| 6 | Shutdown notifier → Alert notifier | Deliver (≤ 5 s) |  |
| 7 | gracefulShutdown → In-flight wait | Refuse new connections | Open responses marked Connection: close. |
| 8 | In-flight wait → SSE drain | End SSE streams | Before server.close(). |
| 9 | SSE drain → HTTP clients | event: shutdown | data: {"reason":"server_shutdown"}, then the stream ends. |
| 10 | In-flight wait → Request watchdog | Wait while requests progress | Up to 30 min; SHUTDOWN_WAITING notices name the count and the oldest request. |
| 11 | In-flight wait → Shutdown notifier | Idle request cut | Watchdog limit passed during the stop → 'stopped making progress' email with the route template. |
| 12 | In-flight wait → Notify drain | Drain background tasks | Tracked tasks, pending emails. Just before, phase 1 only SAVES buffered critical alerts' rows (EMAIL_STATUS SKIPPED); they are emailed in phase 2, after the pools close. |
| 13 | Notify drain → Audit flush | Final audit flush | ≤ 2 s. |
| 14 | Notify drain → Close & exit | Close pools + transporter | 'HTTP server closed.' Final critical flush (email only) between pool close and transporter close, then 'All resources cleaned up.' |
| 15 | Close & exit → Oracle pools | pool.close() | Dead databases still exit within seconds. |
| 16 | Close & exit → WinSW service | Exit 0 | Nothing in flight → about a second end to end. |

#### Shutdown failsafe

_Category: Shutdown & crash · ref: `server.ts`_

When teardown itself hangs, the failsafe ends the process, mails it, and exits 1.

```mermaid
sequenceDiagram
    autonumber
    participant trg_signal as OS signals
    participant lc_shutdown as gracefulShutdown
    participant lc_failsafe as Forced-exit failsafe
    participant lc_drain as Notify drain
    participant lc_close as Close & exit
    participant obs_shutdownmail as Shutdown notifier
    participant obs_notifier as Alert notifier
    participant trg_winsw as WinSW service
    trg_signal->>lc_shutdown: Stop requested
    lc_shutdown->>lc_failsafe: Failsafe armed
    lc_drain->>lc_close: Teardown hangs
    lc_failsafe->>obs_shutdownmail: 'Shutdown hung — forced exit' email
    lc_failsafe->>obs_notifier: Final critical flush
    lc_failsafe->>trg_winsw: Exit 1
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | OS signals → gracefulShutdown | Stop requested |  |
| 2 | gracefulShutdown → Forced-exit failsafe | Failsafe armed | FORCED_EXIT_MS (default and maximum 1 834 s). |
| 3 | Notify drain → Close & exit | Teardown hangs | e.g. a tracked task that never settles, or a pool close that never resolves. |
| 4 | Forced-exit failsafe → Shutdown notifier | 'Shutdown hung — forced exit' email | 'Forced shutdown after timeout' logged at error. |
| 5 | Forced-exit failsafe → Alert notifier | Final critical flush | In parallel with the forced-exit email, email only, ≤ 5 s. |
| 6 | Forced-exit failsafe → WinSW service | Exit 1 | WinSW <stoptimeout> 1860 s sits above the failsafe so the email always goes first. |

#### Request watchdog

_Category: Resilience · ref: `server.ts`_

A request is cut only when it stops making progress — slow-but-busy work (a 20-min bulk import) is never timed out.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    participant grd_reqwd as Request watchdog
    participant res_pools as Oracle pools
    participant grd_burst as Stall-burst detector
    participant obs_logger as Logger
    participant obs_notifier as Alert notifier
    participant res_smtp as SMTP relay
    trg_http->>proc_worker: Request arrives
    proc_worker->>grd_reqwd: Open a progress scope
    grd_reqwd->>res_pools: DB calls are progress
    grd_reqwd->>trg_http: Idle past the limit → 504
    grd_reqwd->>grd_burst: Count the cut
    grd_burst->>obs_logger: 3 cuts in 10 min
    obs_logger->>obs_notifier: Critical tap
    obs_notifier->>res_smtp: One email
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | Request arrives |  |
| 2 | HTTP worker → Request watchdog | Open a progress scope | Limit 120 s, or 10 min on LONG routes (exports, issuance, purge, uploads). |
| 3 | Request watchdog → Oracle pools | DB calls are progress | In-flight calls count too, up to 30 min. So do socket bytes, SMTP steps and touch(). |
| 4 | Request watchdog → HTTP clients | Idle past the limit → 504 | RequestStalledError; later DB calls refused; an explicit transaction rolls back. Logged at ERROR, not mailed. |
| 5 | Request watchdog → Stall-burst detector | Count the cut |  |
| 6 | Stall-burst detector → Logger | 3 cuts in 10 min | ONE critical WATCHDOG_BURST_ALERT with the top routes. |
| 7 | Logger → Alert notifier | Critical tap |  |
| 8 | Alert notifier → SMTP relay | One email | The process keeps serving throughout. |

#### Rate limit and security filter

_Category: Resilience · ref: `server.ts`_

Scanners get blocked, floods get 429 with Retry-After, health probes stay exempt.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    participant grd_secf as Security filter
    participant proc_rpc as Shared state (RPC)
    participant obs_logger as Logger
    participant grd_rate as Rate limiter
    trg_http->>proc_worker: Request
    proc_worker->>grd_secf: Security filter (step 2)
    grd_secf->>proc_rpc: Clustered: strike on the primary
    grd_secf->>obs_logger: 'IP … blocked until …'
    grd_secf->>trg_http: 403 ForbiddenError
    proc_worker->>grd_rate: Rate limiter (step 12)
    grd_rate->>proc_rpc: Clustered: cluster-wide count
    grd_rate->>trg_http: 429 RateLimitExceeded
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | Request |  |
| 2 | HTTP worker → Security filter | Security filter (step 2) | Scanner patterns, traversal, script injection count as strikes. |
| 3 | Security filter → Shared state (RPC) | Clustered: strike on the primary | A new block is broadcast to every worker's mirror. |
| 4 | Security filter → Logger | 'IP … blocked until …' | Warning. |
| 5 | Security filter → HTTP clients | 403 ForbiddenError | Even on health routes; still carries a 23-char X-Request-Id. |
| 6 | HTTP worker → Rate limiter | Rate limiter (step 12) | Sliding window per IP (auth routes: per IP+user / session family / user); health probes exempt. |
| 7 | Rate limiter → Shared state (RPC) | Clustered: cluster-wide count | Falls open to per-worker counting if the primary is slow. |
| 8 | Rate limiter → HTTP clients | 429 RateLimitExceeded | RateLimit-Limit / -Remaining / -Policy and Retry-After. |

#### Logging under pressure

_Category: Alerting · ref: `server.ts`_

Personal data never reaches a log file in clear text; an overflowing log queue drops the oldest entries and says so.

```mermaid
sequenceDiagram
    autonumber
    participant proc_worker as HTTP worker
    participant obs_logger as Logger
    participant res_logs as Log files
    participant trg_clock as Clock
    participant sch_logret as Log retention
    proc_worker->>obs_logger: App writes a log line
    obs_logger->>res_logs: Redact, queue, write
    obs_logger->>res_logs: Overflow is reported
    trg_clock->>sch_logret: Daily retention check
    sch_logret->>res_logs: Delete old day folders
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP worker → Logger | App writes a log line | Including request query strings. |
| 2 | Logger → Log files | Redact, queue, write | User identifiers and emails masked; queue capped at LOG_MAX_QUEUE_LENGTH. |
| 3 | Logger → Log files | Overflow is reported | 'Log write queue overflowed — N oldest entries DROPPED' written straight to the log file at CRIT once the disk catches up — it bypasses the onLevel tap, so no email; the server keeps answering. |
| 4 | Clock → Log retention | Daily retention check | Every 15 min: has today been swept? |
| 5 | Log retention → Log files | Delete old day folders | Older than LOG_RETENTION_DAYS (90); today and yesterday never. |

#### Cluster lifecycle

_Category: Cluster · ref: `server.ts`_

Leader election and replacement, crash-loop and leaderless stops, and a clustered graceful stop.

```mermaid
sequenceDiagram
    autonumber
    participant proc_boot as Boot sequence
    participant proc_primary as Cluster primary
    participant proc_worker as HTTP worker
    participant proc_leader as Cron leader
    participant trg_winsw as WinSW service
    participant trg_signal as OS signals
    participant lc_shutdown as gracefulShutdown
    proc_boot->>proc_primary: ENABLE_CLUSTERING=true
    proc_primary->>proc_worker: Fork NUM_WORKERS
    proc_primary->>proc_leader: Elect exactly one leader
    proc_primary->>proc_worker: Leader dies → respawn
    proc_primary->>proc_leader: Replacement inherits leadership
    proc_primary->>trg_winsw: Crash-loop / leaderless → exit 1
    trg_signal->>proc_primary: Stop the cluster
    proc_primary->>lc_shutdown: IPC SHUTDOWN to every worker
    proc_primary->>trg_winsw: Exit with the highest worker code
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Boot sequence → Cluster primary | ENABLE_CLUSTERING=true | The primary supervises only — no pools, no HTTP. |
| 2 | Cluster primary → HTTP worker | Fork NUM_WORKERS | Both listen. |
| 3 | Cluster primary → Cron leader | Elect exactly one leader | 'Cron leader elected: worker id=1 … (initial-fork)'. |
| 4 | Cluster primary → HTTP worker | Leader dies → respawn | Backoff 1, 2, 4 … 30 s; the service keeps answering on the other worker. |
| 5 | Cluster primary → Cron leader | Replacement inherits leadership | 'Cron leader elected … (exit:N)'. |
| 6 | Cluster primary → WinSW service | Crash-loop / leaderless → exit 1 | 5 exits in 60 s stops forking; workers left but no leader → graceful stop, exit 1 (money jobs must never silently stop). |
| 7 | OS signals → Cluster primary | Stop the cluster | SIGTERM / SIGINT / SIGBREAK to the primary. |
| 8 | Cluster primary → gracefulShutdown | IPC SHUTDOWN to every worker | Each runs the normal graceful stop; in-flight requests still finish. A killed primary → workers see the IPC disconnect and stop themselves. |
| 9 | Cluster primary → WinSW service | Exit with the highest worker code | Primary failsafe = worker failsafe + margin. |

#### Cluster shared state

_Category: Cluster · ref: `server.ts`_

State that must be cluster-wide lives on the primary; workers ask over validated IPC.

```mermaid
sequenceDiagram
    autonumber
    participant proc_worker as HTTP worker
    participant proc_rpc as Shared state (RPC)
    participant grd_rate as Rate limiter
    participant grd_secf as Security filter
    participant obs_sched as Scheduler state
    participant obs_metrics as Metrics
    proc_worker->>proc_rpc: Worker asks the primary
    grd_rate->>proc_rpc: Rate-limit counters
    grd_secf->>proc_rpc: Blocks and unblocks
    obs_sched->>proc_rpc: Scheduler snapshot
    obs_metrics->>proc_rpc: Metrics merge
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP worker → Shared state (RPC) | Worker asks the primary | Every message validated by ipcSchemas; the sender is the cluster worker object, never a payload field. |
| 2 | Rate limiter → Shared state (RPC) | Rate-limit counters | Each limit (per IP, per IP + user, per session, per user) is counted once across all workers; sign-in lockout counters are shared the same way. |
| 3 | Security filter → Shared state (RPC) | Blocks and unblocks | An unblock clears every worker. |
| 4 | Scheduler state → Shared state (RPC) | Scheduler snapshot | Identical on every worker; a new worker is synced on listen. |
| 5 | Metrics → Shared state (RPC) | Metrics merge | Counts summed, percentiles from merged sketches; a missing worker never fakes a RESOLVED. |

#### Ended session across the cluster

_Category: Cluster · ref: `server.ts`_

Signing out (or a password change/reset, or Access Control revoking access) ends the access token on every worker at once, not when it expires.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    participant proc_rpc as Shared state (RPC)
    trg_http->>proc_worker: Sign-out
    proc_worker->>proc_rpc: auth.revoke
    trg_http->>proc_worker: Old token on any worker
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | Sign-out | POST /auth/logout: the session family is recorded in this worker's in-memory set BEFORE the DB write, and its live SSE streams are closed. |
| 2 | HTTP worker → Shared state (RPC) | auth.revoke | Notify to the primary; it keeps a copy and broadcasts auth.revoked to every other worker (auth.sync to a worker that starts later). A lost notify is logged at error level. |
| 3 | HTTP clients → HTTP worker | Old token on any worker | 440 SessionRevokedError from AuthMiddleware - an in-memory lookup, no DB call per request. A restart reloads recent revocations from T_AUTH_REFRESH_TOKEN_DEV. |

#### Compressed request bodies

_Category: Resilience · ref: `server.ts`_

A Brotli-compressed request body is refused with 415 before body-parser hands it to zlib (Node.ts CVE-2026-111497); gzip is still accepted.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    trg_http->>proc_worker: POST with Content-Encoding: br
    proc_worker-->>trg_http: 415 Unsupported Media Type
    trg_http->>proc_worker: POST with Content-Encoding: gzip
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | POST with Content-Encoding: br | Any spelling of the header, including the pre-auth login route. |
| 2 | HTTP worker → HTTP clients | 415 Unsupported Media Type | Refused before the body is decoded; the worker keeps serving the next request. |
| 3 | HTTP clients → HTTP worker | POST with Content-Encoding: gzip | Unaffected by the advisory: decoded and handled as usual. |

#### Multipart field-name index

_Category: Resilience · ref: `server.ts`_

An upload whose text field name carries an array index above 100 is refused with 400 at once (multer fieldArrayIndexLimit via constants/multipart.ts on every upload route).

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    trg_http->>proc_worker: Multipart POST with field a[4294967294] and a[x]
    proc_worker-->>trg_http: 400 ValidationError
    trg_http->>proc_worker: Field a[100]
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | Multipart POST with field a[4294967294] and a[x] | Signed-in upload route, valid CSRF pair. |
| 2 | HTTP worker → HTTP clients | 400 ValidationError | multer stops at the index check (LIMIT_FIELD_ARRAY_INDEX) before any huge sparse array is built; answered in milliseconds. |
| 3 | HTTP clients → HTTP worker | Field a[100] | At the limit: passes the index check and goes on to the route's own checks. |

#### Readiness: server vs database

_Category: Resilience · ref: `server.ts`_

The UI tells 'the server is down' apart from 'the database is down' from GET /health/ready alone; a down database is not a down server.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    participant obs_health as Health probes
    participant res_pools as Oracle pools
    participant trg_signal as OS signals
    participant lc_shutdown as gracefulShutdown
    participant lc_close as Close & exit
    participant trg_winsw as WinSW service
    trg_http->>proc_worker: GET /health/ready
    proc_worker->>obs_health: Readiness
    obs_health->>res_pools: Probe appDb
    proc_worker-->>trg_http: 503 ServiceUnavailableError
    trg_signal->>lc_shutdown: Server stops
    lc_close->>trg_winsw: Process exits
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | GET /health/ready | The UI's reachability probe; never retried or reported by the HttpClient. |
| 2 | HTTP worker → Health probes | Readiness |  |
| 3 | Health probes → Oracle pools | Probe appDb | It answers: 200 data.ready true, the banner clears. |
| 4 | HTTP worker → HTTP clients | 503 ServiceUnavailableError | A gating pool is down: data.ready false, no ORA-/NJS- text. /health/live stays 200. The UI names the database as the cause. |
| 5 | OS signals → gracefulShutdown | Server stops | While it drains /ready answers 503 ServerShuttingDown (restarting banner). |
| 6 | Close & exit → WinSW service | Process exits | The port refuses connections: no API envelope, so the UI names the server as the cause. |

#### Readiness push stream

_Category: Resilience · ref: `server.ts`_

Every open page keeps GET /health/stream (SSE) open, so the banner shows a server or database outage with no user action and says Back online only when every pool answers and every breaker is closed.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    participant obs_health as Health probes
    participant res_pools as Oracle pools
    participant trg_signal as OS signals
    participant lc_shutdown as gracefulShutdown
    trg_http->>proc_worker: GET /health/stream
    proc_worker->>obs_health: Readiness
    obs_health->>res_pools: Probe every gating pool
    proc_worker-->>trg_http: event: status / heartbeat
    trg_signal->>lc_shutdown: Server stops
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | GET /health/stream | Unauthenticated, no compression; retry: 3000; at most HEALTH_STREAM_MAX_PER_IP per address (429 beyond). |
| 2 | HTTP worker → Health probes | Readiness | One shared evaluation for all streams; first frame is the current verdict. |
| 3 | Health probes → Oracle pools | Probe every gating pool | Pool-health changes and breaker trips re-evaluate at once; a change is pushed as {ready, cause}, no ORA-/NJS- text. |
| 4 | HTTP worker → HTTP clients | event: status / heartbeat | Heartbeat every HEALTH_STREAM_HEARTBEAT_MS; the UI treats silence as the server being unreachable; once the banner shows, the UI locks its controls and moves the user to the 523 page at 60 s (2.1.15). |
| 5 | OS signals → gracefulShutdown | Server stops | Streams get a terminal shutdown frame (restarting banner) and end. |

#### Sign-in lockout

_Category: Resilience · ref: `server.ts`_

Wrong sign-ins lock that user out after LOGIN_MAX_ATTEMPTS (default 3) failures; other users from the same address are not affected; clustered, the counters live on the primary.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    participant proc_rpc as Shared state (RPC)
    trg_http->>proc_worker: POST /auth/login (wrong password)
    proc_worker->>proc_rpc: lockout.fail
    trg_http->>proc_worker: Next attempt
    proc_worker-->>trg_http: 429 AccountLockedError
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | POST /auth/login (wrong password) | 401 each time; the failure is recorded. |
| 2 | HTTP worker → Shared state (RPC) | lockout.fail | Clustered: counted on the primary, so failures on any worker add up. |
| 3 | HTTP clients → HTTP worker | Next attempt | Checked before any credential lookup. |
| 4 | HTTP worker → HTTP clients | 429 AccountLockedError | Until the lockout window ends. A different user id is still answered 401, not 429. |

#### Restart detection and boot emails

_Category: Shutdown & crash · ref: `serverProcess.restartMarker.reliability.test.ts · bootAlertHistoryLiveOracle.test.ts`_

How the next boot tells a clean stop from a kill or power loss, and the emails it sends (including leader-lost and late reports), and the Alert History row a WARNING or CRITICAL one leaves.

```mermaid
sequenceDiagram
    autonumber
    participant proc_leader as Cron leader
    participant lc_marker as Restart marker
    participant res_marker as Run marker file
    participant lc_shutdown as gracefulShutdown
    participant lc_failsafe as Forced-exit failsafe
    participant lc_close as Close & exit
    participant obs_startmail as Startup notifier
    participant obs_notifier as Alert notifier
    participant res_smtp as SMTP relay
    participant res_db as App tables
    proc_leader->>lc_marker: Boot verdict: read the previous record
    lc_marker->>res_marker: RUNNING + 30 s heartbeat
    lc_shutdown->>lc_marker: STOPPING
    lc_failsafe->>lc_marker: FORCED_EXIT remembered
    lc_close->>lc_marker: STOPPED once the data is safe
    lc_marker->>res_marker: STOPPED in the exit hook
    lc_marker->>obs_startmail: Verdict to the notifier
    obs_startmail->>obs_notifier: Send via notifyLifecycleNow
    obs_startmail-->>lc_marker: Clear only what was reported
    obs_notifier->>res_smtp: Deliver
    obs_notifier->>res_db: Alert History row
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | Cron leader → Restart marker | Boot verdict: read the previous record | BEFORE the first write. FIRST_BOOT (no file) / CLEAN (STOPPED) / UNCLEAN (RUNNING or STOPPING) / UNREADABLE / HANDOVER (same APP_CLUSTER_RUN_ID). A forced exit or crash is STOPPED with exit code 1, so it is not UNCLEAN. |
| 2 | Restart marker → Run marker file | RUNNING + 30 s heartbeat | Atomic tmp + rename (direct-write fallback on EPERM/EBUSY/EACCES); the timer is unref'd. |
| 3 | gracefulShutdown → Restart marker | STOPPING | Written after armFailsafe, never before. A kill during this state reads UNCLEAN with 'graceful shutdown had begun'. |
| 4 | Forced-exit failsafe → Restart marker | FORCED_EXIT remembered | First statement of the failsafe timer; its own CRITICAL email already goes out. |
| 5 | Close & exit → Restart marker | STOPPED once the data is safe | Right after the audit flush and pool close, before the shutdown-email wait, so a host reboot that cuts that wait still reads CLEAN. |
| 6 | Restart marker → Run marker file | STOPPED in the exit hook | Synchronous, on every process.exit, with the final exit code and reason (a crash or forced exit after the data teardown still wins); no logger inside it. |
| 7 | Restart marker → Startup notifier | Verdict to the notifier | After db.initializePools() settles, success or failure. |
| 8 | Startup notifier → Alert notifier | Send via notifyLifecycleNow | UNCLEAN: CRITICAL, never throttled. HANDOVER while the old leader was RUNNING: WARNING 'Cron-leader worker restarted unexpectedly'. Else 'Server started' NOTICE/WARNING, at most one per 15 min (never throttled after an unreported stop, nor after a stop whose shutdown, crash or forced-exit email went out). Bounded at 5 s, respects ENABLE_SERVER_NOTIFICATIONS. |
| 9 | Startup notifier → Restart marker | Clear only what was reported | An unclean restart whose email failed stays in the record as pendingUnclean (max 5) and is sent late on a later boot ('was not emailed when it happened'); clearPendingUnclean drops only the reported keys. A disabled send counts as reported. |
| 10 | Alert notifier → SMTP relay | Deliver |  |
| 11 | Alert notifier → App tables | Alert History row | Sent with persist, a WARNING or CRITICAL boot email writes one SERVER_ALERT_LOG FIRED row (ALERT_KEY <RULE>::process, the real EMAIL_STATUS, DISABLED when mail is off) after the real send settles, not after the 5 s bound; tracked in InFlightTaskRegistry. A failed insert stays queued and the next poll tick retries it. NOTICE and the shutdown emails stay email only. |

#### Restore verifies before it re-signs

_Category: Backup · ref: `restore.verifyBeforeResign VBR-01–08`_

A restore never launders a forged ROW_HASH: only rows whose original hash verifies are re-signed.

```mermaid
sequenceDiagram
    autonumber
    participant trg_http as HTTP clients
    participant proc_worker as HTTP worker
    participant grd_resign as Restore verify-then-sign
    participant res_db as App tables
    participant obs_logger as Logger
    trg_http->>proc_worker: POST /data-purge/restore
    proc_worker->>grd_resign: Per signed table
    grd_resign->>res_db: Verify the original, then sign the new
    grd_resign->>obs_logger: TAMPER_DETECTED
    proc_worker-->>trg_http: Result to the UI
```

| # | Hop | Action | Detail |
| ---: | --- | --- | --- |
| 1 | HTTP clients → HTTP worker | POST /data-purge/restore | SUPER_ADMIN; archive HMAC verified first. |
| 2 | HTTP worker → Restore verify-then-sign | Per signed table | After the ordered inserts and the identity FK remap, inside the one appDbBulk restore transaction. |
| 3 | Restore verify-then-sign → App tables | Verify the original, then sign the new | Original ROW_HASH over the original PK / FK values; valid → re-signed over the new values; invalid or NULL → ROW_HASH NULL (stays flagged). |
| 4 | Restore verify-then-sign → Logger | TAMPER_DETECTED | action RESTORE_ORIGINAL_HASH_INVALID, table + original PK only; the total is returned as tamperedRowsRestoredUnsigned. |
| 5 | HTTP worker → HTTP clients | Result to the UI | After commit: tamperedRowsRestoredUnsigned (total + perTable[]) in the response; the Restore panel shows a persistent danger alert (TamperedRestoreAlert) with per-table counts and a link to Data Integrity when it is > 0. The restore itself does not fail. |

### 3.6 Caveats

- Timings are code defaults; production may override them through .env (read the target's .env, not this map).
- Clustered behaviour (primary, shared state) applies only with ENABLE_CLUSTERING=true.

## 4. Machine-readable exports

- [architecture.map.json](./architecture.map.json) — Architecture map (nodes, edges, flows).
- [runtime.map.json](./runtime.map.json) — Runtime map.

Same shape the in-app pages offer for download (layout stripped).
