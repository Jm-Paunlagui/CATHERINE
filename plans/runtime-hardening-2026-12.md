# Runtime hardening — December 2026

Tracker for the security / reliability / performance pass started 2026-12-06.
Rule for this pass: **no fix without proof.** Every finding had a failing repro test or command
output, re-run by the orchestrator, before any code changed. Proof tests were converted into
permanent regression tests and `test/_proof/` was deleted in both surfaces.

Status legend: ✅ done and verified · 🔄 in progress · ⏳ queued · ⛔ blocked · ➖ won't do

## Gate progress

| # | Step | Status | Notes |
|---|---|---|---|
| 0 | Audits with proof (security, resilience, performance) | ✅ | 3 agents, all proofs re-run by orchestrator |
| 1 | Frontend fixes (lazy exceljs/jszip, table virtualization) | ✅ | Verified 2026-12-06 |
| 2 | Backend fixes (A1–A10, B1–B4) | ✅ | Verified 2026-12-06 |
| 3a | Backend QA | ✅ | 3 Medium, 6 Low defects (D1–D9), 16 untested behaviours |
| 3b | Fix QA defects D1–D9 | ✅ | Verified by orchestrator: D2 repro masked; 312 files / 5308 tests; coverage 98.1 / 95.06 / 97.86 / 98.46 |
| 3c | Tests for QA's 16 untested behaviours | ✅ | 12 added, 4 already covered; 321 files / 5371 tests; found E1–E3 |
| 3c-fix | Fix E1–E3 found by 3c | ✅ | Verified: E1 repro passes; 322 files / 5389 tests; coverage 98.11 / 95.07 / 97.86 / 98.47 |
| 3d | Frontend QA | ✅ | No blockers; 2 Medium (M1, M2), 7 Low, 15 untested |
| 3d-fix | Fix M1–L9 (test-first) | ✅ | M2: opt-in `scrollResetKey` prop, 5 paginated consumers pass `page:pageSize`. Verified by orchestrator: typecheck clean, lint 0 errors, 159 files / 2198 tests, coverage 71.34/61.62/69.74/73.9 (thresholds pass; small drop from archiveReader.hook.ts 44% lines and useLockedColumnWidths.ts 69%, handed to untested-behaviours tests) |
| 3e | Frontend untested-behaviour tests (+ E4 fix) | ✅ | 170 files / 2302 tests; coverage 73.64/63.65/71.13/76.11; E4 proven and fixed |
| 4 | Security re-review of all changes | ✅ | 1 High (S1), 2 Medium (S2, S3), 2 Low, 1 Info — all proofs re-run by orchestrator |
| 4-fix | Fix S1, S2, S3, S5, S6 (test-first) | ✅ | Verified: Backend typecheck/lint clean, 327 files / 5494 tests, coverage 98.10/95.11/97.87/98.46 (within 0.01 of baseline). Frontend 172 files / 2311 tests, 73.72/63.8/71.17/76.17. Open owner questions below |
| 5 | Docs: Backend/CLAUDE.md, .env.example, changelog | ✅ | Backend/Frontend CLAUDE.md, .env.example, JSDoc done; verified lint/typecheck/tests. Changelog is encrypted store (`Backend/data/changelog.enc` via `scripts/seed-changelog.ts`) → entry saved to `plans/runtime-hardening-changelog-entry.json` for owner to seed (version = next `-dev.N`) |
| 6 | Cleanup (frontend dead 423 handling, 414 title, glob suppression; backend stale comments + inline log strings) | ✅ | Verified: FE tsc clean, lint 0 errors, 172 files / 2315 tests, 73.73/63.81/71.22/76.17; BE tsc+lint 0, 327 files / 5494 tests, 98.1/95.11/97.87/98.46. 423 kept globally (ORA-00054 row lock) — removed only from login. 414 "URI Too Long" in both, parity test enforces |
| 7 | `/fleet-init` (profile is stale: Backend now TS, Windows paths) | ✅ | Doctor run: profile rewritten from evidence (macOS root, TS backend `src/app.ts`, Mira ^3.1.1, oracledb ^7, Next 16.4.6, 5 locales, `bun --bun vitest run`, Bun compile build); synced to Backend/ and Frontend/ copies; `apple-design` registered as secondary to `senior-uiux-designer` (design system wins on conflict). Skill-fact findings reported to owner, skills not edited |

