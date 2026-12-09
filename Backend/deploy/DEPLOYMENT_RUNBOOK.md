# CATHERINE Backend — Production Deployment Runbook

Backend: Bun-compiled `catherine-backend.exe` (`bun build --compile`) as a WinSW Windows service (HTTPS, PFX read
by the exe). Frontend: Next.js static export (`Frontend/out/`) copied to an IIS
site root (HTTPS terminated at IIS). Topology: same hostname, different port — FE `https://SERVER/`, BE
`https://SERVER:2108` (`PORT`, default 2108). Auth cookies are `SameSite=Strict` and survive the
cross-port split because SameSite ignores ports; a **different hostname** for
the API would silently drop them — keep both on one hostname (or revisit the
cookie policy first).

---

## A. One-time / per-release database steps

1. **Fresh schema:** apply the `sql/` scripts in numeric order
   (`01_schema.sql`, then the rest). `02_seed_demo.sql` is demo data — skip it
   in production unless you want the demo rows.
2. **Upgrade:** apply only the scripts and project migrations added since the
   deployed release, in numeric order, **before** deploying the code that reads
   the new columns (models use explicit projections, so code ahead of schema
   fails with `ORA-00904`).
3. Record per release whether it has a database step. "No database step" is a
   statement worth writing down — it tells the operator nothing was forgotten.
4. Behind a reverse proxy (IIS ARR or nginx), set the proxy read timeout to
   **at least 300 s** for any long-running endpoint (bulk re-sign, export,
   backup/restore). A shorter proxy timeout cuts the request while the server
   is still working.

## B. Backend build (on the build machine)

1. `bun install --frozen-lockfile` (Bun 1.4.5+, see `packageManager` in `package.json`).
2. `bun run build` (`scripts/build.ts`) → `dist\catherine-backend.exe` (Windows x64; it
   cross-compiles from macOS/Linux too) plus what the exe reads from disk:
   `dist\src\utils\email-templates\`, `dist\src\generated\`, `dist\dev-docs\`,
   `dist\certs\`, `dist\data\`, `dist\node_modules\oracledb\build\Release\` and
   `dist\prebuilds\win32-x64\` (argon2). The three source folders must exist;
   the docs corpus, templates, generated assets and native addons must not be empty.
   Never deploy a dist folder from a failed build. The exe bundles the Bun runtime.
3. The build **replaces `dist\`** with a fresh output, including source copies of
   `certs\` and `data\`; it does not copy `.env`. Provide `.env` separately (see C).
   The build excludes `data\server-run.json` and its temporary files. Never delete
   the marker on the server, or overwrite server data with build-machine copies
   during an upgrade. Certificates can contain private keys and data can be sensitive:
   restrict access to the build output and transfer it only through approved channels.
4. Smoke-run the exe once interactively (`.\catherine-backend.exe`): expect
   "Native-module preflight: argon2 loaded successfully." and
   "Server listening on …"; no ALERT lines.
   **Then delete `dist\data\server-run.json` before packaging** (the smoke run
   leaves a RUNNING record from the build machine), and exclude that file (and
   `server-run.json.*.tmp`) from the package. A record from another host is
   ignored on the server's first boot (treated as a first start), but it must
   not ship anyway.

## C. Backend `dist\.env` checklist

- **Six bootGuard secrets** — each ≥32 chars, non-placeholder, or the service
  exits immediately (→ WinSW 10 s restart loop): `JWT_SECRET`, `CSRF_SECRET`,
  `COOKIE_SECRET`, `ARGON2_PEPPER`, `DATA_SIGNING_SECRET`,
  `CHANGELOG_ENCRYPTION_KEY`. Also `DEMO_MODE=false`, `NODE_ENV=production`.
- **HTTPS**: `USE_HTTPS=true`, `PFX_FILENAME` (default `server.pfx`) present in
  `certs\`, `PFX_PASSPHRASE` set. Missing/expired PFX = startup failure =
  restart loop; **track the certificate's expiry date** — renewal is: replace
  PFX, `Restart-Service catherine-backend`. Clients must trust the `:2108` cert
  (domain/internal CA): an untrusted API cert fails every XHR **silently** (no
  browser interstitial for XHR, unlike page navigations).
- **SMTP internal CA**: `SMTP_CA_FILE=<internal-root>.pem` + the PEM in
  `certs\` — required even with HTTPS off (independent trust stores). Unset ⇒
  system CA bundle; unreadable file ⇒ logged warning + system CA fallback.
- `ORACLE_INSTANT_CLIENT` path exists and is readable by the service account.
- **`ENABLE_CLUSTERING`**: decide and record it per host. With `true`,
  `NUM_WORKERS` worker processes run under the service's
  `catherine-backend.exe` (the primary). Consequences to keep in mind:
  - Each worker has its own pools, so Oracle sessions reach about
    `NUM_WORKERS × (APP_POOL_MAX + APP_BULK_POOL_MAX)` (e.g. 4 × (10 + 6) = 64
    with the `.env.example` values). Check that against the schema's
    SESSIONS/PROCESSES limits before raising `NUM_WORKERS` or a pool size.
  - `RATE_LIMIT_MAX` and the login lockout are counted across ALL workers.
  - Restart tracking: only the cron-leader worker writes
    `data\server-run.json`; its PID is a worker's, not the primary's.
  - The Windows stop path of a cluster is NOT covered by the automated
    tests. Verify it with
    `deploy/RESTART_VERIFICATION.md`; `deploy/winsw/check-shutdown-readiness.ps1`
    shows the primary, the workers and the marker writer.
- **`APP_TZ`** (default `Asia/Manila`) must be the zone the database's
  wall-clock values are written in. `src/config/bootEnv.ts` pins the process time
  zone before the first `Date` is built. Scheduled backups use event-based
  exact-time timers and an interval sweep; a wrong `APP_TZ` can affect local
  wall-clock interpretation.

## D. Windows service (WinSW)

Follow [`deploy/winsw/README.md`](winsw/README.md) — including its
**Verify after install** section (boot preflight lines + graceful-stop banner
on `Stop-Service`). The service account needs **Read & execute** on dist and
**Modify only** on the folders written at runtime (`logs\`, `data\`,
`service-logs\`, `DB_BACKUP_DIR`) — never Modify on dist itself (CWE-732, see
the README's ACL example); never deploy under `C:\Program Files`.

## E. Frontend build + IIS

1. Set `NEXT_PUBLIC_API_BASE_URL=https://<SERVER>:2108/api/v1/` in
   `Frontend/.env.production` **before** `bun run build`. The build **fails** when
   the variable is unset in production mode, and also fails on a plain `http://`
   value for any host other than localhost (an HTTPS-served page cannot call an
   HTTP API: browsers block it as mixed content). Deliberate plain-HTTP test
   builds: set `NEXT_PUBLIC_ALLOW_INSECURE_API=true`.
