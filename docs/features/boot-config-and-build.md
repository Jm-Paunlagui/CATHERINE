# Boot Sequence, Configuration & the Bun Build — Technical Documentation

> **Scope:** how the CATHERINE template starts (from the first import in `server.ts`, through env loading and the fail-fast boot guard, clustering and cron-leader election, server creation and graceful shutdown) and how it is compiled to a single Windows executable with `bun build --compile`, including the templates and native binaries staged beside it.
> **Source:** `Backend/server.ts` (the surface-root entry point, **not** under `src/`), `Backend/src/config/` (`bootEnv.ts`, `bootSecrets.ts`, `bootGuard.ts`, `index.ts`, `database.ts`, `mira.ts`, `db.ts`, `demoMode.ts`, `adapters/oracle.ts`), `Backend/src/utils/runtimePaths.ts`, and `Backend/scripts/build.ts`.
> **Generated:** 2026-09-04; build and runtime sections revised 2026-11-21 for the move from Node + pkg to Bun; boot, shutdown and configuration sections revised 2026-12-04. **Authority:** the code. Where `Backend/CLAUDE.md` disagrees with the code, the code wins and the disagreement is recorded in [§9.1](#91-known-documentation-drift).
> **Rendering:** the ```mermaid fences below render in GitHub, GitLab, Obsidian and VS Code preview. A plain Markdown→PDF path (Chrome "print to PDF") prints them as code — pre-render with `bunx @mermaid-js/mermaid-cli` if you need a PDF.

---

## 1. Overview

`Backend/server.ts` is the process entry point (`package.json` `"main": "server.ts"`, `"bin"` → `./server.ts`, `scripts/build.ts` compiles from `server.ts`). It runs on Bun (`bun server.ts`). It is deliberately at the surface root, not under `src/`. (Until 2026-11 a pkg-only `encodingPolyfill` was required first; Bun ships full ICU, so it was removed.)

`server.ts` is an ES module, and ES modules evaluate every import before the importing file's body. So the boot-order steps below do not live in `server.ts`'s body: they are two side-effect modules imported first, in this order — `src/config/bootEnv.ts` (thread pool, `.env`, `TZ`) and `src/config/bootSecrets.ts` (boot guard). Imports evaluate in source order, so both finish before any other module is evaluated.

The first ordering-critical step (`bootEnv.ts`): before any async I/O can create the libuv thread pool, it sizes that pool: if `UV_THREADPOOL_SIZE` is unset it is set to `"48"`. This is because `node-oracledb` in Thick mode runs **every** database call on a libuv worker thread, and the default pool of four threads would serialise concurrent Oracle work no matter how large the connection pool is. The value must be set before the first async I/O creates the pool, which is why it lives in code and not `.env` — a real OS environment variable can override it.

Only then does `bootEnv.ts` load `.env` — from **next to the executable** in the compiled exe (`IS_COMPILED ? appPath(".env") : ".env"`, from `src/utils/runtimePaths.ts`), because a service or scheduled task can launch the exe with its working directory anywhere (e.g. `System32`). Immediately after, `bootSecrets.ts` runs the **boot guard** (`validateSecrets()`), which fails the process closed in production if any secret is missing, too short, or still a template placeholder.

From there the process either forks a cluster of workers (with a single elected cron leader) or boots a single worker directly: it initialises the console manager, loads the Express `app` and the config adapter, runs a native-module preflight for `argon2`, creates an HTTP or HTTPS server, listens, eagerly initialises the Oracle pools (lazily-retried on failure), and installs graceful-shutdown and fatal-error handlers.

The whole thing is shipped as one `.exe` via `bun build --compile --target=bun-windows-x64` into `dist/` (`scripts/build.ts`), which then stages beside the exe the email templates, the dev-docs freshness snapshot and the native `.node` addons (`oracledb`, `argon2`) the exe reads from disk at runtime.

---

## 2. Flow & Architecture

### 2.1 Boot sequence

```mermaid
flowchart TD
    start(["bun server.ts / catherine-backend.exe"]) --> env["import config/bootEnv.ts<br/>UV_THREADPOOL_SIZE, .env, TZ"]
    env --> guard["import config/bootSecrets.ts<br/>validateSecrets() — boot guard"]
    guard -->|"prod + violation"| exit1["stderr banner + logger.critical → process.exit(1)"]
    guard -->|"dev + violation"| warn["logger.warning (startup continues)"]
    guard -->|"clean"| clusterQ{"ENABLE_CLUSTERING<br/>&& isPrimary?"}
    warn --> clusterQ

    clusterQ -->|"yes"| primary["PRIMARY: ClusterSupervisor forks NUM_WORKERS<br/>one cron leader, ClusterRpcHub shared state<br/>ClusterCacheSync.initPrimary()"]
    clusterQ -->|"no"| worker["bootWorker(): worker or single process"]
    primary -.->|"each fork runs"| worker

    worker --> console["consoleManager.initialize()<br/>server-run marker (cron leader)"]
    console --> reqapp["load src/app and src/config"]
    reqapp --> preflight["native preflight: argon2<br/>(alert-not-exit on failure)"]
    preflight --> httpsQ{"USE_HTTPS?"}
    httpsQ -->|"yes"| pfx["read certs/PFX_FILENAME under APP_ROOT<br/>https.createServer"]
    httpsQ -->|"no"| http["http.createServer(app)"]
    pfx --> timeout["requestTimeout, request watchdog,<br/>in-flight tracker"]
    http --> timeout
    timeout --> listen["server.listen(PORT, HOST)"]
    listen --> leader["cron leader: AlertNotifierService,<br/>LogRetentionService, scheduled backups"]
    leader --> pools["db.initializePools()<br/>failure → critical log + lazy retry"]
    pools --> ready(["serving"])
```

### 2.2 Graceful shutdown and fatal paths

A stop signal refuses new work at once, flushes buffered audit rows, waits for requests that are still making progress (cap 30 minutes), then runs the teardown sequence (`utils/shutdown/TeardownSequence.ts`) that closes the pools and the SMTP transporter. A hard failsafe forces the exit after `FORCED_EXIT_MS_DEFAULT` (1 834 000 ms; `SHUTDOWN_FORCED_EXIT_MS` may only lower it). A crash path uses a much shorter grace. The numbers and their invariants are documented in the comment block at the top of `server.ts`; operator guidance is in [`Backend/deploy/winsw/README.md`](../../Backend/deploy/winsw/README.md) and [`Backend/deploy/systemd/README.md`](../../Backend/deploy/systemd/README.md).

---

## 3. `server.ts` — the entry point

### 3.1 The prelude (import order is mandatory)

```ts
import "./src/config/bootEnv";      // UV_THREADPOOL_SIZE, .env, TZ
import "./src/config/bootSecrets";  // validateSecrets()
```

ES modules evaluate imports before the importing file's body, in source order, so these two side-effect modules must stay the first imports.

- **libuv thread pool sizing.** `node-oracledb` (Thick mode) runs DB calls on libuv worker threads, so `bootEnv.ts` sets `UV_THREADPOOL_SIZE` to `48` if it is not already set.

### 3.2 Env loading — next to the exe in compiled builds

```ts
dotenv.config({
    path: IS_COMPILED ? appPath(".env") : ".env",
});
process.env.TZ = process.env.APP_TZ || "Asia/Manila";
```

In the compiled exe the working directory is unreliable (a service can start the exe from anywhere), so `.env` is resolved next to the executable. In a source run it is the current directory's `.env`. The time zone is pinned before the first `Date` is built.

### 3.3 The boot guard call site

`bootSecrets.ts` calls `validateSecrets()` after the environment is loaded and **before** any `app` or `db` module is loaded, so the process exits before opening pools or binding a port if the configuration is unsafe. Detail in [§5](#5-bootguardts--fail-fast-configuration).

### 3.4 Runtime configuration read from env

| Var | Default | Meaning |
| --- | ------- | ------- |
| `PORT` | `2108` | listen port |
| `HOST` | `0.0.0.0` | bind address (`0.0.0.0` = reachable on the LAN) |
| `USE_HTTPS` | `false` | HTTPS via PFX when `"true"` |
| `ENABLE_CLUSTERING` | `false` | fork a worker cluster when `"true"` |
| `NUM_WORKERS` | CPU count (min 1) | workers to fork when clustering |
| `TRUST_PROXY` | `false` | read in `app.ts`; makes `req.ip` honour `X-Forwarded-For` |
| `SERVER_REQUEST_TIMEOUT_MS` | `330000` | `server.requestTimeout` (see [§3.7](#37-server-creation--http-vs-https)) |
| `PFX_FILENAME` | `server.pfx` | PFX file in `APP_ROOT/certs` when `USE_HTTPS` |
| `PFX_PASSPHRASE` | `""` | PFX passphrase |
| `CRON_LEADER` | (set by the primary) | stamps exactly one worker as cron leader |
| `ENABLE_SERVER_NOTIFICATIONS` | (see service) | gates `AlertNotifierService` |

### 3.5 Clustering and cron-leader election

When `ENABLE_CLUSTERING="true"` and the process is the primary, a `ClusterSupervisor` (`utils/cluster/ClusterSupervisor.ts`) forks `NUM_WORKERS` workers, with **exactly one** cron leader so scheduled jobs run once. It restarts workers and reports a broken leader invariant. `ClusterRpcHub` with `PrimaryStateServices` keeps shared state (such as login lockout counters) on the primary, and `ClusterCacheSync.initPrimary()` relays cache invalidations between workers.

### 3.6 Worker and single-process boot

`bootWorker()` runs for each forked worker and for a non-clustered process:

1. `consoleManager.initialize()`; the cron leader also opens the server-run marker used to detect unclean restarts.
2. Load the Express `app` and the config adapter.
3. **Native-module preflight:** load `argon2`. Its prebuilt `.node` is resolved from disk beside the compiled exe, and a missing `prebuilds` folder would otherwise only surface at the first password verify. This is **alert-not-exit**.

### 3.7 Server creation — HTTP vs HTTPS

When `USE_HTTPS="true"`, the certificate directory is resolved **at runtime** (`path.join(APP_ROOT, "certs")`). If the PFX is missing, the process writes a `[FATAL]` line to stderr, logs it, and exits with code 1. `server.requestTimeout` is set from `SERVER_REQUEST_TIMEOUT_MS` or defaults to `330_000` ms. A request watchdog is then attached to cut requests that stop making progress.

### 3.8 Listen, notifier, scheduler, and pool initialisation

After `listen`, the cron leader starts `AlertNotifierService` **before** pool initialisation, so a pool failure is not missed, and starts `LogRetentionService`. `db.initializePools()` then runs; on failure it logs at critical level and relies on lazy retry. Scheduled database backups are armed on the cron leader unless `DB_BACKUP_ENABLED=false`.

### 3.9 Graceful shutdown and fatal handlers

See [§2.2](#22-graceful-shutdown-and-fatal-paths). `gracefulShutdown` is safe to call more than once; a crash that arrives during a normal stop shortens the failsafe and raises the exit code.

---

## 4. `src/config/` — the configuration surface

### 4.1 `index.ts` — the adapter factory

All app code imports the DB layer from here (`const db = require('./config')`). `createAdapter(engine)` resolves the engine in order **argument → `DB_TYPE` env → `"oracle"`** and `_loadAdapter` switches on it (only `oracle` is wired; the switch throws for anything else with guidance to add an adapter under `src/config/adapters/`). The module exports the default adapter's surface spread together with `createAdapter` and everything from `./database`.

### 4.2 `database.ts` — the connection registry

Holds the `connections` registry. The template ships **two** pools, `appDb` and `appDbBulk`, which share the credentials `APP_DB_USERNAME` / `APP_DB_PASSWORD` and one TNS connect string. `appDb` is sized by `APP_POOL_MIN` / `APP_POOL_MAX` (defaults 5/20); `appDbBulk`, for long exports, backups, purge and restore, by `APP_BULK_POOL_MIN` / `APP_BULK_POOL_MAX` (defaults 1/6). `POOL_NAMES` is the frozen source of truth for pool names, and only `appDb` gates readiness.

### 4.3 `demoMode.ts` — zero-database mode

`isDemoMode()` returns `String(process.env.DEMO_MODE).toLowerCase() === "true"`. When `DEMO_MODE=true`, authentication, audit logs, admin management and changelog are served from in-memory fixtures and **no Oracle pool is opened**. It is read as a function (not a cached const) so it reflects `process.env` after dotenv and can be toggled at runtime by tests.

### 4.4 `mira.ts` and `adapters/oracle.ts`

Pools, the driver, health monitoring and per-call limits belong to Mira (`@paunlagui/mira`). `config/mira.ts` builds the one Mira instance on first use from the registry, with driver mode `auto`: Thick mode (from `ORACLE_INSTANT_CLIENT`, else the system library path), falling back to Thin. A compiled exe loads oracledb's Thick binary from beside itself. `adapters/oracle.ts` builds the application's `db.*` API on that instance, and `config/db.ts` is what models import. Money-safe fetching of `NUMBER` columns is described in [`money.md`](./money.md).

---

## 5. `bootGuard.ts` — fail-fast configuration

`validateSecrets()` is the guard called from `config/bootSecrets.ts`. It builds a `violations[]` list and enforces:

- **Secret rules** (`SECRET_RULES`): `JWT_SECRET`, `CSRF_SECRET`, `COOKIE_SECRET`, `ARGON2_PEPPER`, `DATA_SIGNING_SECRET`, `CHANGELOG_ENCRYPTION_KEY` — each must be present, ≥ 32 chars (128-bit entropy floor), and not a known template placeholder; `CHANGELOG_ENCRYPTION_KEY` must also be exactly 64 hex characters. Comparison is done through `normalise()` (strips whitespace/`_`/`-`, lowercases) so trivial reformatting cannot bypass the placeholder check. `KNOWN_PLACEHOLDERS` lists the shipped `.env.example` values.
- **`DEMO_MODE` in production:** `DEMO_MODE=true` with `NODE_ENV=production` is a violation.
- **`CORS_ORIGINS` in production:** with `NODE_ENV=production`, CORS restricts to the explicit `CORS_ORIGINS` allow-list plus loopback, so an unset list would silently block every browser request from the deployed frontend. Unless `CORS_ALLOW_BROAD_PATTERNS=true` is set, an empty `CORS_ORIGINS` is a violation — fail loudly at boot rather than ship a silently dead deployment.
- **Money base-currency guard** (`validateMoneyConfig`): if `MONEY_BASE_CURRENCY` is set it must be a registered ISO 4217 code. The change-refusal guard is *armed* only once `MONEY_LEDGER_TABLES` is non-empty; when armed, an in-place base change (`previous != base`) is refused unless `MONEY_BASE_CURRENCY_MIGRATION=true` — a functional-currency change must be a new prospective epoch, not an edit that restates history. This guard is fatal in every environment when armed.

**Failure behaviour:** in production, any violation prints an unmissable stderr banner (drawn directly, since the logger may not be initialised), `logger.crit`s, and `process.exit(1)` — the server refuses to start. In development, violations are `logger.warning`-logged and startup continues for local convenience.

---

## 6. The Bun build

`package.json`:

```json
"build": "bun scripts/build.ts",
"build:host": "bun scripts/build.ts --target=host"
```

`scripts/build.ts` runs, in order:

1. `scripts/build-devdocs-freshness.ts` → `src/generated/devDocsFreshness.json` (fails without git history).
2. `bun build --compile --sourcemap=inline server.ts --outfile dist/catherine-backend.exe --target=bun-windows-x64`. Bun cross-compiles, so a macOS or Linux build box produces the Windows exe. The exe embeds the Bun runtime; the server needs nothing installed. `build:host` targets the build machine instead, for a local smoke test.
3. Stages `src/utils/email-templates/` and `src/generated/` into `dist/src/…`, and `dev-docs/`, `certs/` and `data/` into `dist/` (the machine-specific `data/server-run.json` is excluded).
4. Stages the native addons for the target platform: oracledb's `oracledb-<ver>-<platform>-<arch>.node` into `dist/node_modules/oracledb/build/Release/`, and argon2's `prebuilds/<platform>-<arch>/*.node` into `dist/prebuilds/<platform>-<arch>/` (node-gyp-build checks `<exe dir>/prebuilds` after its baked package path).

A missing source folder, an empty corpus or asset folder, or a missing native addon fails the build (exit 1); empty `certs/` or `data/` folders are allowed.

**Why files are staged rather than embedded.** `bun build --compile` bakes the build machine's absolute `__dirname` into the bundle (e.g. `C:\build\CATHERINE\Backend\src\services`). Every runtime read therefore goes through `src/utils/runtimePaths.ts`: `IS_COMPILED` (Bun reports its entry as `/$bunfs/…` or `B:\~BUN\…`), `APP_ROOT` (exe folder when compiled, Backend folder otherwise) and `appPath(...)`. Logs, `data/`, `dev-docs/`, `certs/`, the backup folder and `.env` resolve the same way.

**Source map.** Without `--sourcemap=inline`, every stack frame and log call-site reads `root/catherine-backend:<line>`. With it they read `src/…:<line>`. The map carries the source text — the same exposure as the old pkg build's `--public --no-bytecode`.

**Engine differences found in the migration.** JavaScriptCore formats `toLocaleString("en-US", { dateStyle, timeStyle })` as "Nov 3, 2026 at 2:32 PM" where V8 writes "Nov 3, 2026, 2:32 PM"; email stamps now use `src/utils/formatUtcStamp.ts` (built from `formatToParts`). Clustering shares the listen port through SO_REUSEPORT — verified on macOS, load-balanced on Linux, not verified on Windows.

---

## 7. Boot-relevant environment variables

Grounded in the code read for this document. See `.env.example` for the full catalogue and safe defaults.

| Var | Read in | Effect |
| --- | ------- | ------ |
| `UV_THREADPOOL_SIZE` | `config/bootEnv.ts` | libuv worker threads; defaults to `48` if unset (an OS env var overrides) |
| `APP_TZ` | `config/bootEnv.ts` | process time zone (default `Asia/Manila`) |
| `PORT` / `HOST` | `server.ts` | listen port / bind address (defaults `2108` / `0.0.0.0`) |
| `USE_HTTPS`, `PFX_FILENAME`, `PFX_PASSPHRASE` | `server.ts` | HTTPS via PFX from `certs/` |
| `SERVER_REQUEST_TIMEOUT_MS` | `server.ts` | request-timeout ceiling (default `330000`) |
| `ENABLE_CLUSTERING`, `NUM_WORKERS`, `CRON_LEADER` | `server.ts` | clustering + cron-leader election |
| `ENABLE_SERVER_NOTIFICATIONS` | `AlertNotifierService` (started in `server.ts`) | server email notifications |
| `NODE_ENV` | `bootGuard.ts`, `server.ts` | production makes the boot guard fail closed |
| `JWT_SECRET`, `CSRF_SECRET`, `COOKIE_SECRET`, `ARGON2_PEPPER`, `DATA_SIGNING_SECRET`, `CHANGELOG_ENCRYPTION_KEY` | `bootGuard.ts` | must be ≥ 32 chars, non-placeholder |
| `CORS_ORIGINS`, `CORS_ALLOW_BROAD_PATTERNS` | `bootGuard.ts` (also `CorsMiddleware`) | prod CORS allow-list guard |
| `DEMO_MODE` | `demoMode.ts`, `bootGuard.ts` | in-memory fixtures, no Oracle; forbidden in prod |
| `DB_TYPE` | `config/index.ts` | adapter selection (default `oracle`) |
| `APP_DB_USERNAME`, `APP_DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_APP_SERVICE_NAME`, `APP_POOL_*`, `APP_BULK_*` | `database.ts` | the `appDb` and `appDbBulk` pools |
| `ORACLE_INSTANT_CLIENT` | `config/mira.ts` | Thick-mode client directory |
| `MONEY_BASE_CURRENCY`, `MONEY_LEDGER_TABLES`, `MONEY_BASE_CURRENCY_PREVIOUS`, `MONEY_BASE_CURRENCY_MIGRATION` | `bootGuard.ts` | money base-currency guard |
| `TRUST_PROXY` | `app.ts` (not `server.ts`) | `req.ip` from `X-Forwarded-For` |

---

## 8. Security

- **Fail closed at the door.** The boot guard runs before any pool opens or any port binds. In production a placeholder secret, a too-short secret, `DEMO_MODE=true`, an unset `CORS_ORIGINS`, or an unsafe money-currency change refuses startup with an unmissable stderr banner — a misconfigured deployment never reaches a serving state.
- **Secrets stay out of the binary.** `bootEnv.ts` reads `.env` from disk (next to the exe when compiled), so a compile step cannot bake the build machine's real `.env` into the executable (CWE-798 / CWE-540). A byte scan of the Bun-built exe (2026-11-21) found no `.env` value.
- **Working-directory independence.** Resolving `.env` and `certs/` relative to `APP_ROOT` (the exe folder, not cwd) means a service started from `System32` still loads its real config and certificate rather than silently falling back to defaults.
- **Loud fatal paths.** Fatal handlers write to stderr synchronously before the async logger, so a boot failure or unhandled rejection can never exit silently (the historical compiled-exe failure mode). Cron-leader invariant breaches are both crit-logged and pushed out-of-band precisely because "zero leaders" is the state where nobody is watching the log.
- **Native-module honesty.** The `argon2` preflight surfaces a missing prebuilt addon at boot (alert), rather than letting the first credential verify fail in production with no obvious cause.
- **Single graceful teardown.** Shutdown flushes audit rows before closing pools and releases pooled SMTP sockets, so no security telemetry is lost and the process does not hang holding open sockets.

---

## 9. Appendix

### 9.1 Known documentation drift

The two items recorded on 2026-09-04 (database pool names and the scope of the boot guard) are no longer live: the registry now ships `appDb` and `appDbBulk`, and `Backend/CLAUDE.md` describes them. Drift between `Backend/CLAUDE.md` and this area was not otherwise re-audited.

### 9.2 Things noted but not asserted

- The internal behaviour of `AlertNotifierService`, `AuditLogService`, `SharedTransporter`, `consoleManager` and `clusterRole` was read only as far as `server.ts`/config reference them; their full contracts are out of scope for this document and should be read from their own files before changing them.
- Pool lifecycle internals belong to Mira and were not re-read for this document.
- The `.env.example` file was referenced by the code but not read in full for this pass; the env table in [§7](#7-boot-relevant-environment-variables) lists only variables observed directly in the source files named in the scope.