## Owner decisions (2026-12-06)

| Topic | Decision |
|---|---|
| Logs | **Never truncated.** Details must stay intact. |
| Login lockout | Hard lock keyed on (username, client IP /64), max 15 min, never permanent. Soft per-username delay ≤ 3 s on every attempt. Critical alert when ≥ 5 distinct IPs fail on one account. 423 / HR-reset removed. |
| Body limit | Global 100 KB; changelog POST/PUT 1 MB; `client/errors` 256 KB. |
| Middleware chain | New step **2a** pre-parse per-IP limiter (after SecurityFilter, before Traceability/body parsing). Steps 3–13 unchanged. |
| Step 10 `captureResponseBody` | **Kept.** Was disconnected (nothing read `res.locals.body`); now wired: ≥ 400 responses log their body in the `[Request Complete]` line. |
| Tables | Render only visible rows above 200; rows fade in once; reduced motion respected. |
- **S2 (2026-12-07):** login limiters fail closed (429) for unseen keys when the store is full; add a coarser IPv6 /48 tier and a per-account login budget across all IPs. Generic limiter keeps failing open. Orchestrator note: per-account budget escalates (max soft delay + critical alert) instead of blocking, to keep the earlier "never let strangers lock a real user out" decision — owner may override.
- **S5 (2026-12-07):** audit buffer drops the oldest non-security row first; auth/admin rows only when nothing else is left (must be proven by a failing test first).
- **S6 (2026-12-07):** never evict a username from the failure-spread map once its alert fired or it reached the alert threshold (must be proven first). No per-user serialization.

## Findings fixed (all proven)

### Backend

| ID | Finding | Proof | Fix |
|---|---|---|---|
| A1 | Log-redaction email regex O(n²): 60 KB body froze event loop 3.6–4.7 s pre-auth (CWE-1333) | scrub 16k chars 283 ms | Lookbehind + bounded domain/TLD → 0.5 ms |
| A2 | SecurityFilter URL regexes O(n²), no strike (CWE-1333) | 15 KB URL 165 ms | `TwoStepPattern` linear checks; 414 above 4096 chars (URL logged in full) |
| A3 | `TRUST_PROXY=true` trusts all hops → XFF spoof bypasses limiter + IP allow-list (CWE-290) | rotated XFF never limited | `parseTrustProxy` refuses `true`; bootGuard violation |
| A4 | Rate-limiter store uncapped (66 MB / 150k IPs) | proof | `maxKeys` 200k on all presets; IPv6 keyed on /64 |
| A5 | SuspiciousIpTracker uncapped 24 h records | proof | Cap 100k, LRU of non-blocked |
| A6 | `clearKey` deleted nothing; 2 tautological tests | proof | Deletes both windows; tests tightened |
| A7 | Deactivated account enumerable (403 vs 401) (CWE-204) | proof | Password verified first |
| A8 | Audit buffer unbounded during slow flush; timer stopped re-arming | 49 974 rows vs 1 000 cap | Drop-oldest cap, re-arm, 15 s insert timeout |
| A9 | Idempotency store uncapped (latent) | — | Cap 50k |
| A10 | `cross-spawn` critical/high advisories | `bun audit` | Override ^7.1.2; glob + minimatch suppressed with reachability notes |
| B1 | Bodies logged twice + logger syscalls per line | 4.5 MB POST 904 ms | Build once, skip when level drops line; cached formatter; file-state cache |
| B2 | Lockout DoS: 6 anonymous failures locked owner 24 h (CWE-645) | owner got 423 | Redesign per owner decision |
| B3 | 10 MB body parsed + logged before CSRF/limiter | 9 MB → 1 s CPU, 18 MB log | 100 KB default + route table; step 2a limiter |
| B4 | Error response bodies never logged (step 10 disconnected) | grep: no reader | Wired into Complete line for ≥ 400 |

