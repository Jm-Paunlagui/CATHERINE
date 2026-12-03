# Frontend → Next.js best-practice architecture — tracker

**Goal:** move the Frontend from "client SPA running inside Next.js" to an idiomatic Next.js 16 App Router +
strict TypeScript architecture, within the constraints of a **static export served by IIS**.

**Branch:** `frontend-nextjs-ts` (PR #22). **Baseline:** commit `9bcd239`. On that commit:
- tsc strict 0 errors, 0 `@ts-nocheck`, eslint 0
- Vitest 81 files / 1199 tests
- `next build` ✓ (88 pages), Playwright 1890 passed

**Status legend:** ☐ todo · ◐ in progress · ☑ done · ⏸ blocked / needs decision

## ▶ RESUME HERE (updated after PR #22 merge)

**Branch** `feat/frontend-five-locales`, based on merged `origin/main` commit `6ec78e8`. Runtime routes support `en`, `it`, `es`, `fr`, and `de`. Five-locale dictionaries now cover shell/shared UI and extracted feature, Help, System Admin, and error copy. Translations are machine-drafted; native-language review and the final authored-copy audit remain open. IIS redirects old `/en-US/` and `/en-PH/` URLs to `/en/`.

**Current state:** extracted feature text has five-locale modules for auth, home, dashboard, reference/support/Help, System Admin, and errors; common shared UI copy uses the five runtime dictionaries. Latest combined focused localization run passed 245 tests; typecheck and changed-file ESLint pass. Full suite, static build/export, and exhaustive authored-copy audit have not been rerun for this worktree. Native-language review and IIS staging redirect verification remain open. Do not treat machine-drafted copy as approved or claim all static frontend text is verified.

**Earlier milestones:** B1 core, B2, B1-Z, V2, C3+C4, T-DOCS-0..5, T-HOME, T-ERR-SVC, T-HOOK-MSGS, T-HELP-ARTICLES, Backend S2, P1 phases 1 and 2, and D-2 are complete. E1's Windows prefetch blocker is fixed and verified against the built export. Phase 2 migrated public content icons; measured modern JS gzip dropped 27,546–27,751 B per target route versus a recent export baseline (exact baseline source revision unverified). See dated log below for prior gate results.

**Done (local or pushed):**
- D-1 rename (`*Middleware` → `*Service`)
- S1: sign-out clears request cache + CSRF token; cross-tab sign-out
- A1+A2: no global CSR bailout, hydration-safe providers, theme boot script, non-blocking CSRF + boot guard, server-only dictionaries
- E2E triage: stale specs fixed
- C1+C2: `error.tsx`, plain prerendered HTML, `next/font/local`
- V1: icon contrast tokens, `button-contrast` 780/780
- B1-0: foundations + route-weight baseline
- B1-DOCS, B1-HOME, B1-HELP
- B1 batch 2 + ERR-TEXT, B2, B1-Z, V2, C3+C4 (`f22a6aa`)
- T-DOCS-0..5, T-HOME, T-ERR-SVC, T-HOOK-MSGS (`f4ba452`)
- S2 backend CSRF session binding (`ac6d375`)
- T-HELP-ARTICLES, option B (owner choice): the corpus lives in static `out/<lang>/help-articles.json`, lazily fetched by HelpAssistant on first open. Only `about/help` seeds it server-side.
  - Rejected first version: layout-prop delivery added about 52/57 KB raw HTML to every route.
  - Net vs pre-change: about −10.9 KB jsGzip on every route, with HTML/RSC unchanged (±150 B). about/help gains about 47/52 KB HTML.
  - Largest CSP header: 5,613 B.
- P1 phase 2: accessible in-house menus, deferred palette registry, lazy Toastify (including fast-rejection handling), and public home/about `react-icons/fa6` migration. Existing `Frontend/out/` was preserved; final build and export checks ran in an isolated worktree.

LocaleSwitcher changes (`682f5cd`, `1c4583f`) are also pushed.

Keep `NEXT_PUBLIC_API_BASE_URL=https://example.test:2108/api/v1/` inline for validation; never copy or commit a `.env`.

**Next queue:** Review the remaining follow-ups below. E4 is complete in the local environment; publication elsewhere has not been verified.

**Managed follow-up order:** Investigate security follow-ups and deployment verification. Button/status contrast, HelpAssistant panel localization, and P1 are complete locally; B2 test stabilization is verified. The dev.59 IIS 404 and header fixes are verified, and the warning icon is approved. The owner chose to skip native German review; Integrity identity checks are deferred until tables are registered.

**Owner sign-off:** light warning icon `#8c7600` approved 2026-12-03.

**Follow-ups spawned:**
- ~~button-constant contrast (`DANGER_BUTTON` / `WARNING_BUTTON`)~~ — use contrast-solved semantic foregrounds; Chromium verifies resting and hover text at ≥4.5:1 across all built-in palettes and custom green in light/dark mode.
- ~~`--status-*-text` audit~~ — palette-generated status text now meets 4.5:1 on status fills and all five palette surfaces for every built-in palette and the tested custom palette; static light/dark defaults also pass.
- German Help corpus and HelpAssistant copy: machine-drafted and partially improved; native review skipped at owner request, so linguistic accuracy remains unverified.
- ~~HelpAssistant panel UI copy still English~~ — localized for German; en-US/en-PH behavior retained.
- ~~Optional: `csrfService.clearToken()` after login/change-password~~ ? done 2026-12-03: `AuthService.resetSessionBoundState()` clears auth cache + CSRF token after `authenticate()` and successful password change, so the first post-login mutation no longer takes the S2 403-retry path. Rejected password change keeps the token.
- P1 phase 2: accessible in-house menus, palette registry deferral, lazy Toastify, and the public content-route FontAwesome → react-icons migration are complete. Toastify is loaded on first notification; first toast stays queued and visible. The fast-reject `toast.promise` window is closed.
- Axios first-use loading is implemented and measured below; the owner-approved `1.0.0-dev.57` changelog entry is published locally.
- Integrity row identity: user reports no tables registered in the current deployment, so deployed row identity is not applicable today. Verify primary-key projections, uniqueness and numeric precision before registering tables; no shared Table change is justified yet.
- ~~datapurge authorise raw Axios message~~ — uses the structured server error and request ID; network failures no longer claim the password was wrong.

**Rules carried over:**
- Every subagent prompt starts by invoking `Frontend:caveman`.
- Security contract §2a/§2b: never weaken `test/security` or `test/chaos`.
- I verify every unit myself before committing.
- Playwright reuses running servers, so kill :5173/:5174 before comparisons.

### B1 batch 2 — complete and pushed (`f22a6aa`)

| Unit | Worktree branch | Unit commit | Verified result |
|---|---|---|---|
| B1-CHLOG | `wip/b1-chlog` | `339a799` | Focused shell/parity/route/hydration tests 71/71; lint, typecheck, build (88 pages), `test:built` 15/15 pass. Signed-out controls absent from rendered body; feature text appears only in RSC script props; no hidden stream segment. |
| B1-AUTH | `wip/b1-auth` | `c7e1968` | Focused + related regressions 81/81; lint, build (88 pages), typecheck pass. Logo verified at (8,8) in 1280×800 browser view. |
| B1-ERR-ART | `wip/b1-err-art` | `de773c8` | Error view/security/app tests 398/398; `test:built` 15/15; lint, typecheck, build (88 pages); all eight routes pass +15% byte gate (maximum +4.34%); built-export Playwright 9/9. Merged with batch at `53449b8`. |

### B1-ERR-TEXT — complete and pushed (`f22a6aa`)

Unit commit `49e38d1`, merged as `4747928` and included in pushed commit `f22a6aa`. All eight localized error routes and global 404 now receive dictionary copy, CTA, caption, and server-rendered art. Error view/security/app suite 409/409; typecheck, changed-file ESLint, build (88 pages; largest CSP header 5613 B), `test:built` 15/15, and export Playwright 9/9 pass. Whole-repo `bun run lint` fails on generated `Frontend/dist/` assets; changed-file lint is clean.


### B2 — complete and pushed (`f22a6aa`)

Added static protected-boundary checks for all nine protected pages and built-export sentinels that must occur in client JS but not in any exported HTML/RSC `.txt`. Requires all 27 protected locale/route output directories; existing loading-screen and per-user-data assertions remain.

Validation: protected-boundary unit tests 13/13; build and `test:built` 16/16 pass; `git diff --check` clean.

### B1-Z — complete and pushed (`f22a6aa`)

Added public server-content sentinel checks, German heading and visible-HTML checks, plus de hydration coverage for all five docs pages and eight error routes. All seven public sentinels were unique across `Frontend/src`.

Validation: built server-content tests 27/27; `test:built` 43/43; export Playwright 20/20; build (88 pages); `git diff --check` clean.

Route-weight after-table and before/after deltas are in [b1-route-weight.md](b1-route-weight.md). Exact `"use client"` directives in `.tsx`: 38 at baseline, 43 after B1-0, 37 after B1 core.

## 0. Hard constraints (do not plan around them, plan within them)

`output: "export"` + IIS means:
- No Next middleware/proxy, Server Actions, route handlers, ISR, `next/image` optimisation, `headers()`/`cookies()`.
- Server Components run **at build time only**. They can render static content but never per-user data.
- Auth is an HTTP-only cookie read by the Express API. Protected data is always fetched in the browser.
- CSP is `script-src 'self'` + per-page hashes from `build/verify-export.ts`. Every page change must keep the
  hash step green, with no `'unsafe-inline'`.
- Runtime locales are `en`, `it`, `es`, `fr`, `de` under `/<locale>/<path>/`, with IIS negotiation and legacy-English redirects in `public/Web.config`.

"Best practice" below = static-export best practice.

## 1. Current state (evidence, 2026-11-29)

| Area | Today | Evidence |
|---|---|---|
| Rendering | Every page prerenders **only the LoadingScreen**. 0 chars of page text in `out/de/about/help/index.html`. | `src/app/providers/AppProviders.tsx:138` wraps the whole app in `<Suspense>`, because `NextNavigationProvider` (`src/lib/navigation/adapter.tsx:11`) calls `useSearchParams` → CSR bailout for everything |
| Client boundary | 31 of 238 `.tsx` files are `"use client"`, but everything under `AppProviders` is client anyway | — |
| Render-time browser APIs | `ThemeContext` reads `matchMedia`/localStorage during render; `LayoutContext` reads localStorage | `ThemeContext.tsx:22`, `LayoutContext.tsx:34` — only safe because they sit under the bailout |
| Boot gate | `CsrfGate` blocks rendering until the CSRF token resolves | `AppProviders.tsx` |
| Loading/error | Hand-rolled `ErrorBoundary` + `Suspense` in `AppShell`; no `loading.tsx` / `error.tsx` | `find src/app -name 'loading.tsx' -o -name 'error.tsx'` → 0 |
| Navigation | Locale-aware shim; `Link` wraps `next/link` with native prefetch; hooks use the Next adapter | `src/lib/navigation/*` |
| Fonts | 2 CSS `@font-face` rules in `src/assets/styles/index.css` | no `next/font` usage |
| Typed hrefs | `typedRoutes` on; locale-free app paths derive from generated `AppRoutes` | `next.config.ts`, `src/lib/navigation/types.ts` |
| Naming | `AuthMiddleware`, `CsrfMiddleware` classes (in Next "middleware" means the proxy file) | 55 files reference them |
| Dictionaries | all 3 dictionaries statically imported into the client bundle | `src/i18n/dictionaries/index.ts` |

## 2. Decisions

| ID | Decision | Recommendation | Status |
|---|---|---|---|
| D1 | Navigation: keep the `@/lib/navigation` shim, or switch app code to `next/link` + `next/navigation` with a locale helper (tests mock `next/navigation`)? | **Keep the shim, but make it thin.** `Link` wraps `next/link` (native prefetch and scroll, drop the hand-rolled prefetch). Hooks wrap `next/navigation`. The memory adapter stays for tests. You get idiomatic behaviour without touching 55+ call sites. | ☑ approved 2026-11-29 |
| D2 | Which routes render real HTML at build time? | **Public routes:** `home`, `about/*` (getting-started, database-connection, mira-orm, money, cors-setup, help, changelog-public shell), error pages, `auth` (form shell). **Protected routes** (`(authenticated)`, `(admin)`, `(super-admin)`) stay client-rendered behind `ProtectedRoute`. | ☑ approved 2026-11-29 |
| D3 | CSRF boot gate | **Stop blocking render.** The token initialises in the background and mutations await `ensureTokenReady()` (already the fallback since `5ab8cd4`). The 429/outage redirect stays, triggered by the init result instead of by withholding the tree. | ☑ approved 2026-11-29 |
| D4 | Theme without a flash once HTML is real | A pre-paint theme script would need a CSP hash. `verify-export` already hashes all inline scripts, so a tiny inline `data-theme` script in `[lang]/layout.tsx` is allowed and gets hashed automatically. **Alternative:** CSS-only `prefers-color-scheme` default, with the user's override applied after hydration (brief flash for users with an override). Recommend the hashed inline script. | ☑ approved 2026-11-29 |
| D5 | Data fetching library | Keep axios + `useRequest`. No TanStack Query in this plan. | ☑ decided (no change) |
| D6 | Rename `*Middleware` → `*Service` | `AuthService` (`src/lib/auth/AuthService.ts`) and `CsrfService` (`src/lib/security/CsrfService.ts`), plus `HttpClient` unchanged. No re-export shims; mechanical codemod. | ☑ approved 2026-11-29 |

### A1 open questions (from the A1 plan §5)

| ID | Question | Planner note | Status |
|---|---|---|---|
| A1-Q1 | Help/changelog pages have English headings today (text extraction is later). Accept revised acceptance: `lang="de"`, German title + nav, real (English) h1, search-dependent body client-rendered? | Tracker wording asked for German body text, which does not exist yet. | ☑ yes (plan default) |
| A1-Q2 | Extend the pre-paint script to also set an allow-listed `data-layout` (sidebar/top) to avoid a layout swap for users whose saved layout differs from the default? | Widens S3 slightly (still allow-listed, no echo). | ☒ no — not in plan; layout swap accepted for now |
| A1-Q3 | Allow-list `NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL` in the secret-name build check (it is a URL but matches `PASSWORD`)? | Needed or the build fails. | ☑ yes |
| A1-Q4 | Add devDependency `/jsdom` for the server-render + hydrate test harness? (Alternative: rely on the Playwright `out/` spec only.) | Harness gives fast unit-level hydration checks. | ☑ yes |

## 2a. Security contract — must hold after EVERY unit (non-regression vs the React/Vite app on `main`)

Owner rule: the React app was secure; the Next.js TS app must be **at least as secure, and stricter where Next allows**. Any unit that weakens one of these is not done.

**Keep (baseline from `main` + Frontend/CLAUDE.md §5):**
- JWT only in HTTP-only cookies; never readable by JS (CWE-287/384).
- CSRF token in memory only; auto-injected on every mutating request; single 403 retry (CWE-352). D3 must keep "no mutation without a token".
- CSP `script-src 'self'` + per-page hashes, no `'unsafe-inline'`/`'unsafe-eval'`; `object-src 'none'`, `base-uri`/`form-action 'self'`, `frame-ancestors 'none'`; correct prod `connect-src` (CWE-16/79/1021).
- Security headers from `public/Web.config`: HSTS, nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy.
- No `dangerouslySetInnerHTML` without sanitising (MermaidBlock `securityLevel: "strict"` is the only allowed use) (CWE-79).
- No stack traces / server internals rendered in production (CWE-209); no tokens/PII in logs or storage beyond the documented `user_session`/`user_display` hints (CWE-200/312).
- `returnTo` / navigation targets sanitised, same-origin only (CWE-601); IIS rewrites only to `/en|/it|/es|/fr|/de` prefixes, while retired English prefixes redirect to `/en`.
- Client route guards are UX only; every protected endpoint stays server-enforced.
- `test/security/**` and `test/chaos/**` suites stay green unchanged (weakening an assertion = regression).

**New risks this plan introduces — each unit must close its own:**
- Server rendering (A1/B1): no per-user or protected data in prerendered HTML **or RSC `.txt` payloads**; protected views stay client-only (B2 acceptance).
- Inline theme script (D4): must be static (no interpolated values), hashed by verify-export, covered by a test that fails if it changes without the hash.
- Non-blocking CSRF (D3): a test proving the first POST/PUT/PATCH/DELETE waits for the token; no mutation can leave without `x-csrf-token`.
- Server-only dictionaries (A2): `import "server-only"` so server modules can never be pulled into the client bundle by accident.

**Enhancements Next.js TS makes possible — evaluate in the listed unit:**
- `typedRoutes` (C3): compile-time-checked internal hrefs → removes a class of broken/redirect-prone links.
- Subresource Integrity for `_next/static` chunks (`experimental.sri`) — E2 checks whether it works with `output: "export"`; adopt if yes.
- `require-trusted-types-for 'script'` CSP — E2 assesses feasibility (Mermaid/react-markdown); adopt as report-only first if blockers.
- `server-only` / `client-only` guards on modules that must not cross the boundary (A1/A2).
- `poweredByHeader: false` kept; IIS must not emit `X-Powered-By`. Verified absent on the dev.59 deployment.

**Gate:** E2 compares against `main` explicitly and lists every item above as kept / improved / regressed.

## 2b. CSRF, cookies and browser storage — verified controls and required work (security review 2026-11-29)

Reviewed by `Frontend:senior-cybersecurity-engineer` against the code (Backend + Frontend). No Critical/High.

### Verified today (must stay true — regression = unit not done)

| Control | Where (code is the authority) | CWE |
|---|---|---|
| JWT access + refresh cookies are `httpOnly`, `secure` (forced when `NODE_ENV=production`), `SameSite=Strict`, `signed`, with `maxAge` | `Backend/src/services/AuthService.ts` `accessCookieOptions` / `refreshCookieOptions`, `Backend/src/controllers/AuthControllers.ts` | CWE-287/384/614/1004/1275 |
| No token in JS-reachable storage; frontend never reads/writes the JWT | grep of `src/` for `localStorage|sessionStorage` + token/jwt/csrf = none | CWE-922/312 |
| CSRF = double-submit (`csrf-csrf`): `__Host-psifi.x-csrf-token` cookie on HTTPS (`httpOnly`, `Strict`, `path=/`) + `x-csrf-token` header; enforced on POST/PUT/PATCH/DELETE | `Backend/src/middleware/security/CsrfMiddleware.ts:45-72` | CWE-352 |
| CSRF token held in memory only (`CsrfService._token`), injected by `HttpClient` on every mutating request, one retry on CSRF 403 | `src/lib/security/CsrfService.ts`, `src/lib/http/HttpClient.ts` | CWE-352 |
| Credentialed requests: Axios `withCredentials: true`, `fetch` `credentials: "include"`, SSE `withCredentials: true`; CORS on the API allow-lists exact origins (never `*`) | HttpClient.ts:87, CsrfService.ts:285/371/442, logsmanagement.api.ts:214, Backend bootGuard | CWE-942/346 |
| Browser storage holds only non-secret hints: `user_session`="1", `user_display` (name + userId, validated by `isUserDisplay` before use in headers), `session_exp`, UI prefs (`aumovio-layout`, `aumovio-personalize`, legacy `aumovio-theme`), `app_ver`, `help_assistant_hint_seen`, `app:chunk-reload-at`; session storage: `app.lastLocation`, `app.errorPage.payload` | `src/lib/auth/AuthService.ts`, `src/utils/storage.ts`, `src/utils/lastLocation.ts` | CWE-312/200/20/113 |
| Sign-out removes `user_session`, `user_display`, legacy `user`, `session_exp`, legacy `token` cookie, `app.lastLocation`; clears the in-memory auth cache | `AuthService.signout` | CWE-524/613 |
| Static prefetch (`__next*.txt`) goes to the static origin only — API cookies (different origin/port) are never attached | `@/lib/navigation` adapter + IIS | CWE-200 |

### Findings to fix (added as units)

- ☑ **S1 · Medium · CWE-524 — request cache survives sign-out.** `src/hooks/useRequest.ts:71-74` module-level `CACHE`/`IN_FLIGHT` (e.g. `admin-management/list`, staleTime 30 s) are not cleared by `AuthService.signout`, and logout is a soft navigation — on a shared browser the next user in the same tab can be served the previous user's cached responses. Pre-existing in the React app.
  Fix: export `clearRequestCache()` from useRequest; `AuthService.signout()` calls it (plus `csrfService.clearToken()` where the caller does not already); `Logout.view` finishes with a **hard** navigation to `/<locale>/auth/` so every module singleton (HttpClient, CsrfService, caches) resets. Owner `senior-react-engineer`. Tests (security): after signout, `useRequest(key)` refetches (no cached data); in-flight promise not reused across sign-out.
- ☑ **S2 · Low · CWE-352 (weak binding) — CSRF token bound to client IP.** Done in `ac6d375`: binds to sha256(fid) from the verified signed access cookie, with IP fallback pre-login (`Backend/src/utils/auth/csrfSessionBinding.ts`). `Backend/.../CsrfMiddleware.ts:47` `getSessionIdentifier = req.ip`. Users behind one NAT/proxy share the identifier. Backend unit (out of this Frontend plan; track in a Backend plan): bind to the signed refresh-cookie/session id when present, IP fallback.
- ☑ **S3 · Low · CWE-79 — D4 theme script must not echo storage.** The pre-paint script (A1) may only: read `aumovio-personalize` / `aumovio-theme` in `try/catch`, parse, take the mode, **allow-list** `light|dark|system`, resolve `system` via `matchMedia`, set `document.documentElement.dataset.theme`. No `innerHTML`, no string concatenation into markup, no other keys, no network. Test: tampered storage values (`"<img onerror>"`, `"dark\" onload=\""`, non-JSON) leave `data-theme` as `light|dark` only.

### Requirements per new unit (Next.js-specific)

- **A1 / D3 non-blocking CSRF:** prove with tests — (a) the first POST/PUT/PATCH/DELETE after boot waits for `ensureTokenReady()` and carries `x-csrf-token`; (b) concurrent first mutations share one token fetch; (c) a mutation while init failed does not go out tokenless (it errors or retries the init — never sends without the header); (d) login POST is covered (login is a mutation).
- **A1 / D4:** S3 above; verify-export hashes the script on every page (test asserts its sha256 in each `<location>`).
- **A1 / B1 / B2 prerender:** prerendered HTML and RSC `.txt` are public static files — they must contain **no** per-user data, no auth state, no protected-route content. Rendering must not depend on cookies or storage during prerender (they do not exist at build time). Test greps `out/` for protected-only strings and for `user_display`-shaped data.
- **A2:** `import "server-only"` on dictionary/metadata server modules; no secret ever in `NEXT_PUBLIC_*` (CI check: fail build if a `NEXT_PUBLIC_*` name matches `/SECRET|TOKEN|KEY|PASSWORD/i`).
- **C4 (next/link):** `next/link` prefetch stays same-origin static; no `href` built from storage or query without `sanitizeReturnTo`.
- **Cross-tab sign-out (enhancement, add to S1):** listen for the `storage` event on `user_session` removal → clear in-memory auth/CSRF/request caches and hard-navigate to `/<locale>/auth/` in the other tabs (React app did not have this — improvement).

### Enhancements evaluated for Next.js TS (E2 decides adopt / reject with evidence)

- **Trusted Types** — do not enforce yet; Mermaid and the Next runtime need compatibility testing. Consider report-only once reporting is available.
- **SRI** for `_next/static` chunks — separate trial. Current export emits no `integrity` attributes; verify static-export and runtime-loaded chunk behavior.
- **COOP/CORP `same-origin`** — candidate follow-up. Review found no current OAuth popup flow; verify deployments before changing IIS headers.
- **`upgrade-insecure-requests`** — candidate for HTTPS deployments only; preserve HTTP test builds.
- **Protected-route `Cache-Control: no-store`** — separate follow-up. IIS `DisableCache` is not `no-store`; verify protected HTML and back/forward behavior after sign-out before choosing header or session recheck.

## 3. Work units

Order follows dependencies. Units within one wave can run in parallel (disjoint files).

### Wave A — foundations (unblock rendering)

- ☑ **A1 · Provider chain split + no global CSR bailout** — owner `senior-nextjs-engineer-planner` → `senior-nextjs-engineer`. Depends on D2, D3, D4.
  - **Detailed plan:** [a1-server-rendering-plan.md](a1-server-rendering-plan.md) (planner, HEAD `17b989b`). Open owner decisions: A1-Q1..Q4 below.
  - Remove the app-wide `<Suspense>` bailout. `useSearchParams` moves out of `NextNavigationProvider` into a lazily-read hook. Only components that read search params sit under a local `<Suspense>`.
  - Split `AppProviders` into:
    - server-safe providers: `LocaleProvider` (dictionary passed from the server layout)
    - client-only providers that read the browser **after mount**: Theme, Layout, Csrf, Version
  - Make `ThemeContext` and `LayoutContext` hydration-safe: deterministic initial state from server-known values, browser preferences applied in an effect (or the D4 script).
  - `CsrfGate` per D3: no render blocking; keep the 429/outage routing.
  - Acceptance:
    - `out/de/about/help/index.html` contains the German page heading and body text.
    - No hydration warnings on the G2 page set (Playwright against `out/`).
    - Boot redirect to `/<locale>/service-is-currently-unavailable/` still works with the API down.
    - All existing tests green.
- ☑ **A2 · Server dictionaries** — owner `senior-nextjs-engineer`. Can run in parallel with A1 if the `LocaleProvider` prop contract is agreed first (contract: `LocaleProvider({ locale, dict })`).
  - `getDictionary` is server-only (`import "server-only"`). The layout passes the active locale's dictionary to `LocaleProvider`, so other locales are no longer bundled for the client.
  - Acceptance: the client JS for `/de/*` does not contain the en-US-only strings (grep a unique en-US phrase in `out/_next/static`).

### Wave B — Server Components for public pages (after A1)

- ☑ **B1 · Public feature views → Server Components**. Core units, T-DOCS-0..5, T-HOME, T-ERR-SVC, T-HOOK-MSGS, and T-HELP-ARTICLES (option B: static per-locale JSON plus `about/help` server seed) are complete. Details are in the B1 plan. Owner `senior-nextjs-engineer-planner` (per-feature plan) → executor(s). The client island strategy is decided per feature by the planner.
  - **Detailed plan:** [b1-server-components-plan.md](b1-server-components-plan.md) — units B1-0 → {DOCS, HOME, HELP, CHLOG, AUTH, ERR-ART} → ERR-TEXT, B2, B1-Z → T-HELP-ARTICLES. E-1..E-4 accepted.
  - Static content (home sections, `about/*` docs, help articles, error-page copy) becomes Server Components; interactive parts become small `"use client"` islands (`hook` + interactive sub-components).
  - Respect the three-layer rule (Frontend/CLAUDE.md §3): views that need a hook stay client, and the static shell moves up into a server component.
  - Acceptance:
    - Each public route's HTML has its real content.
    - The `"use client"` count drops.
    - Bundle size per public route is reported before and after.
    - Hook-object pattern tests still green.
- ☑ **B2 · Protected routes keep client rendering, cleanly** — complete and pushed (`f22a6aa`).
  - The route-group `layout.tsx` stays a server component and renders a client `ProtectedRoute`.
  - Protected views stay `"use client"`. Confirm no protected content leaks into the RSC payload (`.txt` files in `out/`).
  - Acceptance: grep the `out/**/__next*.txt` payloads of a protected route for a protected-only string → absent.
  - Validation: protected-boundary tests 13/13; build and `test:built` 16/16; `git diff --check` clean.

### Wave C — Next conventions (after A1; parallel with B)

- ☑ **C1 · Segment error boundary; no `loading.tsx`** — owner `senior-nextjs-engineer`.
  - Add `[lang]/error.tsx`. Do not add `[lang]/loading.tsx`: its streamed Suspense hid prerendered content, conflicting with visible static HTML.
  - `error.tsx` reuses `ErrorBoundary`'s fallback UI and reports to `clientLogger`.
  - Remove the `AppShell` Suspense wrapper so public pages render as plain visible HTML; retain the root error boundary for shell chrome.
  - Acceptance: a thrown render error shows `error.tsx`, "Try again" calls `reset()`, and public HTML is not hidden in a stream; tests cover both.
- ☑ **C2 · `next/font/local`** — owner `senior-nextjs-engineer`.
  - Move the AUMOVIO Screen `.ttf` files to `next/font/local` in `[lang]/layout.tsx` (with `display: "swap"` and a CSS variable), and remove the `@font-face` rules from `index.css`.
  - Acceptance: fonts preload in `<head>`, no layout shift on first paint, and CSP (`font-src 'self'`) still passes.
- ☑ **C3 · `typedRoutes`** — complete and pushed (`f22a6aa`). Depends on D1.
  - Enable `typedRoutes: true`. Type `@/lib/navigation` `to` as a locale-free route union derived from the app tree (or `Route` via the D1 outcome).
  - Fixed the failing route call sites and narrowed static navigation config. Sanitizer-validated runtime return paths have their own brand and remain supported.
  - Acceptance: typo'd href fails `tsc`, with an `expectTypeOf` test. Typecheck passes.
- ☑ **C4 · Navigation per D1** — complete and pushed (`f22a6aa`).
  - `Link` wraps `next/link`; removed hand-rolled intent prefetch and the adapter prefetch seam.
  - Native Next default includes visible static-route prefetch (intentionally replaces the old intent-only behavior); `prefetch={false}` opts out. Locale prefixing and one-shot state remain covered.
  - Focused navigation/i18n tests: 42/42; `test:built`: 43/43; export Playwright: 20/20; build: 88 pages; typecheck and changed-file ESLint clean.

### Wave S — security fixes from §2b (parallel with A; disjoint files)

- ☑ **S1** request cache + cross-tab sign-out (see §2b) — `senior-react-engineer`.
- ☑ **S3** folded into A1 (theme script rules + tamper test).
- ☑ **S2** Backend CSRF session binding — `ac6d375`.

### Wave V — accessibility findings

- ☑ **V1 · Icon-tile glyph contrast (WCAG 1.4.11, I2 ≥ 3:1)** — `senior-uiux-designer` (token proposal) → `senior-react-engineer`. Found once `e2e/button-contrast.spec.ts` tile keys were fixed (`4652d6b`; the old keys never matched, so these tests never ran). `text-success-400`/`text-warn-400` on `bg-*-400/10` ≈ 1.8–1.96:1 in light mode (39 palettes); danger 2.99:1 dark in the-divine / not-enough. 41 tests red. Do not weaken I2.
  - **Design:** [v1-icon-tile-contrast-plan.md](v1-icon-tile-contrast-plan.md) (tokens `--success-icon|--warn-icon|--danger-icon`, light static, dark runtime-solved). Executor waits for C1+C2 (both edit `index.css`). Owner approved warn-700 `#8c7600` (olive).
- ☑ **V2 · Semantic TEXT contrast (SC 1.4.3, ≥4.6:1)** — complete and pushed (`f22a6aa`). Common semantic foregrounds and grade-specific pill foregrounds are palette/theme solved; grade identity is preserved. Errored `Input` placeholders use the danger foreground.
  - **Design:** [v2-semantic-text-contrast-plan.md](v2-semantic-text-contrast-plan.md). Owner-approved starting anchors: light warn `#665600`, dark danger `#eaabb6`. Follow-ups: button-constant contrast unit, `--status-*-text` audit.
  - **Validation:** focused unit tests 173/173; browser contrast matrix 80/80; typecheck, build (88 pages), changed-file ESLint, and `git diff --check` pass.

### Wave P — performance

- ☑ **P1 · First-load JS on every route** (baseline `plans/b1-route-weight.md`). Analysis done by `senior-performance-engineer`.
  - **Real modern first-load:** ~336–366 KB gzip. `report:route-weight` also counts a 39 KB `noModule` polyfill. ~137 KB is the Next+React floor.
  - **Fixes:**

    | Fix | Change | Expected saving |
    |---|---|---|
    | 1 | FontAwesome out of shell: dead `EMAIL_NOT_SET` re-export in `pre-set-styles.ts`, Sidebar FA branch, Banner fallback → heroicon | −29.5 KB auth/logout/error routes |
    | 2 | `next/dynamic` Personalize/Profile modals | ~8 KB |
    | 3 | Lazy HelpAssistant panel, launcher stays prerendered | ~6–8 KB |
    | 4 | route-weight `jsGzipModern` column excluding `noModule` | report only |

  - **Phase 1 target:** auth/logout/error ≤ 330 KB (tool), home/docs ≤ 360 KB (tool).
  - **Phase 2 (follow-ups):** accessible in-house menus replaced Headless UI and removed its dependency; palette registry, Toastify, and public content icons are deferred/replaced as measured below. Axios first-use loading is implemented and measured below.
  - **Acceptance:** identical jsGzip across locales, dashboard not growing, no new application inline scripts, CSP header ≤ 8 KB. Owner accepted generated, CSP-hashed RSC data scripts as an exception to the original literal inline-script criterion.
  - T-HELP-ARTICLES already removed `help.data` (−10.9 KB net).
  - **Phase 1 done:** fixes 1–4 landed. Saved: auth/logout/error routes −42 KB; other routes ~−13 KB.
  - **Phase 2 completed items:** accessible in-house profile menus replaced Headless UI in both layout headers, including keyboard navigation, Escape/outside close, and focus handling; unused dependency removed. Palette registry now loads on demand; saved palette applies after hydration while mode/transparency apply immediately, and stale loads cannot override newer choices. The Toastify API and container load only after the first notification; Toastify's event queue preserves that first toast while the chunk mounts. `toast.promise` now observes fast rejections before the chunk loads while returning the original promise. Public home/about content icons migrated from FontAwesome to named `react-icons/fa6` exports without changing page/client boundaries or adding dependencies. Built-export guards confirm palette and ToastContainer sentinels are absent from initial page output.

    The existing export (Dec 2, 09:28 +08) was used as the before baseline; timestamps align, but its exact source revision is unverified. After-build verification ran in an isolated worktree, preserving the existing `Frontend/out/`. `jsGzipModern` reductions: home 274,441 → 246,895 B (−27,546); getting-started, database-connection, and mira-orm 266,630 → 239,005 B each (−27,625); money and cors-setup 265,695 → 237,944 B each (−27,751). JavaScript weights match across en-US, en-PH, and de. No measured non-target route increased (help/changelog −299 B; auth/logout/error pages −30 B; dashboard −299 B). Build: 88 pages, largest CSP header 5,721 B; built-export tests 76/76; Chromium export tests 36/36.

    Axios first-use loading is now implemented with the approved 5,000 ms cold-load cap. `HttpClient.getAxios()` shares concurrent loads and installs interceptors once; load failures and timeouts reject and leave later retries possible. Request cancellation, readiness outage reporting/recovery, the 429 Retry-After fallback, and the standalone unauthenticated security demo are preserved; both lazy loaders enforce the same cap. Final isolated validation (the existing `Frontend/out/` and `.next/` were untouched): typecheck and production build passed (88 pages; max CSP header 5,667 B), full unit suite 1,580/1,580, built-export tests 77/77, Chromium export tests 36/36, and changed-file ESLint. The built-output guard confirms Axios is present in lazy chunks but absent from first-load script/preload assets across locale pages and both global 404 outputs. Relative to the prior isolated phase-2 export, measured `jsGzipModern` on en-US routes: home 246,895 → 228,624 B (−18,271); getting-started, database-connection, and mira-orm 239,005 → 220,801 B each (−18,204); money and cors-setup 237,944 → 219,740 B each (−18,204). The `1.0.0-dev.57` changelog entry is published locally.

    | Route (en-US) | jsGzip before → after (tool) | jsGzipModern |
    |---|--:|--:|
    | auth | 375,322 → 333,046 | 293,085 |
    | home | 376,234 → 363,053 | 323,092 |
    | dashboard | 372,814 → 359,632 | 319,671 |

    Phase-1 measurements: locales identical; CSP header 5,613 B. Auth/logout/error landed ~3 KB over the 330 KB tool target; the noModule-excluded number was 293 KB. Escape was inert during the brief Help panel chunk load.

    **Source verification before later follow-ups:** isolated clean `3aed52d` baseline and a second build with the six local production edits then present, checked by file hash before and after the build. Tool `jsGzip` budgets pass for every listed route: auth 266,155 B, logout 257,550 B, error routes 272,063 B; home 268,638 B and docs at most 315,076 B. All 19 measured route weights are identical across the three locales. Dashboard falls 292,535 → 292,531 B versus the clean build. CSP max is 5,667 B; built-export tests 77/77 pass. Application inline-script hashes are unchanged for all 57 route/locale pairs; Next generated one additional RSC inline script on `about/mira-orm` and `login-timeout` in each locale. The owner accepted these generated scripts as an exception. These route weights were not remeasured after subsequent follow-ups.

### Wave D — naming & hygiene (anytime; codemod, conflicts with everything → run alone)

- ☑ **D-1 · Rename `AuthMiddleware` → `AuthService`, `CsrfMiddleware` → `CsrfService`** — owner `senior-react-engineer`. Depends on D6.
  - File + class + import rename across 55 files. Update CLAUDE.md, the fleet profile and the docs.
- ☑ **D-2 · Prettier pass** — owner: orchestrator, mechanical.
  - `main` was not Prettier-clean (94/375), so the whole of src/test/e2e was formatted: 166 files, no logic change. Use `--end-of-line auto`; `core.autocrlf` otherwise flags every file.
  - The contrast guard now reads `aria-hidden` from the whole opening tag, because Prettier splits attributes across lines.

### Wave E — gates (last)

- ☑ **E1 · App Router QA** (`senior-nextjs-qa-engineer`) against `out/`:
  - hydration
  - real HTML on public routes
  - no protected-data leak
  - loading/error segments
  - fonts, prefetch, locale switch
  - Windows export had nested RSC segment filenames while the browser requested flat URLs. The post-build verifier now renames them without duplicating payloads; Chromium received HTTP 200 on the exact prefetch URL. Low-priority follow-ups: ~~stale-chunk retry~~ (2026-12-03: error-boundary-caught `ChunkLoadError` now triggers the same reload-once guard as `window` errors) and ~~noindex on protected shells~~ (2026-12-03: `PROTECTED_ROUTES` added to `NOINDEX_ROUTES`; built output verified).
- ☑ **E2 · Security review** (`code-reviewer-cwe-cve`):
  - the inline theme script + CSP hash
  - RSC payload leakage
  - the boot-gate change (CSRF before mutation)
  - also resume the not-reached items from the 2026-11-29 G1 report (handover file)
  - Review found no §2a regressions or Critical/High/Medium findings. Low follow-ups: ~~Markdown link validation~~ (2026-12-03: DevDocs links reject protocol-relative `//host`, CWE-601), protected-route cache behavior (`no-store` needs IIS config + deployment verification), IIS response header (deployment), and the dev-only dependency advisory (not investigated). Type-cast sweep remains separate.
- ☑ **E3 · Tests** (`senior-test-engineer`):
  - Playwright suite against the **built `out/`**, not `next dev`: hydration-clean, public-route content, 404, locale switch, root redirect, boot redirect keeps the locale.
  - Built-output assertions (routes × locales, `lang`, canonical/hreflang, noindex).
  - Per Frontend test 6-matrix: unit / integration / performance / chaos / security / reliability.
  - Built export: Chromium 35/35; `test:built` 72/72. Six-category Vitest run: 1810/1811; the unchanged `/bad-request` route-table case timed out in the full run and passed in the isolated 53/53 suite rerun. No assertion weakened. Dev Playwright was not rerun.
- ☑ **E4 · Docs** (`senior-code-documentation-engineer`): Frontend/CLAUDE.md §0 (Server vs Client rules, segment conventions, fonts, typedRoutes, renamed services), changelog entry, version bump decision.
  - §0 updated; `1.0.0-dev.57` approved and package version pushed in `4e87b31`.
  - Published **Next.js Migration, Localization & Security** (`feat`) through the local authenticated Version History flow. Its eight change groups cover the migration, localization, accessibility, performance, security, export fixes, and tests since `dev.56`. The entry and version badge persisted after reload.
  - The local encrypted changelog store changed; publication in any other environment has not been verified. Do not run the seed script because it overwrites the store.

## 4. Dependency graph

```
D1 ─┐                 ┌─ C3
D2 ─┼─ A1 ──┬─ B1 ─┐  ├─ C4
D3 ─┤       ├─ B2 ─┼──┤
D4 ─┘       ├─ C1 ─┤  └─ (C2 any time after A1)
A2 (contract)┘     └─ E1, E2, E3 → E4
D6 ─ D-1 (run alone, before or after waves; not concurrently)
```

## 5. Definition of done

- Public routes ship real HTML. `"use client"` lives only on interactive leaves and protected views.
- `loading.tsx` / `error.tsx` conventions are in place; `next/font`, `typedRoutes` on.
- No `*Middleware` naming in `src/lib`.
- tsc strict 0, eslint 0, Vitest green, `bun run build` ✓, Playwright green **against `out/`**, 0 hydration warnings.
- Security + QA gates have no open High/Medium findings. Frontend/CLAUDE.md and this tracker are updated.

## 6. Carried-over open items (not in this plan's scope; tracked in `plans/handover-2026-11-29-frontend-nextjs-ts.md`)

- German text native review skipped at owner request; copy remains unverified by a native speaker.
- IIS deployment (`dev.58`, HTTPS, user-approved read-only checks 2026-12-03) — **not fully verified; open.**
  - Passed: HEAD locale-root redirects (de/en-PH/en-US) 302; canonical locale redirects 301; legacy German redirect preserves the query string; `/de/home/`, `/de/auth/`, `/de/system/data-integrity/` 200. Home CSP `script-src` uses SHA-256 hashes without `unsafe-inline`/`unsafe-eval`. Every inline-script SHA-256 is present in its CSP: `/de/home/` (78), `/en-US/auth/` (11), branded 404 (18). Static script 200 with `public, max-age=31536000, immutable`. HSTS, `nosniff`, `X-Frame-Options` and Referrer-Policy present.
  - Failed on deployment: GET/HEAD of a nonexistent locale route and GET of a nonexistent `.js` return **200** with the "Page not found" HTML (soft 404). Protected shell GET has `no-cache`, not `no-store`. `X-Powered-By: ASP.NET` is present.
  - Fix shipped in `dev.59`: `Frontend/public/Web.config` switches `httpErrors` from `ExecuteURL` to `File` mode and removes `X-Powered-By`. Verified on deployed IIS: nonexistent locale route and `.js` return 404 with branded HTML; `/404.html` itself is 200; `X-Powered-By` absent. All 18 inline scripts on the branded 404 are covered by CSP hashes. Protected shell still returns `no-cache`, not `no-store`.
  - Authenticated browser check with disposable account: after logout, `user_session` was absent; Back reached the unauthorized page with no dashboard visible at the first observation or after five seconds. This is one browser and dashboard flow, not proof for every browser, protected page, or back-forward-cache scenario.
  - Still unverified or undecided: protected-route `no-store`, COOP/CORP, `upgrade-insecure-requests`, SRI, Trusted Types.
- ~~Feature-page text extraction to five-locale modules~~ — feature and Help registries now select all five locales; System Admin modules were added and joined to the parity gate. Final authored inline-copy audit and native-language review remain open.
- Integrity row identity: no tables registered in the current deployment (user report); the missing-`id` issue cannot be reproduced there. Verify primary-key projections, uniqueness and numeric precision before registering tables or changing shared Table behavior.
- ~~Data-purge authorise raw error message~~ — structured server message and request ID now displayed; failed verification uses neutral input feedback.
- ~~Stale `.jsx` paths in Backend docs~~ — done 2026-12-02 (migration-residue sweep)
- ~~Frontend version bump~~ — `1.0.0-dev.57` approved and pushed.
- Vitest flakes: ~~`/bad-request` route-table timeout~~ — root cause found 2026-12-03: `AppRouter` loads every page lazily via `import.meta.glob`, so the first error-route test paid the cold transform of shared error-screen modules inside `findBy`'s 1 s window (1015/1100/1200 ms vs ~330 ms for later routes). The error-screen describe now preloads those page loaders in `beforeAll`. Fix verified locally; watch future full runs. `errorPageServerStatus.matrix` B2 now waits separately for lazy page mount and the retry-delayed probe; six cold runs and shuffled matrix/route suite passed. Root cause was not conclusively established.
- ~~Migration residue: feature comments, `architectureModel.ts` / `runtimeModel.ts` paths and stack metadata, `CryptoVault.ts`, `helpTelemetry.ts`, `Frontend/.env.example`.~~ Done 2026-12-02; architecture/runtime model source paths resolve (187 + 86 refs).
- ~~Dev-doc verification claims: Personalize/changelog/data-management test inventories and ErrorBoundary dev output.~~ Corrected 2026-12-02.

## 7. Log

| Date | Change |
|---|---|
| 2026-11-29 | Tracker created from the architecture review (baseline `9bcd239`). |
| 2026-11-29 | D1–D4, D6 approved by owner. Security contract §2a added (must match or beat the React app). Started: D-1 rename (alone) + A1 planner (read-only). A2 folded into A1 (both edit `[lang]/layout.tsx`). |
| 2026-11-29 | D-1 done: AuthMiddleware→AuthService, CsrfMiddleware→CsrfService (57 files; normalized diff proves identifiers only). |
| 2026-11-29 | Security review (§2b): no Critical/High; S1 (Medium, CWE-524 request cache survives sign-out), S2 (Low, backend CSRF IP binding), S3 (Low, theme-script rules) added; per-unit CSRF/storage/prerender requirements + enhancements list. |
| 2026-11-29 | S1 done: clearRequestCache + epoch guard (late in-flight responses never cached after signout), signout clears CSRF token, logout hard-navigates, cross-tab sign-out listener. Follow-up for A1: move BARE_ROUTES/isBareRoute out of AppShell into a pure config module (lib must not import components). |
| 2026-11-29 | A1+A2 plan delivered (plans/a1-server-rendering-plan.md): no top-level Suspense, useSyncExternalStore-based hydration-safe providers, CsrfGate replaced by CsrfBootRedirect + boot-ordering guard in isAuth, static hashed theme script, server-only dictionaries, BARE_ROUTES to src/config/routes.ts. Awaiting A1-Q1..Q4. |
| 2026-11-29 | Owner: "stick to the plan" → A1-Q1 yes, Q2 no, Q3 yes, Q4 yes. A1 executor dispatched (runs alone). |
| 2026-11-29 | A1+A2 done (executor): provider split, no global CSR bailout, hydration-safe Theme/Layout/Version stores, non-blocking CSRF (`CsrfBootRedirect` + `isAuth` boot guard), static hashed theme script, server-only dictionaries, `NEXT_PUBLIC_*` secret-name guard, built-output tests (`bun run test:built`) and `out/` hydration e2e (`bun run test:e2e:out`). Open: `e2e/server-lock-redirect.spec.ts` is timing-coupled to the old CsrfGate mount time (needs a settle step); 4 `e2e/smart-home.spec.ts` failures pre-exist on `17b989b`. |
| 2026-11-30 | A1 committed (46b4749). E2E triage (4652d6b): 4 smart-home + server-lock specs were stale since e19483d/a689304 (fail at 9bcd239 too) — fixed, not weakened; button-contrast tile keys fixed → 41 real contrast failures → V1. Full dev suite: 1932 passed / 41 failed (V1). Started B1 planner, C1+C2 executor, V1 designer. C3+C4 queued after B1. |
| 2026-11-30 | V1 design delivered (plans/v1-icon-tile-contrast-plan.md). V2 (text contrast 4.5:1) added from V1 findings. |
| 2026-11-30 | C1+C2 done: [lang]/error.tsx (shared ErrorFallback, reset(), CWE-209 kept); NO loading.tsx (it hid prerendered content behind a streamed Suspense) and AppShell Suspense removed — public pages are now plain visible HTML (0 hidden stream segments; A1 had text present but hidden until JS). next/font/local (400/700), @font-face removed. Gap: 404.html has no font preload (Next limitation; loads via CSS). |
| 2026-11-30 | B1+B2 plan delivered (plans/b1-server-components-plan.md, 534 lines). E-1 (metrics replace "use client count drops"), E-2, E-3, E-4 accepted per plan. |
| 2026-11-30 | V1 done: --success|warn|danger-icon (light static, dark runtime-solved), ICON_TILE_TONE shared map (e2e now measures production classes), phase-2 glyph sweep, CLAUDE.md §2 fixed. E7 min ratios ≥ 3.21. button-contrast spec 780/780. Warn-700 look sign-off still open. |
| 2026-11-30 | B1-0 done: 5 shared leaves "use client", i18n/server.ts routeLocale, format.ts, async pages in test AppRouter, boundary security test, CLAUDE.md conventions. Baseline (plans/b1-route-weight.md): ~380-410 KB gzip first-load JS on every public route → add P1 perf unit after B1. |
| 2026-11-30 | V2 design delivered (plans/v2-semantic-text-contrast-plan.md): ~70 text sites incl. every form error; --{success,warn,danger}-foreground ≥4.6:1, dark runtime-solved. |
| 2026-11-30 | B1 batch 1 merged: DOCS (3c688ed), HOME (fe3244b), HELP (a58da5b). Gate: 108 files / 1482 tests, build ✓, 0 hidden streams. Note: DocsPage barrel pulls useScrollSpy into server graph → direct imports; largest CSP header 1451 → 5123 B (RSC payload hashes), watch vs 8 KB. |
| 2026-11-30 | B1 batch 2 (CHLOG, AUTH, ERR-ART) dispatched in worktrees at cd3d353; all three hit the 5-hour usage limit before any edit (worktrees clean). Resumed 04:11 after reset. Next after merge: ERR-TEXT, B2, B1-Z, then V2, C3+C4, P1, gates E1–E4. |
| 2026-11-30 | PAUSED for the day. Batch 2 WIP committed in worktrees and pushed as wip/b1-chlog, wip/b1-auth, wip/b1-err-art (unverified). Resume section at top of this file. |
| 2026-11-30 | Batch 2 resume notes saved: plans/b1-wip/ (UNRUN, UNTESTED scripts — read before running with `python3 -I` from Frontend/: chlog-components-text.py adds `text` props to ChangelogForm/DateJourneyNav/DateJourneyPanel/ReleaseControl; err-art-rewire.py wires `art?: ErrorArt` into ClientErrorResponses pages) + ERR-ART byte-gate baseline JSON. State: CHLOG tsc fails until components take `text`; ERR-ART tsc fails until rewire (ClientErrorResponses 4145→1125 lines, references moved art); AUTH code done, untested. |
| 2026-12-01 | B1 batch 2 complete and locally merged (`53449b8`): CHLOG `339a799`, AUTH `c7e1968`, ERR-ART `de773c8`. Per-unit tests/build/typecheck/lint passed; ERR-ART byte gate max +4.34% and export E2E 9/9. Not pushed. Next: ERR-TEXT, B2, B1-Z. |
| 2026-12-01 | B1-ERR-TEXT complete and locally merged (`4747928`, unit `49e38d1`): dictionary copy/CTA/caption wired through eight routes and global 404. Error view/security/app 409/409, build, test:built 15/15, export E2E 9/9; targeted ESLint clean. Whole-repo lint fails on generated `Frontend/dist/` assets. Next: B2, B1-Z. |
| 2026-12-01 | B2 and B1-Z complete and pushed. V2 semantic text contrast complete: common + grade-specific foregrounds preserve pill grades; owner approved `#665600` light warn and `#eaabb6` dark danger anchors. Fixed errored Input placeholder contrast and corrected browser sampling to use unoccupied padding. Focused unit 173/173, browser matrix 80/80, typecheck/build/lint/diff checks pass (`f22a6aa`). |
| 2026-12-01 | C3+C4 complete and pushed (`f22a6aa`): generated-route-derived `AppPath`, `typedRoutes`, and `next/link` wrapper with native prefetch; safe sanitized return paths retain support. Focused navigation/i18n 42/42, typecheck, changed-file ESLint, build (88 pages), `test:built` 43/43, and export Playwright 20/20 pass. Next: T-HELP-ARTICLES, P1, E1–E4. |
| 2026-12-01 | Pushed `f4ba452`: T-DOCS-0..5, T-HOME, T-ERR-SVC, and T-HOOK-MSGS complete. T-HELP-ARTICLES is approved with its pre-change tests and three-locale route weights captured; implementation remains pending. |
| 2026-12-01 | S2 committed (`ac6d375`); Backend `test:security` 856/856 passes. i18n-shell test fixed for the Select-based picker (`2d204ca`). T-HELP-ARTICLES is done with option B (static `/<lang>/help-articles.json`, lazy fetch, `about/help` seed); the layout-prop version was rejected for adding ~52 KB of HTML per route. Frontend 1784/1784; `test:built` 55/55; build 88 pages; CSP header 5,613 B. P1 analysis is done (phase 1 fixes 1–4). |
| 2026-12-01 | D-2 done: Prettier applied to 166 Frontend files (src/test/e2e). The contrast guard's `aria-hidden` exemption is now tag-scoped, and an unused import was removed. Frontend 1785/1785; `test:built` 55/55; build, typecheck and lint pass. Next: gates E1–E4. |
| 2026-12-02 | E1–E3 verified: fixed 86 nested Windows RSC filenames in the export; Chromium 35/35 with HTTP 200 on the prefetch request; built-output 72/72. Build, types and changed-file lint/format pass. Full Vitest 1810/1811, route-table rerun 53/53. E4 docs and draft ready; release decision remains open. |
| 2026-12-02 | P1 phase 2 complete for menus, palette, Toastify, and public content icons. Fast `toast.promise` rejection regression covered; full unit suite after toast fix, before icon migration: 1569/1569. Icon-change typecheck/lint and shared-boundary tests 25/25 pass; isolated build 88 pages (CSP max 5,721 B), built tests 76/76, Chromium export tests 36/36. Target modern JS gzip down 27.5–27.8 KB per route across all locales. Baseline export timestamp is recent but exact source revision unverified. Axios first-use loading and E4 release publication remain owner-gated. |
| 2026-12-02 | Axios first-use loading completed after approval: 5-second cap on both lazy loaders, shared pending load, one interceptor setup, cancellation and retry behavior preserved; security-demo Axios is lazy. Isolated typecheck/build (88 pages; CSP max 5,667 B), full unit 1,580/1,580, built-export 77/77, Chromium 36/36, and changed-file ESLint pass. Built guard excludes Axios from locale/404 first-load assets. Measured jsGzipModern savings: home −18,271 B; docs target routes −18,204 B each. E4 release publication remains owner-gated. |
| 2026-12-02 | Axios optimization pushed as `e0249e2`. Owner approved `1.0.0-dev.57` and changelog publication; package version updated and release copy drafted. Publication awaits an authenticated SUPER_ADMIN Version History session; the available local browser is signed out. |
| 2026-12-02 | Published and expanded the `1.0.0-dev.57` changelog entry in the local Version History after reviewing changes since `dev.56`; verified the entry and version after reload. |
| 2026-12-02 | Migration-residue sweep: CORS Setup + Getting Started rewritten for Next.js (`allowedDevOrigins`, `NEXT_PUBLIC_*`, Next banner); docs pages cite `.ts` backend paths + `@paunlagui/mira`; ~98 `src`/test-helper comments de-Vited; Backend dev-docs + CLAUDE.md ~660 path fixes; 5 type escapes removed (generic `Select` with discriminated `onChange`). Test setup shims jsdom `Storage`/`localStorage`/`sessionStorage` under Node ≥25 (native webstorage shadowed jsdom → 30 failures). tsc/eslint/prettier clean; Frontend 1828/1830 (2 pre-existing order flakes); Backend tsc + dev-docs 75/75. |
| 2026-12-02 | Data Purge authorization now preserves structured API errors and request IDs; network errors no longer incorrectly identify the password as wrong. Focused tests 2/2, frontend typecheck and changed-file ESLint pass. |
| 2026-12-02 | Integrity identity planning: backend already emits numeric IDs, but the template registry is empty and numeric conversion may lose precision. Actual deployed primary-key projections must be checked before implementation; no tests run for this assessment. |
| 2026-12-02 | Published local `1.0.0-dev.58` changelog covering migration cleanup and Data Purge feedback; aligned the frontend package version. IIS changelog publication remains unverified. |
| 2026-12-03 | Status text contrast: fixed palette-derived status text on elevated surfaces. Static defaults and all named palettes plus custom green pass 4.5:1 against their status fills and five surfaces; focused tests 82/82 pass. P1 current-HEAD targets remain unverified: the existing export has no verified source provenance, and historical phase-1 tool values exceeded the auth and home limits. |
| 2026-12-03 | B2 test: separated lazy-route mount from readiness-state waiting and allowed for the configured probe retry without weakening assertions. Six cold B2 runs and the shuffled matrix/route suite (59/59) pass; the precise race remains unconfirmed. |
| 2026-12-03 | Fixed legacy danger/warning button label contrast using semantic foreground tokens. Chromium contrast matrix passed 80/80 palette/theme cases at rest and on hover; changed-file ESLint passes. |
| 2026-12-03 | Localized HelpAssistant panel copy and search clear labels; verified German starter queries against role-visible categories. Combined contrast, HelpAssistant, lazy-corpus and B2 regression suite: 282/282; TypeScript and changed-file ESLint pass. German native review remains open. |
| 2026-12-03 | P1 isolated baseline and local-source builds: original JS budgets and locale parity pass, dashboard does not grow, CSP max 5,667 B, built tests 77/77. Application inline-script hashes unchanged; owner accepted the additional generated RSC scripts on two routes. P1 complete locally. |
| 2026-12-03 | Follow-ups: CSRF token reset after login/password change; `noindex, nofollow` on 9 protected routes; DevDocs Markdown links reject `//host`; boundary-caught stale chunks reload once (`src/utils/staleChunkReload.ts`, wired into `[lang]/error.tsx` and `ErrorBoundary`). New tests fail without fixes (CSRF 2, Markdown 1, boundaries 2). tsc 0, changed-file ESLint 0, `git diff --check` clean. Full Vitest 1974/1975 (`/bad-request` flake; rerun 53/53). Isolated worktree: typecheck ?, build 88 pages (CSP max 5,667 B), `test:built` 77/77. Shared `out/`/`.next` untouched. Still open: native German review, warn-icon sign-off, Integrity identity (deployed data), IIS header/rewrite verification for user-reported `dev.58`, dev-only dependency advisory, feature-page text extraction. |
| 2026-12-03 | `/bad-request` flake: reproduced 2× in isolation without fix (1015 ms, 1100 ms > 1000 ms `findBy`) plus once in full suite; cause is cold lazy import of the first unstubbed error page (stale "static imports" comment corrected). `AppRouter` routes expose `load`; error-screen tests warm it in `beforeAll`. With fix: 4 isolated runs 53/53 (`/bad-request` 396–439 ms), full Vitest 1976/1976, tsc 0, ESLint/Prettier/diff-check clean. IIS `dev.58` read-only checks recorded in §6: redirects, CSP hashes, caching and security headers pass. Soft-404 (200), protected `no-cache` without `no-store`, and `X-Powered-By` found. Local Web.config File-mode fix was verified in IIS Express but is not deployed; IIS verification remains open. |
| 2026-12-03 | Published local `1.0.0-dev.59` Version History entry for accessibility, recovery, security and IIS fixes; aligned the frontend package version. Stale-chunk recovery now avoids reload loops when session storage is blocked; focused regression tests pass. Deployment of this release remains unverified. |
| 2026-12-03 | User reports `dev.59` deployed. Read-only IIS verification: missing locale route and missing `.js` return branded 404, direct `/404.html` returns 200, and `X-Powered-By` is absent. Inline CSP hashes verified on German home (78), English auth (11), and branded 404 (18); tested security headers remain present. Protected shell still sends `no-cache`, not `no-store`. |
| 2026-12-03 | User reports no Integrity tables registered in the current deployment. Row-identity validation is deferred until a table is registered; no evidence supports changing shared Table behavior now. |
| 2026-12-03 | Owner approved the light warning-icon colour `#8c7600`. |
| 2026-12-03 | With a disposable account on deployed `dev.59`, logout followed by browser Back led to unauthorized, with no session hint or dashboard visible at the first observation or after five seconds. Protected HTML still sends `no-cache` rather than `no-store`; broader browser and protected-route behavior remains unverified. |
| 2026-12-03 | Improved selected German Help and assistant wording, including account lockout and cookie-security explanations. Focused localization, search and corpus tests pass (68/68); changed-file ESLint passes. These local edits are not a native review, which remains open. |
| 2026-12-03 | Owner requested skipping native German review; no native verification is claimed. Checked Dev Docs, Architecture and Runtime against selected source and tests: documentation contains outdated test-coverage statements and verification dates; Runtime model still describes a 06:00 node-cron/PKG schedule not found in current `server.ts`. Both model counts match their docs and all 241 distinct per-map file references exist. Six targeted backend suites pass (90/90). This was not an exhaustive audit of the full corpus or deployed version. |
| 2026-12-03 | Updated the identified support documentation and map drift, including scheduler and restart-marker names; full model/corpus verification remains outside this targeted update. Backend builds now stage `dev-docs`, `certs` and `data` from source, excluding machine restart markers. Owner chose replacement of existing build output. An isolated Windows build and rebuild verified staging and replacement with a dummy certificate; missing-folder validation retained existing output. Seven targeted backend suites pass (93/93); backend typecheck and changed-file ESLint pass. Not deployed. |
| 2026-12-03 | Pre-merge validation at `b430ed5` (`baseUrl` removed from `Frontend/tsconfig.json`): full Vitest 138 files / 1978 tests pass; full ESLint 0; typecheck 0. Isolated clean build: 88 pages, CSP max 5,667 B, `test:built` 77/77. A first full run overlapping the isolated build timed out 2 modal focus tests at 5 s; they passed 3/3 alone and in the unloaded full rerun. GitHub reports PR #22 mergeable, backend CI green. Playwright not rerun. Open after merge: protected-route `no-store`, dev-only dependency advisory, feature-page text extraction, route-weight remeasurement, Integrity identity (when tables are registered). |
| 2026-12-03 | After PR #22 merged, expanded runtime routes to `en`, `it`, `es`, `fr`, `de`; added machine-drafted Italian, Spanish and French shell/error dictionaries, English feature/Help fallbacks, and permanent IIS redirects from retired `/en-US/` and `/en-PH/` paths. Full Vitest 139/139 files, 2065/2065 tests; typecheck, ESLint, 148-page build, `test:built` 81/81, static-export Playwright 38/38. Export has no retired locale directories or hreflang values. Native translation review and IIS staging redirect verification remain open; this is not complete frontend translation. |
