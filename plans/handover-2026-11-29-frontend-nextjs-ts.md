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