Backend result: 310 files / 5296 tests, coverage 98.10 / 95.05 / 97.85 / 98.46 (baseline 98.04 / 94.98 / 97.81 / 98.39). Typecheck + lint clean. No critical/high in `bun audit`.

### Frontend

| ID | Finding | Fix | Result |
|---|---|---|---|
| F1 | exceljs (245 KiB gz) + jszip loaded on first paint of two admin routes | `loadExcelJS()` / dynamic `import("jszip")` | logging-and-observability 820 → 526 KiB; data-integrity 544 → 313 KiB |
| F2 | Tables render all rows up to 10 000 | Virtualization in shared `<Table>` (> 200 rows), `@tanstack/react-virtual` | Rows rendered ≤ 36 at any size |

Frontend result: typecheck clean; lint 0 errors (1 pre-existing warning); 156 files / 2186 tests; built tests 94/94.

## QA defects (step 3a) — fixing in 3b

| ID | Sev | Proven by | Defect | Status |
|---|---|---|---|---|
| D2 | Medium | Orchestrator repro (bun) | A1 regex regression: domain > 253 chars, TLD > 24 chars, and an address directly after a prior match are **no longer masked** (PII to disk) | ✅ |
| D1 | Medium | Code read | Step 2a 429 (and SecurityFilter 403/414) sent before CORS → browser sees opaque error, can't read `Retry-After` | ✅ |
| D3 | Medium | Code read | Step 2a refusal logged before `requestId` minted → log line not correlatable | ✅ |
| D4 | Low | Code read | Flood summary lists ≤ 32 IP buckets — conflicts with never-truncate | ✅ |
| D5 | Low | Code read | Store-full warning reuses cluster-fallback message | ✅ |
| D6 | Low | Code read | `applyBlock` silently drops a primary-mirrored block when tracker full of blocked records | ✅ |
| D7 | Low | Code read | Cast without reason comment (`injectionChecks.ts:57`) | ✅ |
| D8 | Low | Code read | Stale `hrReset` tolerated in `ipcSchemas.ts` | ✅ |
| D9 | Info | Code read | "Chunked" audit flush is nominal; 2a `clearKey` local-only undocumented; `architectureModel.ts` step text lacks 2a | ✅ |

### Untested behaviours (for step 3c)

1. 2a 429 and 414 carry `Access-Control-Allow-Origin` for allowed Origin
2. 2a refusal log line carries the response's `requestId`
3. Redaction masks: domain > 253, adjacent address after a match, TLD > 24 then address
4. Flood summary with > 32 buckets reports the true distinct total
5. Login 401 deep-equal (minus `requestId`) unknown vs deactivated+wrong pw, user and admin paths
6. Login invalid field types → 400 with hints
7. Login body just over / under 100 KB → 413 / pass
8. Login scanner-path variants refused
9. Lockout 429 full 6-key envelope + `Retry-After`
10. Correct-password login during soft delay succeeds within max delay + 500 ms; spread not reset
11. `applyBlock` at full cap, all blocked → behaviour per D6 decision + warning
12. `LOGIN_FAILURES_DISTRIBUTED` once per window via cluster path
13. Lockout `_writeState` on ECACHEFULL: no throw, no lock, throttled warning
14. Cluster `clearKey` across window rollover (chaos)
15. Invalid `BODY_LIMIT` env behaviour pinned / validated
16. Error body > 64 KiB via multiple `res.write` under compression

## Defects found by tests (step 3c) — fixing in 3c-fix

| ID | Sev | Proven by | Defect | Decision | Status |
|---|---|---|---|---|---|
| E1 | High | Orchestrator re-ran repro: logged 26 chars / placeholder for a 96 KiB body | Error body > 64 KiB written in several `res.write` calls is not logged in full (only the last chunk, or placeholder under compression). Breaks never-truncate. | For status ≥ 400, capture the full body with no 64 KiB cap (error bodies are server-generated); success responses still not buffered | ✅ |
| E2 | Medium | Code read (`AuthService.ts:107`) + agent probe | Lockout 429 sends no `Retry-After` header (every other 429 does) | Pass `retryAfterSec` | ✅ |
| E3 | Low | Test `bodyParser.invalidEnv.test.ts` | `bootGuard` does not validate `BODY_LIMIT`; bad value crashes with raw `RangeError`; `"0"` accepted | Add bootGuard rule: must parse and be > 0 | ✅ |

