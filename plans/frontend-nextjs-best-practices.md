# Frontend → Next.js best-practice architecture — tracker

**Goal:** move the Frontend from "client SPA running inside Next.js" to an idiomatic Next.js 16 App Router +
strict TypeScript architecture, within the constraints of a **static export served by IIS**.

**Branch:** `frontend-nextjs-ts` (PR #22). **Baseline:** commit `9bcd239`. On that commit:
- tsc strict 0 errors, 0 `@ts-nocheck`, eslint 0
- Vitest 81 files / 1199 tests
- `next build` ✓ (88 pages), Playwright 1890 passed

**Status legend:** ☐ todo · ◐ in progress · ☑ done · ⏸ blocked / needs decision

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

## 3. Work units

Order follows dependencies. Units within one wave can run in parallel (disjoint files).

### Wave A — foundations (unblock rendering)

- ◐ **A1 · Provider chain split + no global CSR bailout** — owner `senior-nextjs-engineer-planner` → `senior-nextjs-engineer`. Depends on D2, D3, D4.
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
- ☐ **A2 · Server dictionaries** — owner `senior-nextjs-engineer`. Can run in parallel with A1 if the `LocaleProvider` prop contract is agreed first (contract: `LocaleProvider({ locale, dict })`).
  - `getDictionary` is server-only (`import "server-only"`). The layout passes the active locale's dictionary to `LocaleProvider`, so other locales are no longer bundled for the client.
  - Acceptance: the client JS for `/de/*` does not contain the en-US-only strings (grep a unique en-US phrase in `out/_next/static`).

### Wave B — Server Components for public pages (after A1)

- ☐ **B1 · Public feature views → Server Components** — owner `senior-nextjs-engineer-planner` (per-feature plan) → executor(s). The client island strategy is decided per feature by the planner.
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

- ☐ **C1 · `loading.tsx` + `error.tsx` per segment** — owner `senior-nextjs-engineer`.
  - Add `[lang]/loading.tsx` and `[lang]/error.tsx`, plus group-level ones where the UX differs (protected groups: auth-check loading).
  - `error.tsx` reuses `ErrorBoundary`'s fallback UI and reports to `clientLogger`.
  - Slim `AppShell`: drop its own `Suspense`/`ErrorBoundary` where segment files now cover it. Keep the root boundary for the shell chrome.
  - Acceptance: a thrown render error in a page shows `error.tsx` and "Try again" calls `reset()`; tests for both.
- ☐ **C2 · `next/font/local`** — owner `senior-nextjs-engineer`.
  - Move the AUMOVIO Screen `.ttf` files to `next/font/local` in `[lang]/layout.tsx` (with `display: "swap"` and a CSS variable), and remove the `@font-face` rules from `index.css`.
  - Acceptance: fonts preload in `<head>`, no layout shift on first paint, and CSP (`font-src 'self'`) still passes.
- ☐ **C3 · `typedRoutes`** — owner `senior-nextjs-engineer`. Depends on D1.
  - Enable `typedRoutes: true`. Type `@/lib/navigation` `to` as a locale-free route union derived from the app tree (or `Route` via the D1 outcome).
  - Fix every call site that fails.
  - Acceptance: a typo'd href fails `tsc`, with a test of the type (`expectTypeOf`).
- ☐ **C4 · Navigation per D1** — owner `senior-nextjs-engineer`. Depends on D1.
  - If "thin shim": `Link` renders `next/link`, the hand-rolled prefetch is removed, and the adapter prefetch seam is deleted.
  - Prefetch, locale and one-shot state tests stay green (adapt only where D1 changes the contract).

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
