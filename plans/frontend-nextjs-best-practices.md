# Frontend → Next.js best-practice architecture — tracker

**Goal:** move the Frontend from "client SPA running inside Next.js" to an idiomatic Next.js 16 App Router +
strict TypeScript architecture, within the constraints of a **static export served by IIS**.

**Branch:** `frontend-nextjs-ts` (PR #22). **Baseline:** commit `9bcd239`. On that commit:
- tsc strict 0 errors, 0 `@ts-nocheck`, eslint 0
- Vitest 81 files / 1199 tests
- `next build` ✓ (88 pages), Playwright 1890 passed

**Status legend:** ☐ todo · ◐ in progress · ☑ done · ⏸ blocked / needs decision

## ▶ RESUME HERE (paused 2026-11-30, continue next session)

**Branch** `frontend-nextjs-ts` (PR #22). **Last green merged state:** `cd3d353`.
Gate at that commit:
- tsc 0, eslint 0
- Vitest 108 files / 1482 tests
- `bun run build` ✓ (88 pages)
- `test:built` 15/15
- 0 hidden stream segments on public pages
- largest CSP header 5123 B

**Done (merged + pushed):**
- D-1 rename (`*Middleware` → `*Service`)
- S1: sign-out clears request cache + CSRF token; cross-tab sign-out
- A1+A2: no global CSR bailout, hydration-safe providers, theme boot script, non-blocking CSRF + boot guard, server-only dictionaries
- E2E triage: stale specs fixed
- C1+C2: `error.tsx`, plain prerendered HTML, `next/font/local`
- V1: icon contrast tokens, `button-contrast` 780/780
- B1-0: foundations + route-weight baseline
- B1-DOCS, B1-HOME, B1-HELP

**In flight when paused — B1 batch 2.** Each unit sits in its own worktree branch, as a `wip:` commit with no push. See the "Batch 2 WIP" table below.

To resume one:
1. `git worktree list`
2. Re-dispatch `senior-nextjs-engineer` with `isolation: "worktree"` on that branch, or continue it in place.
3. Its brief is in plan `b1-server-components-plan.md` §5. The same lessons apply:
   - The worktree may start on `main`: `git reset --hard <base>` if it is clean.
   - Never import the `DocsPage` barrel from server files.
   - Set `NEXT_PUBLIC_API_BASE_URL=https://example.test:2108/api/v1/` inline. Never copy or commit a `.env`.
   - Build before typecheck, so `next-env.d.ts` exists.
4. Merge in plan order (CHLOG → AUTH → ERR-ART), keeping both sides of adjacent-line conflicts in the shared tests, then run the full gate.

**Next queue, in order:**
1. B1-ERR-TEXT (after ERR-ART)
2. B2: protected sentinels for all 9 routes, absent from `out/` HTML and `.txt`
3. B1-Z: route-weight after-table + `"use client"` boundary metrics
4. V2: executor for `plans/v2-semantic-text-contrast-plan.md`. Runs after B1 because the files overlap.
5. C3+C4 as one unit: `typedRoutes` + thin `next/link` in `@/lib/navigation`
6. P1 perf: first-load JS is ~380–410 KB gzip per route
7. Gates: E1 App Router QA vs `out/`, E2 security review vs `main` (§2a list: kept / improved / regressed), E3 Playwright vs `out/` + 6-matrix, E4 docs, changelog and version decision

**Open owner sign-offs** (token values only, easy to change):
- warn icon light `#8c7600` (live)
- warn text light: A `#665600` or B near-black ink
- danger text dark `#eaabb6` (pink)

**Follow-ups spawned:**
- button-constant contrast unit (`DANGER_BUTTON` / `WARNING_BUTTON`)
- `--status-*-text` audit
- T-* text-extraction units, listed in the B1 plan
- S2 backend CSRF IP binding (Backend plan)
- integrity rows missing `id`
- datapurge authorise raw Axios message

**Rules carried over:**
- Every subagent prompt starts by invoking `Frontend:caveman`.
- Security contract §2a/§2b: never weaken `test/security` or `test/chaos`.
- I verify every unit myself before committing.
- Playwright reuses running servers, so kill :5173/:5174 before comparisons.

### Batch 2 WIP

Remaining steps per unit (from agent stop reports):
- **CHLOG:** run `plans/b1-wip/chlog-components-text.py` (verify first) → write `test/unit/features/changelog.page.test.tsx` (signed-out: no New Entry/Release/modals; de heading "Versionsverlauf"; static `<Suspense` + no "use client") → full verification + §8 greps + `hidden id="S:"` on out/de/about/changelog.
- **AUTH:** write `test/unit/features/login.page.test.tsx` → check appRouteTable stubs → typecheck (possible ErrorBoundary children type) → vitest incl. auth/smartHome.perf/security/featureTextParity → build + test:built + `grep -c Benutzername out/de/auth/index.html` → read e2e smart-home text assertions → visually check top-left Logo position.
- **ERR-ART:** run `plans/b1-wip/err-art-rewire.py` (verify first) → 523 keeps its own illustration + ServerRightDecor → 8 route pages to `<ErrorRoutePage code View />` (keep component name + pageMetadata) → `test/unit/views/errorArt.test.tsx` → full verification, security/chaos diff empty, byte gate vs `plans/b1-wip/err-art-route-weight.before.json` (+15% on jsGzip+htmlB; baseline jsGzip 405339, htmlB 29160–51564).
- Batch 2 agents also hit: sandbox refuses long compound bash — use Write for scripts.


| Unit | Worktree branch | WIP commit | State |
|---|---|---|---|
| B1-CHLOG | `wip/b1-chlog` (local `worktree-agent-a217215717d5a7134`) | `f70340c` | i18n modules, heading/fallback, page shell, route, view takes text done. Remaining: components take text, tests, full verification. Unverified. |
| B1-AUTH | `wip/b1-auth` (local `worktree-agent-a22252d7510dd24b4`) | `12266f3` | i18n (de 4 subtitles × 44 chars), Login/Logout pages + views, key-based validation, routes, test prop adapts done. Login.page.tsx verified free of useAuth/httpClient/csrf/state. Remaining: login.page test, appRouteTable check, full verification (possible ErrorBoundary children type error), check Logo positioning visually. Unverified. |
| B1-ERR-ART | `wip/b1-err-art` (local `worktree-agent-aed7d8afb6f3e5d47`) | `941f404` | art/* files + errorArt + ErrorRoute.page created, decors moved out. Remaining: wire pages to art props, delete duplicates, routes, errorArt test, byte gate, full verification. Unverified. |


## 0. Hard constraints (do not plan around them, plan within them)

`output: "export"` + IIS means:
- No Next middleware/proxy, Server Actions, route handlers, ISR, `next/image` optimisation, `headers()`/`cookies()`.
- Server Components run **at build time only**. They can render static content but never per-user data.
- Auth is an HTTP-only cookie read by the Express API. Protected data is always fetched in the browser.
- CSP is `script-src 'self'` + per-page hashes from `build/verify-export.ts`. Every page change must keep the
  hash step green, with no `'unsafe-inline'`.
- Locales are `en-US`, `en-PH`, `de` under `/<locale>/<path>/`, with IIS rewrites in `public/Web.config`.

"Best practice" below = static-export best practice.

## 1. Current state (evidence, 2026-11-29)

| Area | Today | Evidence |
|---|---|---|
| Rendering | Every page prerenders **only the LoadingScreen**. 0 chars of page text in `out/de/about/help/index.html`. | `src/app/providers/AppProviders.tsx:138` wraps the whole app in `<Suspense>`, because `NextNavigationProvider` (`src/lib/navigation/adapter.tsx:11`) calls `useSearchParams` → CSR bailout for everything |
| Client boundary | 31 of 238 `.tsx` files are `"use client"`, but everything under `AppProviders` is client anyway | — |
| Render-time browser APIs | `ThemeContext` reads `matchMedia`/localStorage during render; `LayoutContext` reads localStorage | `ThemeContext.tsx:22`, `LayoutContext.tsx:34` — only safe because they sit under the bailout |
| Boot gate | `CsrfGate` blocks rendering until the CSRF token resolves | `AppProviders.tsx` |
| Loading/error | Hand-rolled `ErrorBoundary` + `Suspense` in `AppShell`; no `loading.tsx` / `error.tsx` | `find src/app -name 'loading.tsx' -o -name 'error.tsx'` → 0 |
| Navigation | `@/lib/navigation` shim over `next/navigation`; custom `<a>`; intent prefetch rebuilt by hand | `src/lib/navigation/*` |
| Fonts | 2 CSS `@font-face` rules in `src/assets/styles/index.css` | no `next/font` usage |
| Typed hrefs | `typedRoutes` off | `next.config.ts` |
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
- `returnTo` / navigation targets sanitised, same-origin only (CWE-601); IIS rewrites only to `/en-US|/en-PH|/de` prefixes.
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
- `poweredByHeader: false` kept; no `X-Powered-By` from IIS (E2 checks Web.config).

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

- ☐ **S1 · Medium · CWE-524 — request cache survives sign-out.** `src/hooks/useRequest.ts:71-74` module-level `CACHE`/`IN_FLIGHT` (e.g. `admin-management/list`, staleTime 30 s) are not cleared by `AuthService.signout`, and logout is a soft navigation — on a shared browser the next user in the same tab can be served the previous user's cached responses. Pre-existing in the React app.
  Fix: export `clearRequestCache()` from useRequest; `AuthService.signout()` calls it (plus `csrfService.clearToken()` where the caller does not already); `Logout.view` finishes with a **hard** navigation to `/<locale>/auth/` so every module singleton (HttpClient, CsrfService, caches) resets. Owner `senior-react-engineer`. Tests (security): after signout, `useRequest(key)` refetches (no cached data); in-flight promise not reused across sign-out.
- ☐ **S2 · Low · CWE-352 (weak binding) — CSRF token bound to client IP.** `Backend/.../CsrfMiddleware.ts:47` `getSessionIdentifier = req.ip`. Users behind one NAT/proxy share the identifier. Backend unit (out of this Frontend plan; track in a Backend plan): bind to the signed refresh-cookie/session id when present, IP fallback.
- ☐ **S3 · Low · CWE-79 — D4 theme script must not echo storage.** The pre-paint script (A1) may only: read `aumovio-personalize` / `aumovio-theme` in `try/catch`, parse, take the mode, **allow-list** `light|dark|system`, resolve `system` via `matchMedia`, set `document.documentElement.dataset.theme`. No `innerHTML`, no string concatenation into markup, no other keys, no network. Test: tampered storage values (`"<img onerror>"`, `"dark\" onload=\""`, non-JSON) leave `data-theme` as `light|dark` only.

### Requirements per new unit (Next.js-specific)

- **A1 / D3 non-blocking CSRF:** prove with tests — (a) the first POST/PUT/PATCH/DELETE after boot waits for `ensureTokenReady()` and carries `x-csrf-token`; (b) concurrent first mutations share one token fetch; (c) a mutation while init failed does not go out tokenless (it errors or retries the init — never sends without the header); (d) login POST is covered (login is a mutation).
- **A1 / D4:** S3 above; verify-export hashes the script on every page (test asserts its sha256 in each `<location>`).
- **A1 / B1 / B2 prerender:** prerendered HTML and RSC `.txt` are public static files — they must contain **no** per-user data, no auth state, no protected-route content. Rendering must not depend on cookies or storage during prerender (they do not exist at build time). Test greps `out/` for protected-only strings and for `user_display`-shaped data.
- **A2:** `import "server-only"` on dictionary/metadata server modules; no secret ever in `NEXT_PUBLIC_*` (CI check: fail build if a `NEXT_PUBLIC_*` name matches `/SECRET|TOKEN|KEY|PASSWORD/i`).
- **C4 (next/link):** `next/link` prefetch stays same-origin static; no `href` built from storage or query without `sanitizeReturnTo`.
- **Cross-tab sign-out (enhancement, add to S1):** listen for the `storage` event on `user_session` removal → clear in-memory auth/CSRF/request caches and hard-navigate to `/<locale>/auth/` in the other tabs (React app did not have this — improvement).

### Enhancements evaluated for Next.js TS (E2 decides adopt / reject with evidence)

- **Trusted Types** (`require-trusted-types-for 'script'`, report-only first) — blocks DOM-XSS sinks; check Mermaid/react-markdown/Next runtime compatibility.
- **SRI** for `_next/static` chunks (`experimental.sri`) — check `output: "export"` support.
- **`Cross-Origin-Opener-Policy: same-origin`** + **`Cross-Origin-Resource-Policy: same-origin`** in Web.config (isolation against cross-window attacks; verify no OAuth/popup flow breaks).
- **`upgrade-insecure-requests`** in CSP for the HTTPS deployment.
- **`Cache-Control: no-store`** for HTML is already `DisableCache`; confirm IIS sends `no-store` (not just `no-cache`) on authenticated-route documents? (static shells carry no user data — likely keep).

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

- ◐ **B1 · Public feature views → Server Components** — owner `senior-nextjs-engineer-planner` (per-feature plan) → executor(s). The client island strategy is decided per feature by the planner.
  - **Detailed plan:** [b1-server-components-plan.md](b1-server-components-plan.md) — units B1-0 → {DOCS, HOME, HELP, CHLOG, AUTH, ERR-ART} → ERR-TEXT, B2, B1-Z; deferred T-* text units. E-1..E-4 accepted. B1-0 starts after V1 commits.
  - Static content (home sections, `about/*` docs, help articles, error-page copy) becomes Server Components; interactive parts become small `"use client"` islands (`hook` + interactive sub-components).
  - Respect the three-layer rule (Frontend/CLAUDE.md §3): views that need a hook stay client, and the static shell moves up into a server component.
  - Acceptance:
    - Each public route's HTML has its real content.
    - The `"use client"` count drops.
    - Bundle size per public route is reported before and after.
    - Hook-object pattern tests still green.
- ☐ **B2 · Protected routes keep client rendering, cleanly** — owner `senior-nextjs-engineer`.
  - The route-group `layout.tsx` stays a server component and renders a client `ProtectedRoute`.
  - Protected views stay `"use client"`. Confirm no protected content leaks into the RSC payload (`.txt` files in `out/`).
  - Acceptance: grep the `out/**/__next*.txt` payloads of a protected route for a protected-only string → absent.

### Wave C — Next conventions (after A1; parallel with B)

- ☑ **C1 · `loading.tsx` + `error.tsx` per segment** — owner `senior-nextjs-engineer`.
  - Add `[lang]/loading.tsx` and `[lang]/error.tsx`, plus group-level ones where the UX differs (protected groups: auth-check loading).
  - `error.tsx` reuses `ErrorBoundary`'s fallback UI and reports to `clientLogger`.
  - Slim `AppShell`: drop its own `Suspense`/`ErrorBoundary` where segment files now cover it. Keep the root boundary for the shell chrome.
  - Acceptance: a thrown render error in a page shows `error.tsx` and "Try again" calls `reset()`; tests for both.
- ☑ **C2 · `next/font/local`** — owner `senior-nextjs-engineer`.
  - Move the AUMOVIO Screen `.ttf` files to `next/font/local` in `[lang]/layout.tsx` (with `display: "swap"` and a CSS variable), and remove the `@font-face` rules from `index.css`.
  - Acceptance: fonts preload in `<head>`, no layout shift on first paint, and CSP (`font-src 'self'`) still passes.
- ☐ **C3 · `typedRoutes`** — owner `senior-nextjs-engineer`. Depends on D1.
  - Enable `typedRoutes: true`. Type `@/lib/navigation` `to` as a locale-free route union derived from the app tree (or `Route` via the D1 outcome).
  - Fix every call site that fails.
  - Acceptance: a typo'd href fails `tsc`, with a test of the type (`expectTypeOf`).
- ☐ **C4 · Navigation per D1** — owner `senior-nextjs-engineer`. Depends on D1.
  - If "thin shim": `Link` renders `next/link`, the hand-rolled prefetch is removed, and the adapter prefetch seam is deleted.
  - Prefetch, locale and one-shot state tests stay green (adapt only where D1 changes the contract).

### Wave S — security fixes from §2b (parallel with A; disjoint files)

- ☑ **S1** request cache + cross-tab sign-out (see §2b) — `senior-react-engineer`.
- ☐ **S3** folded into A1 (theme script rules + tamper test).
- ☐ **S2** Backend CSRF session binding — tracked for a Backend plan, not here.

### Wave V — accessibility findings

- ☑ **V1 · Icon-tile glyph contrast (WCAG 1.4.11, I2 ≥ 3:1)** — `senior-uiux-designer` (token proposal) → `senior-react-engineer`. Found once `e2e/button-contrast.spec.ts` tile keys were fixed (`4652d6b`; the old keys never matched, so these tests never ran). `text-success-400`/`text-warn-400` on `bg-*-400/10` ≈ 1.8–1.96:1 in light mode (39 palettes); danger 2.99:1 dark in the-divine / not-enough. 41 tests red. Do not weaken I2.
  - **Design:** [v1-icon-tile-contrast-plan.md](v1-icon-tile-contrast-plan.md) (tokens `--success-icon|--warn-icon|--danger-icon`, light static, dark runtime-solved). Executor waits for C1+C2 (both edit `index.css`). Owner sign-off pending: warn-700 `#8c7600` (olive) look.
- ☐ **V2 · Semantic TEXT contrast (SC 1.4.3, 4.5:1)** — `senior-uiux-designer` → `senior-react-engineer`. `ALERT_SUCCESS`/`ALERT_WARNING`/`SUCCESS_MESSAGE` (pre-set-styles.ts:283-301) and `text-warn-400` on `bg-warn-400/20` pills across metrics/logs ≈ 1.3–2:1 light. Needs `--{success,warn,danger}-foreground` tokens. Also StatCard raw `text-purple-400`/`text-blue-400` → solved tokens.
  - **Design:** [v2-semantic-text-contrast-plan.md](v2-semantic-text-contrast-plan.md). Executor waits for B1 merges (shared files). Sign-offs: warn text option A `#665600` vs B ink; dark danger pink `#eaabb6`. Spawns: button-constant contrast unit, `--status-*-text` audit.

### Wave P — performance

- ☐ **P1 · First-load JS ~380–410 KB gzip on every route** (baseline `plans/b1-route-weight.md`) — `senior-performance-engineer` after B1-Z. Find what sits in the shared chunk (exceljs, mermaid, apexcharts, react-markdown, FA, help.data?) and lazy-load route/feature-specific libraries; target and per-route deltas measured with `report:route-weight`.

### Wave D — naming & hygiene (anytime; codemod, conflicts with everything → run alone)

- ☑ **D-1 · Rename `AuthMiddleware` → `AuthService`, `CsrfMiddleware` → `CsrfService`** — owner `senior-react-engineer`. Depends on D6.
  - File + class + import rename across 55 files. Update CLAUDE.md, the fleet profile and the docs.
- ☐ **D-2 · Prettier pass** — owner: orchestrator, mechanical.
  - Run `bunx prettier --write` on src/test/e2e in one commit with no logic change.
  - Check first whether `main` was Prettier-clean, to decide the scope.

### Wave E — gates (last)

- ☐ **E1 · App Router QA** (`senior-nextjs-qa-engineer`) against `out/`:
  - hydration
  - real HTML on public routes
  - no protected-data leak
  - loading/error segments
  - fonts, prefetch, locale switch
- ☐ **E2 · Security review** (`code-reviewer-cwe-cve`):
  - the inline theme script + CSP hash
  - RSC payload leakage
  - the boot-gate change (CSRF before mutation)
  - also resume the not-reached items from the 2026-11-29 G1 report (handover file)
- ☐ **E3 · Tests** (`senior-test-engineer`):
  - Playwright suite against the **built `out/`**, not `next dev`: hydration-clean, public-route content, 404, locale switch, root redirect, boot redirect keeps the locale.
  - Built-output assertions (routes × locales, `lang`, canonical/hreflang, noindex).
  - Per Frontend test 6-matrix: unit / integration / performance / chaos / security / reliability.
- ☐ **E4 · Docs** (`senior-code-documentation-engineer`): Frontend/CLAUDE.md §0 (Server vs Client rules, segment conventions, fonts, typedRoutes, renamed services), changelog entry, version bump decision.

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

- German text native review
- Real-IIS test of the rewrite rules
- Feature-page text extraction to dictionaries (pairs well with B1: do it per feature while converting)
- Integrity table rows missing `id`
- Data-purge authorise raw error message
- Stale `.jsx` paths in Backend docs
- Version bump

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