## Defects found by frontend tests (step 3e)

| ID | Severity | Proof | Problem | Status |
|---|---|---|---|---|
| E4 | Medium | Repro test: 2 failing — cells typed `object`; React threw "Objects are not valid as a React child (found: object with keys {formula, result})" | Archive Reader: a workbook re-saved in Excel (rich text / formula / error cells) crashed the tab | ✅ fixed: `toArchiveCell()` flattens cell values (depth-capped); repro promoted to `test/unit/features/archiveReader.nonscalarCells.test.tsx` + `archiveReader.toArchiveCell.test.ts` |

## Frontend QA defects (step 3d) — fixing in 3d-fix

QA verdict: no merge blockers; typecheck/lint clean; 156 files / 2186 tests; chunk-load failures reach a toast in all hooks.

| ID | Sev | Proven by | Defect | Status |
|---|---|---|---|---|
| M1 | Medium | Orchestrator: `virtual-core@3.19.17` memo deps include `getItemKey` (index.ts:1760); passed inline (`TableVirtualBody.tsx:68`) | Every scroll tick can rebuild measurements for all rows (O(n), not O(visible)) — hurts smooth scrolling | ✅ fixed test-first (3d-fix) |
| M2 | Medium | Orchestrator: no `scrollTo`/reset in Table or pagination | Bounded scroller keeps its scroll position across page changes (row 400 of page 1 → row 400 of page 2) | ✅ fixed test-first (3d-fix) |
| L3 | Low | Code read | `data-row-enter` never removed → animation can replay when React moves a row node | ✅ fixed test-first (3d-fix) |
| L4 | Low | Code read | `measureElement(null)` skipped → detached rows stay observed | ✅ fixed test-first (3d-fix) |
| L5 | Low | Code read | Focus pin by index, not key → focus lost after data reorder | ✅ fixed test-first (3d-fix) |
| L6 | Low | Code read | Sticky header can cover the focused row when tabbing up (WCAG 2.4.11) | ✅ fixed test-first (3d-fix) — browser check pending (layout-dependent) |
| L7 | Low | Code read | `hasBoundedHeight` misses responsive `lg:max-h-*` | ✅ fixed test-first (3d-fix) |
| L8 | Low | Code read | Rows added in TanStack's post-mount range correction may animate on tall screens / hidden tabs | ✅ fixed test-first (3d-fix) — browser check pending (layout-dependent) |
| L9 | Low | Code read | Archive reader shows raw untranslated chunk-load error text | ✅ fixed test-first (3d-fix) |

15 untested behaviours listed by QA (byte-identical DOM ≤ 200 rows, no re-animation, page change while scrolled, per-scroll work, focus pin after reorder, keyboard through virtual rows, locked widths lifecycle, rAF budget reset, unmount cleanup, 5000→loading, hook-level chunk failure → toast ×4, responsive max-h, selection kept when scrolled out).

Browser-only checks for the owner: smooth fade during continuous + jump scroll; reduced motion shows rows instantly; no double scrollbars inside Card; column widths don't jump; tall monitor / hidden tab no initial animation; sticky header vs focused row; screen reader "row X of N"; dark mode no seams; Ctrl+F can't find unmounted rows (by design); exceljs/jszip chunks load only on use.

## Security re-review findings (step 4) — orchestrator re-ran proofs 2026-12-07

