# Handover — Frontend: Next.js + strict TypeScript (2026-11-29)

Session stopped early to stay inside the usage budget. Everything below is committed on branch
**`frontend-nextjs-ts`** (PR **#22**, open, base `main`). Nothing is merged.

## Goal (user-confirmed scope)

"Fully make the Frontend Next.js + TypeScript" = **strict TS on every file (no `@ts-nocheck`) + Next-native
gaps** (intent prefetch, localized 404, per-page metadata). NOT in scope: extracting feature-page text into
the dictionaries.

## Done (each verified independently by the orchestrator: `tsc` 0, eslint 0, vitest green, `bun run build` green)

| Commit | Unit | What |
|---|---|---|
| `e19483d` | migration | Vite/React Router → Next.js 16 App Router static export for IIS; `.js/.jsx` → `.ts/.tsx`; `/<locale>/` routing (en-US, en-PH, de); `@/lib/navigation` shim; CSP hashing (`build/verify-export.ts`); IIS rewrites |
| `94d9a7d` | contract | `src/types/api.ts` (backend envelope types) + fleet profile updated for Next.js |
| `a357b19` | U1 | foundations strict: lib, utils, contexts, hooks, constants, config |
| `a689304` | U2 | intent prefetch (hover/focus/touch), `app/global-not-found.tsx` (experimental flag) → branded localized `out/404.html`, per-page localized titles + canonical + hreflang, site-wide hashes merged into every per-page CSP |
| `04f3a5a` | U3 | ui + forms strict; `assetSrc()` helper (fixes Next `StaticImageData` → `src="[object Object]"`) |
| `d605f81` | U4 | shared, feedback, charts, layout, error views strict |
| `f0d9f36` | U8 | home, auth, personalize, other, dashboard strict |
| `5755282` | U7 | support (changelog, help, devdocs, architecture, runtime) strict |
| `68c6a39` | U6 | datapurge, adminmanagement, integrity strict |
| `1b12bd5` | U5 | logsmanagement, metrics strict; `chartDefaults` typed `ApexOptions` |

State at `1b12bd5`: **0 `@ts-nocheck` in `src/`**, `tsc` 0, lint 0, **1065/1065** tests, build green
(88 pages, largest CSP header 1235 B). Last Playwright full run (before the typing waves): 1891 passed.

## In flight when stopped — resume these

1. **U9 tests + e2e typing** (`senior-test-engineer`): 61 files under `test/` and `e2e/` still carried the
   marker at start. Agent was told to stop cleanly; whatever it finished is in the final WIP commit (see git
   log). Resume: `grep -rl "@ts-nocheck — TS-MIGRATION" test e2e`, type the rest, then **Part B regression
   tests**: (a) `assetSrc` + Logo/QRCode/ProfileModal never render `[object Object]`; (b) a metrics/logs
   Table renders unique `id` keys (no duplicate-key console.error); (c) MarkdownDoc `<code>` has no `node`
   attribute; (d) `serverLockDom.applyServerLock` on a document without `defaultView` returns a no-op.
2. **G1 security review** (`code-reviewer-cwe-cve`, read-only) and **G2 App Router QA**
   (`senior-nextjs-qa-engineer`, read-only) were mid-run. Their partial findings, if they arrived, are
   appended below under "Gate findings". Re-run any focus areas they list as not done.
3. **Docs gate** (not started): update `Frontend/CLAUDE.md` §0 for prefetch (`Link prefetch` prop),
   `global-not-found`, per-page `pageMetadata(route)` + `meta.pages` dictionary rule, `assetSrc` rule for
   static image imports, `src/types/api.ts` contract; mark `docs/ts-migration.md` complete; changelog entry.
4. **Prettier pass**: ~9+ files in ui/forms are not prettier-formatted (not in the lint gate).

## How to resume

```sh
cd Frontend
git log --oneline main..HEAD          # confirm commits above
grep -rl "@ts-nocheck — TS-MIGRATION" src test e2e   # what is left
bunx tsc --noEmit -p . | grep -c "error TS"
bun --bun vitest run
bun run lint && bun run build
PW_CHANNEL=msedge bunx playwright test   # 15 min; Chromium not downloaded on this machine
```

Fleet: use `Frontend:project-manager-architect`; profile is current. **Every subagent prompt starts by
invoking `Frontend:caveman`** (user rule, saved in memory). Shared briefs for typing units:
the feature brief pattern = contracts list + rules + verification + "edit only your scope, no commit".

## Real bugs found during typing — NOT fixed (decide / schedule)

- **Integrity table rows have no `id`** (`src/features/systemadmin/integrity`): Table keys rows on `id` →
  React key collisions / selection issues. (Metrics/logs rows were fixed in `1b12bd5`.)
- **Data Purge `handleAuthorise`** stores the raw thrown error, not `extractApiError(...)` → UI shows the
  Axios message, not the server message + requestId.
- **LiveDemoPanel** (`src/features/home/components`): "Response Body" reads `result.body`, simulated prod
  probe stores `data` → empty block in production builds.
- **Silently ignored props** (widths/margins never applied): `Badge className`, `Text align`,
  `Datepicker className` (7 sites in logs/metrics). Either add `className` to those components or drop intent.
- **MarkdownDoc inline code** lost its pill styling (react-markdown v10 no longer passes `inline`).
- **Login `ApiErrorAlert onDismiss={() => {}}`** — alert cannot be dismissed (pre-existing).
- **Drawer size `2xl`** has no HEIGHTS entry (top/bottom drawers); **Text variant `kbd`** never rendered;
  **Banner `promo` + tone `status`** has no tone class.
- `CSRF_ERROR_CODES` in HttpClient lists codes the backend never emits (inert).
- `useDocumentTitle` hook is unused and its `"— App"` suffix conflicts with metadata titles → delete it.

## Open items from the original migration (PR #22 body)

- German dictionary text is machine-drafted → native review.
- IIS rewrite rules not yet exercised on a real IIS (CSP verified via a local header-emulating server).
- Stale `.jsx`/Vite references in `Backend/dev-docs/**`, `docs/features/**`,
  `Backend/src/constants/architectureModel.ts` (Backend untouched).
- Version not bumped.

## Gate findings

_(appended below by the orchestrator if the reviewers' partial reports arrived before stop)_

- Checkpoint at stop: tsc errors=0, test/e2e files still marked=23. If tsc>0, the in-progress U9 file(s) need finishing or re-marking.

### G1 security (partial; no Critical/High; `bun audit` 0 vulns)
- **M1 fix first:** `build/verify-export.ts` reads `NEXT_PUBLIC_API_BASE_URL` from its own process env (Bun loads `.env`, not `.env.production`) → prod CSP `connect-src` can be the dev origin (current out/ = `http://localhost:2108`). Fix: `NODE_ENV=production bun --env-file=.env.production build/verify-export.ts`, or have next.config write the origin to `out/.csp-origin`.
- **M2:** `ClientErrorResponses.tsx` ~3159/3251 skip `signout()` when `NEXT_PUBLIC_ENV=development` (shipped in .env.example) — also require `NODE_ENV !== "production"` (pre-existing).
- **L1:** `splitLocalePath("/de//evil.com/")` → `//evil.com`; LocaleSwitcher `hrefForLocale` → `window.location.assign` off-origin. Collapse leading slashes; reject `//` in hrefForLocale.
- **L2:** `lib/navigation/state.ts` never clears on read (stale `_serverError` on back/forward). **L3:** validate `user_display` from storage (type guard).
- Info: vm-browserify `eval` survives in a chunk (extend verify-export guard); useSessionWarning fallback nearly always hard-reloads.
- Not reached: global-not-found in depth, `_serverError` rendering, cast sweep outside auth/datapurge, MarkdownDoc `safe` href, useOutageRedirect, metadata injection, IIS `//` collapsing.

### G2 App Router QA (partial)
- **Medium:** 404 page fires `csrf/token` (ClientErrorResponses imports AuthMiddleware → HttpClient singleton → `_initCsrf()` in constructor). Make CSRF init lazy.
- **Medium:** 404 `document.title` reverts to English (static `metadata.title` in global-not-found wins over the effect). Render a React 19 `<title>` in NotFoundScreen; drop static title. Current unit test is a false green (JSDOM).
- Low: LoadingScreen `Math.random()` first phrase changes on hydration; canonical/hreflang relative (no metadataBase — fine if intranet); error pages lack robots noindex.
- Info: LoadingScreen/outage copy English under /de/ (text-extraction follow-up); (root) layout lacks icons; ThemeProvider/LayoutProvider only prerender-safe because they sit under the Suspense bailout — pin with a test.
- Verified OK: build all SSG, 28 pages × 3 locales, lang/titles/hreflang, no hydration warnings, boot redirect keeps locale, prefetch on hover only (HEAD + .txt 200), locale switch keeps query, `/` language redirect, 404 German body + no chrome.
- Coverage gaps for the test owner: built-`out/` assertions, Playwright against `out/` (hydration, 404 title + no API calls, /de boot redirect, prefetch, LocaleSwitcher, root redirect), `lib/navigation/hard.ts` unit tests, Suspense-bailout pin, deterministic LoadingScreen.

### U9 stop report
- 38/61 test+e2e files typed (helpers, chaos, integration, perf, security, many unit/components); 23 still marked (list: `grep -rl "@ts-nocheck — TS-MIGRATION" Frontend/test Frontend/e2e`). New helpers: `test/helpers/present.ts`, `test/helpers/domRects.ts`. `contract.ts` ok()/fail() now return ApiSuccess/ApiErrorEnvelope.
- Full vitest + eslint NOT re-run after U9 edits — run both first when resuming. Part B regression tests not started. ts-migration.md test lines not ticked.
- Decide: CSRF 403 bodies carry a string `code` (HttpClient.ts:57-69) that ApiErrorEnvelope (number code) does not model — add a CsrfErrorEnvelope type?