2. `NEXT_PUBLIC_SESSION_TIMEOUT_MS` must match the backend `JWT_EXPIRES_IN`, or
   the session-warning modal desynchronises from real token expiry.
3. Leave `NEXT_PUBLIC_ENV` unset (or `production`). `development` is meant for
   local work, where it lets a non-production build preview the 440 and
   invalid-token pages without signing out.
4. Copy the contents of `out/` to the IIS **site root** (no `basePath` is
   configured; a sub-application would 404 every `/_next/...` request). Confirm
   `Web.config` is present in the copied output: it comes from `public/`, and the
   post-build step (`build/verify-export.ts`) writes the CSP into it. It carries
   the locale redirects, caching and security headers. There is no SPA fallback
   rewrite, because every route is a real file. The build **fails** if
   `out/Web.config` exceeds IIS's default 250 KB web.config limit; an oversized
   file makes IIS answer every request with `500.19` (0x80070032, logged as
   `500 19 50`). Shrink the per-page CSP in `build/web-config-csp.ts`; do not
   rely on raising `MaxWebConfigFileSizeInKB` on a managed server.
5. IIS prerequisites: **URL Rewrite module installed** (else the site throws
   `500.19` on the `<rewrite>` section) and an **HTTPS binding** with the
   server certificate.

---

## F. Known limits (documented, intentionally not "fixed")

- **First start on a host:** there is no restart marker yet, so the first boot
  sends a "Server started" NOTICE with "previous run unknown" and raises no
  unclean-restart alarm; and any alert finding that is still open is
  **re-emailed ONCE**, because no persisted alert state exists yet. Later
  restarts do not repeat it.
- Rotating `DATA_SIGNING_SECRET` changes every alert signature and re-emails
  each open alert finding once.
- A scheduled job whose idempotency claim is taken *before* dispatch fails
  closed on a crash between the two: the automatic retry is suppressed (no
  duplicate send); the ERROR/ALERT trail in `logs\` identifies it, and a
  manual run covers it.