| ID | Severity | CWE | Where | Proof (re-run by orchestrator) | Problem | Status |
|---|---|---|---|---|---|---|
| S1 | High (CVSS 7.5) | CWE-1333 | `Backend/src/utils/logRedaction.ts` `IDENTIFIER_RE` (GID / EMP_ID / USERID branches) | `"GID"`+2000 spaces+`"x"` → 1078 ms (500→21 ms, 1000→134 ms: cubic). Agent e2e: unauthenticated POST body → 2150 ms; URL `?GID`+`%20`×4300 → 16.6 s | One unauthenticated request freezes a worker through log redaction. Predates this pass (in HEAD); new full-URL and error-body logging add more paths to it | ✅ fixed test-first: unambiguous unbounded separators (no padding bypass); orchestrator re-run 2000 → 0.2 ms, 100k → ≤0.4 ms; parity vs old regex on ~800-string corpus |
| S2 | Medium | CWE-770 / CWE-307 | `SlidingWindowCounter.ts` store full → request admitted uncounted; IPv6 keyed per /64 | `maxKeys 3` limiter: after 3 IPs fill it, new IP passes 10/10 | Rate limiting fails open when the capped store is full (≈50k IPv6 /64s, under one /48). One /48 can also rotate 65,536 buckets against one account | ✅ fixed test-first: `onStoreFull` option (auth limiters closed, generic open; known keys now counted when full); `loginIp48Limiter` 600/15 min; per-account budget 30 → max soft delay + critical alert, never a block |
| S3 | Medium | CWE-409 | `Frontend/.../archiveReader.hook.ts` ZIP path (XLSX path unproven) | 408 KB zip → 400 MB string materialised (RSS 1.6 GB) before the 200 MB cap check; declared size was known before inflating | Zip bomb can crash the admin's browser tab | ✅ fixed test-first: declared-size precheck + streaming read with abort (ZIP); 25 MB file cap + 64 MB declared-XML cap (XLSX, bomb proven 7.5 MB → 4.3 GB RSS); `Object.hasOwn` header lookup. Re-proof: 400 MB entry refused in 2 ms, no RSS growth. Residual: XLSX lying header not stream-counted (exceljs inflates internally) |
| S4 | Low | CWE-1104 | `Frontend/audit-suppressions.md` | `bun audit`: glob@7.2.3 GHSA-c6wh-w8c3-cv3g via exceljs>archiver, no register row | Missing suppression row (not reachable in browser) — already planned for step 6 | ⏳ step 6 |
| S5 | Low | CWE-778 | `AuditLogService.ts` drop-oldest | UNPROVEN | Audit noise while DB is slow can push out security rows | ✅ proven (6 failing) then fixed: oldest ordinary row dropped first; security = auth / admin-management / data-purge routes |
| S6 | Info | CWE-307 | `LoginLockoutMiddleware.ts`, `LoginFailureSpread.ts` | UNPROVEN | Soft delay doesn't serialize concurrent guesses; spraying 100k usernames can evict a target's spread entry and silence its alert | ✅ proven (5 failing) then fixed: alerted / ≥30-failure entries pinned; when all pinned, new names untracked (base delay) |

Checked clean: email masker (0 mismatches over 300k fuzz, linear), injectionChecks, parseTrustProxy/ipBucket/XFF, lockout eviction (locked/blocked entries not evictable), login enumeration, captured error bodies, body limits, IPC, prototype pollution in archive rows, frontend XSS sinks, backend dependency audit.

Open owner questions from 4-fix:
- Per-account budget and failure spread are per worker (no IPC): effective budget up to 30 × workers; alert can fire once per worker. Cluster-wide needs new primary RPCs.
- S6 pin threshold = account budget (30). Lower it?
- S3 residual: XLSX with a lying declared size isn't stream-counted (exceljs inflates internally); bounded only by the 25 MB file cap.
- S5: attacker auth-route rows are also "security", so a login flood can still push out older security rows (no worse than before).

## Docs pending (step 5)

- Backend/CLAUDE.md middleware stack: add step 2a
- `TRUST_PROXY` allowed forms; `true` refused
- Lockout: (user, IP) hard lock ≤ 15 min, soft delay, distributed-failure alert; no 423; `LOGIN_MAX_LOCKOUT_CYCLES` retired
- New env: `PRE_PARSE_RATE_LIMIT_MAX`, `PRE_PARSE_RATE_LIMIT_WINDOW_MS`, `PRE_PARSE_REFUSAL_LOG_GAP_MS`, `RATE_LIMIT_MAX_KEYS`, `LOGIN_LOCKOUT_MAX_DURATION_MS`, `LOGIN_SOFT_DELAY_BASE_MS`, `LOGIN_SOFT_DELAY_MAX_MS`, `LOGIN_FAILURE_ALERT_DISTINCT_IPS`
- `BODY_LIMIT` 100 KB + route overrides; 414 guard; IPv6 /64 keying; per-IP state caps
- Logger `isLevelEnabled`, file-state cache; Traceability `[RESPONSE @ …]` suffix; AuditLog bounded buffer
- Step 4 additions (backend): auth limiters fail closed when store is full (`onStoreFull`), generic stays open; IPv6 /48 login tier (`LOGIN_IP48` 600/15 min); per-account failure budget 30 → max soft delay + critical alert (never a block); spread-map pinning; audit buffer keeps security rows (auth / admin-management / data-purge) longest
- Frontend/Claude.md: Table virtualization (`virtualizeThreshold`, `scrollResetKey`), `loadExcelJS`; Archive Reader limits (200 MB uncompressed ZIP with streaming abort, 25 MB XLSX file, 64 MB declared XML) and `toArchiveCell` flattening
- Changelog entry covering the whole hardening pass

Docs agent: tracker vs code (code wins, docs follow code):
- A4: auth limiters cap at 100k keys (`AUTH_RATE_LIMITS.MAX_STORE_KEYS`), generic at 200k.
- Soft delay default max 3 s, configurable up to 5 s clamp (`LOGIN_SOFT_DELAY_MAX_MS`); first 3 failures free.
- Distinct-IP alert counts IP buckets (IPv6 /64), per worker.
- S3 200 MB cap counts UTF-16 chars, not bytes.

Left for step 6 (flagged by docs agent):
- Stale comments from this pass: `RateLimiterMiddleware._logRefusal` ("full store fails open") and `constants/rateLimits.ts` header — generic-only now.
- Pre-existing inline log strings (not in constants/messages): `IdempotencyMiddleware.ts:190,231`, `RateLimiterMiddleware.ts` key-cleared/flush/limit lines, `bootGuard.ts` critical/warn lines.
- Backend CLAUDE.md Testing Guide §3.5 "authRateLimiter max 10" stale (pre-existing).

Follow-up (not this pass): inline logger literals in files this pass did not touch — `CacheStore.ts`, `CacheRegistry.ts`, `CorsMiddleware.ts`, `IpFilterMiddleware.ts`, `ResponseTimeMiddleware.ts`, `config/adapters/oracle.ts`, `consoleManager.ts`, `nanoidLoader.ts`, `CryptoVault.ts`, `TeardownSequence.ts`, `audit.log.file.model.ts`, `ReadinessService.ts`, `HealthStreamHub.ts`.

## Release notes (breaking / operator action)

- `TRUST_PROXY=true` now refuses to boot in production (falls back to socket peer in dev).
- Deployed `.env` with `BODY_LIMIT=10mb` keeps 10 MB until changed to `100kb`.
- `LOGIN_MAX_LOCKOUT_CYCLES` retired; HTTP 423 no longer returned.
- Tables > 200 rows scroll inside a bounded box.
- `build:host` needs a `certs/` folder (pre-existing).

## Edge / deployment guidance (no repo change)

Put IIS ARR or a WAF in front of the API (it has no reverse proxy today), then `TRUST_PROXY=1`.
Add IIS Dynamic IP Restrictions, request filtering (`maxUrl`, `maxQueryString` ≈ 4 KB, per-route
`maxAllowedContentLength`), connection caps and header/body read timeouts; a challenge on
`/auth/login` after failures; alerts on 401 / 423→429 / 429 spikes.

## Log

- 2026-12-06 — Audits done; all proofs reproduced. Owner decisions recorded.
- 2026-12-06 — Frontend F1/F2 landed and verified.
- 2026-12-06 — Backend A1–A10, B1–B4 landed (agent hit rate limit, resumed); gate re-run by orchestrator: green.
- 2026-12-06 — Backend QA: D1–D9 + 16 untested behaviours. D2 reproduced by orchestrator. Step 3b started.
- 2026-12-06 — Step 3b: D1–D9 fixed test-first (linear @-scanner for D2, CORS+requestId on 2a/SecurityFilter refusals, uncapped suppressed buckets, own lockout store-full message, primary blocks always apply, cast removed, hrReset documented, RL_CLEAR skipped when !clusterShared, 2a in step text); gates green.
- 2026-12-06 — Orchestrator verified 3b (D2 repro now masked, gate green, tree intact). Step 3c started.
- 2026-12-06 — Step 3c (tests): QA items 1–16 closed — 9 new test files (63 tests); 4 already covered (3,4,11,13); defects escalated: D16 multi-write >64 KiB error body not logged in full (logs end chunk only / placeholder), lockout 429 lacks Retry-After header; gap: bootGuard does not validate BODY_LIMIT; gate green (98.1/95.06/97.86/98.46).
- 2026-12-06 — Orchestrator reproduced E1 (2 failing: 26 chars / placeholder vs 98304) and confirmed E2 in code. Step 3c-fix started.
- 2026-12-06 — E1–E3 fixed test-first: E1 uncapped >=400 capture (attachment marker, SSE exempt), E2 retryAfterSec on lockout 429, E3 validateBodyLimit + shared utils/parseByteLimit (blank BODY_LIMIT = default); gate green (98.11/95.07/97.86/98.47).
- 2026-12-06 — Orchestrator verified 3c-fix (E1 repro 2/2 pass, gate green). Step 3d (frontend QA) started.
- 2026-12-06 — Frontend QA done (M1 confirmed in virtual-core memo deps; M2 confirmed). Owner chose scrollResetKey for M2. Step 3d-fix started.
- 2026-12-06 — Step 3d-fix: M1, M2 (scrollResetKey in 5 consumers), L3–L9 fixed test-first; typecheck/lint/coverage/build/test:built green; L6 and L8 await owner browser check.
- 2026-12-06 — Orchestrator re-ran 3d-fix gates (same results as agent). Coverage gap traced to archiveReader.hook.ts and useLockedColumnWidths.ts; added to the untested-behaviours test step. Next: frontend untested-behaviours tests, then step 4.
- 2026-12-06 — Frontend untested-behaviours tests added (9 test files + 2 helpers, tests only): virtual Table DOM parity/keyboard/aria/loading/selection/unmount cleanup, useLockedColumnWidths + useRowEnterAnimation lifecycle, exceljs chunk failure in metrics/integrity, archiveReader throw sites; gate green (73.56/63.34/71.10/76.04); archiveReader.hook 100% lines, useLockedColumnWidths 100% lines. Defect D1 proven (archive reader: rich-text/formula/error cells crash ArchiveReaderTab), repro kept out of suite.
- 2026-12-06 — Step 3e (frontend untested-behaviour tests) done: 170 files / 2302 tests, coverage 73.64/63.65/71.13/76.11; archiveReader.hook and useLockedColumnWidths 100% lines. Test found E4 (Excel-edited workbook crashes Archive Reader); orchestrator reproduced (2 failing) and fixed with toArchiveCell. Next: step 4 security re-review.
- 2026-12-07 — Step 4 security re-review (read-only): S1 HIGH proven — IDENTIFIER_RE GID/EMP_ID/USERID branches cubic ReDoS via logged request body/URL (2000-space body = 2.1s, 4300-space URL 414 = 16.6s event-loop stall); S2-S4 medium/low (rate-limit store fail-open + /48 rotation, zip entry inflated before cap, frontend glob suppression missing). Email masker fuzz-equal to old regex (300k, 0 diffs).
- 2026-12-07 — Orchestrator re-ran S1 (1078 ms @ n=2000), S2 (10/10 pass after fill), S3 (400 MB materialised) — all reproduce. S1 predates this pass. S2/S5/S6 go to owner.
- 2026-12-07 — Owner chose: S2 fail closed + /48 tier + per-account budget; S5 protect security rows; S6 pin alerted entries. Step 4-fix started.
- 2026-12-07 — S3 fixed (frontend archiveReader.hook): declared-size pre-check + streaming char-count abort (readEntryText) for ZIP; XLSX proven bomb (104 MB sheet XML/7.5 MB file -> 4.3 GB RSS) now guarded by 25 MB file cap + 64 MB declared sheets/sharedStrings cap; Object.hasOwn header lookup; new i18n excelTooLarge x5; +9 tests; gate green 172 files/2311 tests, coverage 73.72/63.8/71.17/76.17.
- 2026-12-07 — Orchestrator verified S3: typecheck clean, lint 0 errors, 172 files / 2311 tests, coverage 73.72/63.8/71.17/76.17; zip-bomb-after proof passes. Backend 4-fix still running.
- 2026-12-07 — Backend 4-fix done (S1,S2,S5,S6): S1 IDENTIFIER_RE separators made unambiguous (2000-space GID/EMP_ID 1036/923 ms -> 0.1 ms; 100k 0.4 ms; parity-tested vs old regex); S2a onStoreFull open|closed (auth limiters closed, generic open; cluster via rl.hit reason store-full), S2b ipBucket48 + loginIp48Limiter (600/15m, IPv6 only), S2c LoginFailureSpread accountBudget 30 (max delay + critical alert, never a block); S5 audit overflow sheds ordinary rows before auth/admin/data-purge rows; S6 spread pins alerted/budget-spent entries, refuses new tracking when all pinned; typecheck+lint clean, 327 files/5494 tests, coverage 98.10/95.11/97.87/98.46.
- 2026-12-07 — Orchestrator verified backend 4-fix (gate green; S1 re-run 0.2 ms @ 2000, 0.4 ms @ 100k; padded/JSON/key=value GID forms still masked). Step 4 closed. Next: step 5 docs.
- 2026-12-07 — Step 5 docs written (agent, docs/JSDoc only): Backend/CLAUDE.md (step 2a, TRUST_PROXY, lockout model, body limits, 414, /64 + /48 keys, store caps + onStoreFull, logger/Traceability/AuditLog, redaction linear-time rule), .env.example touch-ups, Frontend/CLAUDE.md (§4.3 Table virtualisation props, §8 lazy exceljs/jszip, §5.11 Archive Reader limits + toArchiveCell), @example JSDoc on 7 functions; changelog entry is in the agent report (store is data/changelog.enc, not written); lints NOT run by agent (no shell) — orchestrator to run.
- 2026-12-07 — Orchestrator verified step 5 (BE lint/tsc 0, constants+security tests 188 pass; FE lint 0 errors, tsc clean, archive tests 54 pass). Changelog entry saved to plans/. Step 6 started.
- 2026-12-07 — FE cleanup done: dead 423 accountLocked path removed (auth.hook/Login.view/5 locale auth i18n; 429+Retry-After path kept, +body-detail test), 414 "URI Too Long" + warning severity added to httpStatus.ts (backend parity test green, no takeover), glob@7.2.3 GHSA-c6wh-w8c3-cv3g row in Frontend/audit-suppressions.md (expiry 2027-03-06); typecheck+lint clean, 172 files/2315 tests, coverage 73.73/63.81/71.22/76.17.
- 2026-12-07 — BE polish done: 414 "URI Too Long" added to HTTP_STATUS_TITLES + HTTP_STATUS.URI_TOO_LONG (SecurityFilter 414 body now carries it via getStatusTitle); stale fail-open comments fixed (RateLimiterMiddleware, rateLimits.ts); inline log strings moved to middleware/server/auth messages (Idempotency, RateLimiter, bootGuard, AuthService) + snapshot updated; CLAUDE.md §3.5 example corrected to LOGIN_USER max 5; typecheck+lint clean, 327 files/5494 tests, coverage 98.09/95.10/97.87/98.45 (within 0.05 tolerance).
- 2026-12-07 — Orchestrator verified step 6 (both gates green). Step 7 /fleet-init started.
- 2026-12-07 — Step 7 /fleet-init (doctor) done. All gate rows ✅. Nothing committed.
