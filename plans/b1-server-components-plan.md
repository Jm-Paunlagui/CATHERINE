# B1 + B2 Implementation Plan: public views → Server Components with client islands; protected routes stay client-only

Repo `/Users/carolnicole/WebAndCloudDevelopment/CATHERINE/Frontend`, branch `frontend-nextjs-ts`. Planned at HEAD `276726c`; C1+C2 since committed as `8d8181d`. Read-only plan, no build run while planning. `out/` was stale or mixed at planning time (a chunk referenced by the help page HTML was missing), so no baseline numbers are reported here. The baseline is step 1 of B1-0.

**C1+C2 state (8d8181d), which this plan is corrected against:**
- `src/app/[lang]/error.tsx` exists.
- There is **no** `src/app/[lang]/loading.tsx` anywhere.
- `AppShell` has **no** `<Suspense>`.
- Public pages are plain visible HTML (0 `hidden id="S:` segments).

## Resolved owner decisions

| ID | Decision |
|---|---|
| E-1 | **Accepted.** The acceptance "`"use client"` count drops" is replaced by metrics a–c (§7 Escalations): (a) public feature-level client boundaries 11 → 6, (b) client-graph feature LOC, (c) first-load JS gzip per route from `route-weight`. |
| E-2 | **Accepted.** T-HELP-ARTICLES gets its own planner later. |
| E-3 | **Accepted.** +15% byte gate on error routes; escalate if exceeded. |
| E-4 | **Accepted.** Error copy lives in the shell dictionary (`errors` namespace). |

## Sequencing note

Unit **V1** (icon contrast tokens) is running now. It touches:
- `src/features/home/components/{StatCard,AttackDemoCard,LiveDemoPanel}.tsx`
- `src/features/dashboard/Dashboard.view.tsx`
- `src/features/other/{gettingstarted/GettingStarted,databaseconnection/DatabaseConnection}.view.tsx`
- other glyph classes

Rules:
- **B1-0 starts after V1 commits.**
- **B1-HOME and B1-DOCS must rebase on V1's glyph-class edits.** When moving views to `.page.tsx` (`git mv`), keep V1's `text-(--*-icon)` classes exactly as V1 left them.

---

## 1. Objective

When done:
- Public routes render static docs, home sections, headings and error art as Server Components (build time).
- Only hook-bound or stateful leaves ship as client code.
- Headings, nav and copy of the converted routes come from per-locale feature text modules. They are read on the server and passed to islands as props.
- Protected groups provably stay client-only, with no protected content in `out/**/*.html` or `*.txt`.
- Per-route first-load JS is measured before and after.

Fact found: A1 (and C1+C2) already ship public client views as plain visible prerendered HTML. B1's gain is less client JS / parse / hydrate plus i18n, not "HTML appears". The RSC flight data duplicates server content inline in the HTML, so the HTML gets bigger while the JS gets smaller. The report measures both.

---

## 2. Architecture decisions

| Decision | Choice | Why | Alternative rejected |
|---|---|---|---|
| **File convention (whole repo)** | `<Feature>.page.tsx` = Server Component shell: no directive, no hooks, default + named export, imported only by `src/app/[lang]/**/page.tsx` and tests. `<Feature>.view.tsx` = **client**: `"use client"`, calls the feature hook once, hook-object pattern (CLAUDE.md §3 meaning kept). It exists only when the feature has a real hook. `components/*.tsx` are server-compatible by default; one that needs state, effects or handlers carries its own `"use client"`. Static data module = `<feature>.content.ts` (pure fn, not a hook). Feature text = `<feature>/i18n/{en-US,en-PH,de,index}.ts`. | One name per role. `.view` stays "the hook caller", so the three-layer rule stays intact. Colocated `i18n/` gives disjoint folders per unit. | `.client.tsx` islands: duplicates `.view`. `.server.tsx`: misleading under static export (no runtime server). |
| **Feature text vs shell dictionary** | Shell `Dictionary` (sent to `LocaleProvider` on every page) gets only chrome additions: `docs.{onThisPage,copy,copied}`, and `errors.*` for all 8 codes (ERR-TEXT). Feature text lives in per-feature modules: `i18n/index.ts` starts with `import "server-only"` and exports `get<Feature>Text(locale)`. Shells pass slices as props. | Shell dict content goes into every page's RSC payload. Feature text in it would ship home and help copy on every page. | All text in the shell dict: payload bloat. |
| Error copy location (E-4 accepted) | Shell `errors` namespace, extended to all 8 codes `{title, subtitle, cta}` + `caption`. | The global 404 already needs `errors[404]` for every locale on the client (`NotFoundScreen.tsx:51`). One source, no drift. Cost: about 1.5 KB raw per page payload. | A separate errors feature module would duplicate the 404 copy. |
| Rendering mode | All routes stay SSG / static export. No `force-static`, no `revalidate` (export forbids ISR). | §0. | — |
| Cache / mutation path | Unchanged (axios + `useRequest`; no Server Actions or Route Handlers under export). | §0, D5. | — |
| Locale in pages | Route `page.tsx` becomes `async` only when it needs text. It calls `routeLocale(params)` (new `src/i18n/server.ts`) and passes `lang: Locale` to a **sync** `.page.tsx`. | Tests render `<XPage lang="de"/>` synchronously; only the route file is async. | Async `.page.tsx`: RTL cannot render async components. |
| Streaming / Suspense | Help and Changelog: the local `<Suspense>` moves **into the server `.page.tsx`**. Fallback = server header + `Skeleton`; the child = client `.view`, which CSR-bails via `useSearchParams` (`help.hook.ts:68`, `changelog.hook.ts:186`). No other new Suspense. | There is no `loading.tsx` and no Suspense in `AppShell` (C1+C2 `8d8181d`). This local Suspense is the **only** Suspense ancestor of the `useSearchParams` reader. Without it the static build fails ("Missing Suspense boundary" with `useSearchParams()`). With it, only the search-dependent body is CSR; header and footer ship as visible HTML. | — |
| Error boundaries | Server shells (docs, home) drop their `ErrorBoundary` wrapper. C1's `[lang]/error.tsx` (segment) plus the root boundary in AppProviders cover them. Client views (Help, Changelog, Login, Logout) keep `ErrorBoundary` **inside** the view. | `ErrorBoundary.tsx` is a class component without `"use client"`, and C1 owns that file. Importing it from a server file breaks the build. | Adding `"use client"` to `ErrorBoundary.tsx` collides with C1. |
| Error pages | Decor + illustrations (≈3,060 lines, pure SVG) move to `src/views/errors/art/` as server components. They are passed to the client error components as `art?: ErrorArt` ReactNode props. Overrides, countdown, recovery, smart-home, keyframe injection and the 523 status illustration plus `ServerRightDecor` stay client. | `ClientErrorResponses.tsx:2771-2772` (`ServerRightDecor` useState/useEffect), `:3744` (status-driven illustration), `:233` (consume-once payload), `:3476-3483` (countdown), `:308` (keyframe effect). Everything else in 445-2946 and the other illustrations is hook-free. | Keeping decor client: the decor is the bulk of the error chunk. |
| CWE-209 | Server shells render only dictionary defaults. The stashed payload and router state are read client-side after hydration (unchanged `useErrorOverrides`). No `details` or stack rendered. | §2a. | — |
| Secret boundary | Server shells read only dictionaries, feature text and static content. `NEXT_PUBLIC_APP_NAME` stays read in the Login island (inlined, public). New security test: no `"use client"` file value-imports `@/i18n/server`, a feature `i18n/index` or a locale file; no `"use client"` file imports a `*.page` module. | §2a/§2b. | — |
| Shared components that must gain `"use client"` (because server files will import them) | `DocShell.tsx` (`:117` useScrollSpy, `:120` useState), `CodeBlock.tsx` (`:32` useState, `:36` navigator.clipboard), `Tabs.tsx` (`:48` useState), `Accordion.tsx` (`:13,57` useState/useCallback), `Banner.tsx` (`:88` useState). | Without the directive they are server components, and hooks or handler closures throw at build. | Splitting them: needless. They are leaves, and their props from docs/home are serializable. |
| Shared components that are already server-safe (no change) | `Callout`, `DefRow`, `WhereToGoNext` (renders client `Link`), `Badge`, `Card` (handlers only pass through), `Stepper`, `Timeline`, `Progress`, `Skeleton`, `Spinner`, `VersionBadge` (`APP_VERSION` constant + `Link`), typography `Heading`/`Paragraph`/`Text`/`List`/`Blockquote`/`Divider`/`Link` (NavLink client ref), `FontAwesomeIcon` (react-fontawesome 3.3.0 uses only `useId`/`useMemo`, which the React server build exports: `react.react-server.production.js`), heroicons. | Scan: no hooks, no internal handler closures. | — |
| Stays client, no change | `Logo` (`:36` useTheme), so it stays inside the Login island. `Button` (`:96` ripple handler) is used only in islands. `Modal`, `Input`, `Alert`, `ApiErrorAlert`, `RequestIdTag`, `SearchInput`, `LiveDemoPanel`. | — | Adding `"use client"` to Logo: not needed if it stays in the island. |

---

## 3. Shared contracts (B1-0 creates them; every later unit uses them verbatim)

**NEW `src/i18n/server.ts`**
```ts
import "server-only";
import { notFound } from "next/navigation"; // server-only file: the CLAUDE.md "no next/navigation" rule is for client app code ([lang]/layout.tsx precedent)
import { isLocale, type Locale } from "./config";
export interface LangPageProps { params: Promise<{ lang: string }> }
export async function routeLocale(params: LangPageProps["params"]): Promise<Locale> {
    const { lang } = await params;
    if (!isLocale(lang)) notFound();
    return lang;
}
```

**NEW `src/i18n/format.ts`** (pure, client-safe, no directive):
```ts
/** Replaces {name} tokens; unknown tokens are left as is. Never produces markup. O(n). */
export function formatText(template: string, vars: Readonly<Record<string, string | number>>): string;
```

**Feature text module template** (`src/features/<f>/i18n/`):
```ts
// en-US.ts — SOURCE. Values byte-identical to today's literals (tests + e2e assert English text).
const text = { /* … */ };
export type <F>Text = typeof text;
export default text;

// en-PH.ts
import enUS, { type <F>Text } from "./en-US";
const enPH: <F>Text = { ...enUS };
export default enPH;

// de.ts — first lines exactly:
/** ⚠ Machine-drafted German — needs native review before release. */
import type { <F>Text } from "./en-US";
const de: <F>Text = { /* … */ };
export default de;

// index.ts
import "server-only";
import type { Locale } from "@/i18n/config";
import de from "./de"; import enPH from "./en-PH"; import enUS, { type <F>Text } from "./en-US";
const TEXT: Readonly<Record<Locale, <F>Text>> = { "en-US": enUS, "en-PH": enPH, de };
export type { <F>Text };
export function get<F>Text(locale: Locale): <F>Text { return TEXT[locale]; }
```
Islands import **only** `import type { <F>Text } from "@/features/<f>/i18n/en-US"`.

**Route page template** (when the route has text):
```tsx
import HelpPage from "@/features/support/help/Help.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/help"); // keep: pageMetadataCoverage.test.ts regex
export default async function Page({ params }: LangPageProps) {
    return <HelpPage lang={await routeLocale(params)} />;
}
```
Routes without text yet (docs, home): sync `export default function Page() { return <XPage />; }`.

**Boundary rules for server files** (`*.page.tsx`, server components, `art/*`):
- Import from `"use client"` modules only **components and types**. Never call a function from one (it becomes a client reference).
- Props passed into client components must be serializable: strings, numbers, arrays, plain objects, ReactNode, IconDefinition objects. Never functions or `IconComponent`. Docs `Tabs` usage passes only `id`/`label`/`content` (verified, lines `DatabaseConnection:257,319`, `MiraOrm:278,458`, `GettingStarted:201,519`).

---

## 4. Per-route decisions (evidence → split)

| Route | Today | Forces client (file:line) | Server after B1 | Client island(s) | Feature text in B1? |
|---|---|---|---|---|---|
| `about/cors-setup`, `database-connection`, `getting-started`, `mira-orm`, `money` | 5 `"use client"` views (271/438/614/536/320 lines) | **Nothing.** `window` / `useLiveStream` occur only inside code-sample strings (`Money.view.tsx:242`, `MiraOrm.view.tsx:283-292`). The directive is only there because of `ErrorBoundary` + `DocShell`/`CodeBlock`/`Tabs` | The whole page (`git mv X.view.tsx X.page.tsx`, drop the directive and `ErrorBoundary`; keep V1 glyph classes) | `DocShell`, `CodeBlock`, `Tabs` (shared leaves) | **No.** Prose with inline `<strong>`/`<code>` → units **T-DOCS-0..5** (deferred) |
| `home` | `Home.view.tsx:1` client; `useHome` (`home.hook.ts:101`) is a `useMemo` over static data | `SecurityDemoSection.tsx:25` `useSecurityDemo()`; `Banner.tsx:88`; `Accordion.tsx:57`; `DocShell` | `Home.page.tsx` + all section components; `home.hook.ts` → `home.content.ts` `getHomeContent()` | NEW `SecurityDemo.view.tsx` (`useSecurityDemo` + `LiveDemoPanel`), `Banner`, `Accordion`, `DocShell` | **No** → **T-HOME** (deferred; ≈300 lines of strings + section prose) |
| `about/help` | `Help.view.tsx` client, local Suspense (A1) | `Help.view.tsx:64` `useHelp()` → `help.hook.ts:68` `useSearchParams` (role-scoped articles) | `Help.page.tsx`: wrapper, `HelpHeader`, `HelpFooter`, `<Suspense fallback={<HelpBodySkeleton/>}>` | `Help.view.tsx` (body only, `ErrorBoundary` inside) | **Yes**: header, footer, nav and panel UI strings. Articles (`help.data.tsx`, 1,022 lines of JSX, shared with HelpAssistant on every page) → **T-HELP-ARTICLES** (own planner later, E-2 accepted) |
| `about/changelog` | `Changelog.view.tsx` client, local Suspense | `Changelog.view.tsx:55` `useChangelog()` → `changelog.hook.ts:186`; SUPER_ADMIN controls (client, after auth) | `Changelog.page.tsx`: wrapper + `<Suspense fallback={<ChangelogFallback/>}>` | `Changelog.view.tsx` (whole content; the heading is shared with the fallback) | **Yes**: JSX literals in the view + `components/*.tsx`. Hook toasts and `components/shared/changelogMeta.ts` → **T-HOOK-MSGS** |
| `auth` | `Login.view.tsx` client | `:43` `useAuth`, `:44-58` state + `useHydrated`, `:60-71` effect, `:90-103` interval, `:135` Card shake state | `Login.page.tsx`: fixed wrapper, background `<img>`, blur overlay, centring containers | `Login.view.tsx`: top-left `Logo` + Card + form (`ErrorBoundary` inside) | **Yes**: all form copy + subtitle pool. API error messages are untouched |
| `user/logout` | `Logout.view.tsx` client | `:15-22` `useAuth().logout` in an effect | `Logout.page.tsx` (thin) | `Logout.view.tsx` (spinner + effect) | **Yes**: `signingOut` |
| 8 error routes | `ClientErrorResponses.tsx` (4,145 lines) client | Overrides `:226-257` (`:233` consume-once), smart home `:259-273`, keyframes `:98,308`, countdown `:3476,3483`, effects `:3177,3269`, 523 recovery `:3627+`, `ServerRightDecor:2769-2772` | `art/*` decor + 7 illustrations + `ServerLeftDecor`; `ErrorRoute.page.tsx` | Existing exported components (unchanged API + optional `art`, `cta`, `caption`) | **Yes (ERR-TEXT)**: title / subtitle / cta / caption for 8 codes. 429/523 extended copy (`serviceStatus.copy.ts`) → **T-ERR-SVC** |

---

## 5. Units (file lists, contracts, tests)

### Dependencies and merge order

```
C1+C2 (8d8181d, done) ─┐
V1 committed ──────────┴─▶ B1-0 ─┬─▶ B1-DOCS ─┐   (DOCS + HOME rebase on V1 glyph classes)
                                 ├─▶ B1-HOME ─┤
                                 ├─▶ B1-HELP ─┤
                                 ├─▶ B1-CHLOG ┼─▶ B1-Z
                                 ├─▶ B1-AUTH ─┤
                                 └─▶ B1-ERR-ART ─▶ B1-ERR-TEXT ┘
B2: any time (tests only)
T-*: after B1-Z, independently
```
- Run the six middle units in parallel in **separate worktrees**. Merge in the order DOCS → HOME → HELP → CHLOG → AUTH → ERR-ART.
- **Shared test files** (each unit edits only its own `it` blocks and import lines, using targeted edits):
  - `test/unit/app/appRouteTable.test.tsx`: DOCS (lines 48-52), HOME (line 47)
  - `test/integration/hydration/public-prerender-hydration.test.tsx`: HOME, HELP, AUTH
  - `test/built/export-output.test.ts`: HELP (German help describe block), B2 (protected describe block)
- Resolve the adjacent-line merge conflicts by keeping both sides.

### B1-0 · Foundations (after V1 commits; C1+C2 already in; 21 files)

1. **Baseline first, before any edit:**
   - `bun run build`.
   - Add the script (step 8) and run `bun run report:route-weight -- --json ../plans/b1-route-weight.before.json`.
   - Record `grep -rlE '^"use client"' src | wc -l` (37 at planning time; re-record after V1).
2. MOD `src/components/shared/DocsPage/DocShell.tsx`:
   - Add `"use client"` as line 1.
   - `title` default: `title ?? useOptionalDictionary()?.docs.onThisPage ?? "On This Page"` (import from `@/i18n/LocaleProvider`).
3. MOD `src/components/shared/DocsPage/CodeBlock.tsx`: add `"use client"`; labels from `useOptionalDictionary()?.docs.copy/copied` with fallback `"Copy"` / `"Copied!"`.
4. MOD `src/components/ui/Tabs.tsx`, `src/components/ui/Accordion.tsx`, `src/components/ui/Banner.tsx`: add `"use client"` as line 1 only.
5. MOD `src/i18n/dictionaries/en-US.ts`: add `docs: { onThisPage: "On This Page", copy: "Copy", copied: "Copied!" }`. MOD `de.ts`: `docs: { onThisPage: "Auf dieser Seite", copy: "Kopieren", copied: "Kopiert!" }` (machine-drafted comment). `en-PH.ts` is unchanged (spread).
6. NEW `src/i18n/server.ts`, NEW `src/i18n/format.ts` (§3).
7. MOD `test/helpers/AppRouter.tsx` (on top of C1's committed version). It must render async route pages:
```tsx
const isAsyncFn = (fn: unknown): fn is (p: LangPageProps) => Promise<ReactNode> => Object.prototype.toString.call(fn) === "[object AsyncFunction]";
const rendered = new Map<string, Promise<ReactNode>>();
function renderServerPage(file: string, Page: (p: LangPageProps) => Promise<ReactNode>, lang: Locale): Promise<ReactNode> {
  const key = `${file}|${lang}`; let p = rendered.get(key);
  if (!p) { p = Page({ params: Promise.resolve({ lang }) }); rendered.set(key, p); }
  return p;
}
// buildRoutes: Page: lazy(async () => { const mod = await load(); const P = mod.default;
//   return { default: isAsyncFn(P) ? function ServerPage() { const lang = useLocale(); return <>{use(renderServerPage(file, P, lang))}</>; } : P }; })
```
   Never call sync pages as functions: `[lang]/page.tsx` is a client component that uses hooks. The rest of the file is unchanged, and the `Navigate to="/page-not-found"` text must stay (the `clientErrorResponses.test.tsx` regex checks it).
8. NEW `build/route-weight.ts` (pure node/bun, like `build/csp-origin.ts`):
```ts
export const PUBLIC_ROUTES: readonly string[] = ["home","about/getting-started","about/database-connection","about/mira-orm","about/money","about/cors-setup","about/help","about/changelog","auth","user/logout","bad-request","unauthorized","page-not-found","login-timeout","invalid-token","too-many-requests","service-is-currently-unavailable","signature-mismatch"];
export interface RouteWeight { locale: string; route: string; scripts: number; jsRaw: number; jsGzip: number; inlineScripts: number; inlineBytes: number; htmlBytes: number; rscTxtBytes: number }
export function measureRoute(outDir: string, locale: string, route: string): RouteWeight; // unique <script src> → fs size + zlib.gzipSync; inline = INLINE_SCRIPT_RE bodies; rscTxt = sum of *.txt in route dir; throws Error(`route-weight: ${src} missing — out/ is stale, run bun run build`)
// CLI: --out <dir=out> --locale <en-US> --json <file>; prints a markdown table; plus a "dashboard" row as the protected control
```
   MOD `package.json`: `"report:route-weight": "bun build/route-weight.ts"`.
9. NEW tests:
   - `test/unit/build/routeWeight.test.ts`: tmp-dir fixture; counts unique srcs once; throws on a missing chunk.
   - `test/unit/i18n/routeLocale.test.ts`: `vi.mock("next/navigation", …notFound throws)`; `"de"` → `"de"`; `"xx"` → throws.
   - `test/unit/i18n/formatText.test.ts`: replaces tokens; leaves unknown ones; `"<img onerror>"` passes through as text.
   - `test/unit/i18n/featureTextParity.test.ts`: `import.meta.glob("/src/{features,views}/**/i18n/{en-US,en-PH,de}.ts", { eager: true })`, grouped by dir. Checks:
     - all 3 locale files exist
     - de/en-PH leaf-key shape equals en-US (arrays: length ≥ 1, element type string)
     - no empty strings
     - the `{token}` set is equal per leaf
     - `de.ts` source contains `⚠ Machine-drafted`
     - sibling `index.ts` first statement is `import "server-only";`
     - zero modules is allowed (passes)
   - NEW `test/security/client-feature-text-imports.test.ts`: static scan of `src/**/*.{ts,tsx}`. A file whose first statement is `"use client"` must not value-import (`import type` is allowed):
     - `@/i18n/server`
     - `/i18n(/index)?$` under features or views
     - `/i18n/(en-US|en-PH|de)$`
     - any `*.page` module

     It also asserts that `src/i18n/server.ts` starts with `import "server-only"`, and that no `*.page.tsx` contains `"use client"`.
   - NEW `test/unit/components/serverSafeShared.test.ts`, both checks static source:
     - `SERVER_SAFE` = [Callout, DefRow, WhereToGoNext, Badge, Card, Stepper, Timeline, Progress, Skeleton, Spinner, VersionBadge, typography/*]: no `"use client"`, no `/\buse[A-Z]\w*\(/`, no `/on[A-Z]\w*=\{\s*\(/` (handler closures).
     - `CLIENT_LEAVES` = [DocShell, CodeBlock, Tabs, Accordion, Banner]: first statement is `"use client"`.
10. MOD `Frontend/CLAUDE.md`:
    - §0 "Routes" row: "`page.tsx` renders a server `<Feature>.page.tsx`; client code lives in `<Feature>.view.tsx` (hook caller) or leaf components with their own `"use client"`. Async + `routeLocale(params)` when the page needs text."
    - §0 "Strings" row: add feature text modules (`<feature>/i18n/`, server-only loader, props to islands, never put feature text in the shell dict).
    - §3: add "Step 0 — page shell (`.page.tsx`, server)" and "Feature text"; Step 3 view = client hook caller.
    - §9 tree: `<Feature>.page.tsx`, `<feature>.content.ts`, `i18n/`.
    - §10 naming rows: `.page.tsx`, `.content.ts`, `i18n/<locale>.ts`.
    - Replace "Feature-page text extraction is a follow-up pass" with the rule.
11. NEW `plans/b1-route-weight.md`: before table + directive count.

### B1-DOCS (12 files; rebase on V1 first)

- `git mv` each `src/features/other/{corssetup/CORSSetup,databaseconnection/DatabaseConnection,gettingstarted/GettingStarted,miraorm/MiraOrm,money/Money}.view.tsx` → `.page.tsx`.
- In each:
  - delete `"use client"` and the `ErrorBoundary` import + wrapper (e.g. `CORSSetup.view.tsx:22,267-269`)
  - rename the default export `XView` → `XPage` (`export function XPage()` + `export default XPage`)
  - header comment: "Server Component"
  - no other change; **keep V1's `text-(--*-icon)` glyph classes** (GettingStarted, DatabaseConnection)
- MOD the 5 route `page.tsx` files: `import XPage from "@/features/other/…/X.page"`, sync.
- MOD `test/unit/app/appRouteTable.test.tsx:48-52`: mock paths `.view` → `.page` (factory unchanged; the stub ignores props).
- NEW `test/unit/features/docsPages.server.test.tsx`:
  - each `XPage` via `renderWithProviders` shows its `<h1>`, a `nav` rail ("On This Page"), and the first Tabs label as a button
  - static: no `"use client"` in the 5 files
  - with `renderWithProviders(…, { locale: "de" })` the rail title is "Auf dieser Seite"

### B1-HOME (17 files; rebase on V1 first)

- `git mv src/features/home/home.hook.ts home.content.ts`:
  - `export function getHomeContent(): HomeContent` (body = the current `useMemo` factory body, no React import)
  - rename the type `UseHomeResult` → `HomeContent`
  - keep every exported type and `BADGE_STATUS`
- `git mv Home.view.tsx Home.page.tsx`:
  - no directive, no `ErrorBoundary`
  - `const c = getHomeContent();`, same JSX tree
  - `export function HomePage()` + default
- NEW `src/features/home/SecurityDemo.view.tsx`: `"use client"`; `export default function SecurityDemoView(): ReactElement { const hook = useSecurityDemo(); return <LiveDemoPanel {...hook} />; }`. Keep the existing `LiveDemoPanel` prop API. The spread predates this unit; do not refactor it.
- MOD `components/SecurityDemoSection.tsx`: drop `useSecurityDemo` (`:16,25`) and render `<SecurityDemoView />` where `<LiveDemoPanel {...demo} />` was. It becomes server.
- MOD the type imports `@/features/home/home.hook` → `@/features/home/home.content` in `ArchitectureSection`, `AttackDemoCard`, `CybersecuritySection`, `DefenseLayerCard`, `FaqSection`, `RoadmapSection` (value import of `BADGE_STATUS`), `StatCard`, `SecurityDemoSection`. In `StatCard`, `AttackDemoCard` and `LiveDemoPanel`, keep V1's glyph classes untouched.
- MOD `src/app/[lang]/home/page.tsx`.
- MOD `appRouteTable.test.tsx:47`: mock `@/features/home/Home.page`.
- MOD the hydration test Home case: `<HomePage />`.
- NEW `test/unit/features/home.server.test.tsx`:
  - static: `Home.page.tsx`, `home.content.ts` and every `components/*.tsx` except `LiveDemoPanel.tsx` have no `"use client"` and no `/\buse[A-Z]\w*\(/`
  - `SecurityDemo.view.tsx` starts with `"use client"`
  - render `HomePage` → 10 rail sections, the FAQ accordion toggles (interactive island works), the live demo panel is present
  - `getHomeContent()` returns the same reference shape as before (unit: keys + counts)

### B1-HELP (18 files)

- NEW `src/features/support/help/i18n/{en-US,en-PH,de,index}.ts`, `getHelpText`:
```ts
{ header: { titleLead: "Help ", titleAccent: "Center", subtitle: "Find answers to common questions about CATHERINE" },
  footer: { prompt: "Can't find what you're looking for?", contact: "Contact your system administrator for further assistance." },
  body: { nav: { landmark: "Help categories", heading: "Categories", searchPlaceholder: "Search help…", allCategories: "All Categories" /* + every other JSX/attr literal in HelpCategoryNav.tsx */ },
          panel: { empty: "No articles available.", resultOne: "{count} result for “{query}”", resultMany: "{count} results for “{query}”" /* + rest of HelpArticlePanel.tsx literals */ },
          card: { /* HelpArticleCard.tsx literals */ } } }
```
  - de: `titleLead: "Hilfe"`, `titleAccent: "center"` (renders "Hilfecenter").
  - Excluded: `help.data.tsx`, `HelpFormula.tsx`, `helpSearch.ts`, `helpTelemetry.ts`.
- NEW server-compatible `components/HelpHeader.tsx` (`{ text: HelpText["header"] }`, markup from `Help.view.tsx:27-35`, renders `{titleLead}<span className={GRADIENT_COLOR_TEXT}>{titleAccent}</span>`), `components/HelpFooter.tsx` (`{ text: HelpText["footer"] }`, from `:38-45`), `components/HelpBodySkeleton.tsx` (from `:48-59`).
- NEW `Help.page.tsx`:
  - `export function HelpPage({ lang }: { lang: Locale })` + default
  - `const t = getHelpText(lang);`
  - tree: `<div className={ANIMATE_PAGE_ENTER}><div className="max-w-6xl mx-auto px-4 py-10 font-aumovio space-y-8"><HelpHeader text={t.header}/><Suspense fallback={<HelpBodySkeleton/>}><HelpView text={t.body}/></Suspense><HelpFooter text={t.footer}/></div></div>`
  - This `<Suspense>` is mandatory (only Suspense ancestor; the build fails without it).
- MOD `Help.view.tsx`: `"use client"`; `export interface HelpViewProps { text: HelpText["body"] }`; `export default function HelpView({ text }: HelpViewProps)` → `<ErrorBoundary><HelpBody text={text}/></ErrorBoundary>`. HelpBody: `const hook = useHelp();` `<HelpCategoryNav hook={hook} text={text.nav}/>` `<HelpArticlePanel hook={hook} text={text.panel} cardText={text.card}/>`. Delete the moved header, footer, skeleton and Suspense.
- MOD `HelpCategoryNav.tsx`, `HelpArticlePanel.tsx` (pluralise via `formatText(matchCount === 1 ? resultOne : resultMany, { count, query })`), `HelpArticleCard.tsx`: take the `text` props, no literals left.
- MOD the route page (async template).
- MOD `test/integration/support-help/help-center.test.tsx:56`: `<HelpView text={getHelpText("en-US").body} />` (import from `@/features/support/help/i18n`).
- MOD the hydration test Help case: render `<HelpPage lang="de" />`. Keep the `"Hilfecenter"` assertion; add `expect(html).toContain("Hilfe")`.
- MOD `test/built/export-output.test.ts:162-166`: h1 regex → `/<h1[^>]*>Hilfe<span[^>]*>center<\/span><\/h1>/`. Keep the `"Keeping"` negative.
- NEW `test/unit/features/help.page.test.tsx`: the de page renders the German header and footer; the en page renders "Help Center"; static: `Help.page.tsx` contains `<Suspense` and no `"use client"`.

### B1-CHLOG (15 files)

- NEW `src/features/support/changelog/i18n/*` (`getChangelogText`). Shape:
```ts
{ heading: { titleLead: "Version ", titleAccent: "History", subtitle: "What's changed in this release" },
  actions: { newEntry: "New Entry", cancel: "Cancel", create: "Create Entry", save: "Save Changes", delete: "Delete" },
  modals: { createTitle: "New Changelog Entry", editTitle: "Edit Changelog Entry", deleteTitle: "Delete Entry", deleteLead: "Are you sure you want to permanently delete ", deleteTail: "? This action cannot be undone." },
  form: {…ChangelogForm.tsx}, nav: {…DateJourneyNav.tsx}, panel: {…DateJourneyPanel.tsx}, release: {…ReleaseControl.tsx} }
```
  Excluded: `changelog.hook.ts`, `components/shared/*`.
- NEW server-compatible `components/ChangelogHeading.tsx` (`{ text: ChangelogText["heading"] }`, from `Changelog.view.tsx:33-41`). It is imported by both the page fallback and the view, and is legal in both graphs.
- NEW `components/ChangelogFallback.tsx` (`{ text }`, from `:44-51`).
- NEW `Changelog.page.tsx`: `<div className={ANIMATE_PAGE_ENTER}><Suspense fallback={<ChangelogFallback text={t.heading}/>}><ChangelogView text={t}/></Suspense></div>`. The `<Suspense>` is mandatory (only Suspense ancestor; the build fails without it).
- MOD `Changelog.view.tsx`:
  - `export default function ChangelogView({ text }: { text: ChangelogText })` → `<ErrorBoundary><ChangelogContent text={text}/></ErrorBoundary>`
  - `ChangelogContent` uses `useChangelog()` once and passes `text.<slice>` alongside `hook`
  - delete the local Suspense
- MOD `ChangelogForm`, `DateJourneyNav`, `DateJourneyPanel`, `ReleaseControl`: add the `text` prop.
- MOD the route page.
- NEW `test/unit/features/changelog.page.test.tsx`:
  - signed-out render shows no "New Entry" button, no "Release" control, no modals (security: super-admin UI never in the shell)
  - the de heading renders the German text
  - static: `Changelog.page.tsx` has `<Suspense` and no `"use client"`

### B1-AUTH (16 files)

- NEW `src/features/auth/i18n/*` (`getAuthText`):
```ts
{ login: { title: "Sign in to {app}", subtitles: [/* the 26 entries from signInSubtitles.ts:10-37, verbatim */],
           username: { label: "Username", placeholder: "Username or USER ID", required: "Username is required" },
           password: { label: "Password", placeholder: "Password", required: "Password is required" },
           rateLimit: { title: "Too many sign-in attempts", body: "Please wait {time} before trying again." },
           locked: { title: "Account Permanently Locked", body: "Your account has been locked after too many failed sign-in attempts. Please contact an administrator to reset your password." },
           integrityTitle: "Account Issue Detected", credentialsHint: "Use your {app} account credentials to sign in.",
           submit: { idle: "Sign In", busy: "Signing In…", lockedOut: "Locked out — {time}", accountLocked: "Account Locked" } },
  logout: { signingOut: "Signing out…" } }
```
  - de `subtitles`: ≥ 4 entries, **all the same length** (the reflow rule per locale).
- MOD `signInSubtitles.ts`: delete `SIGN_IN_SUBTITLES`; `export function pickSignInSubtitle(pool: readonly string[], random: () => number = Math.random): string` (returns `pool[Math.floor(random()*pool.length)] ?? pool[0] ?? ""`).
- NEW `Login.page.tsx`: the server shell = `Login.view.tsx:132-143` (wrapper, `<img src={assetSrc(aumovio)}>`, blur overlay) and `:151-155` (container / flex / width divs) wrapping `<LoginView text={getAuthText(lang).login} />`.
- MOD `Login.view.tsx`:
  - `export default function LoginView({ text }: { text: AuthText["login"] })`
  - renders `<ErrorBoundary>` + the top-left `Logo` (`:139-141`) + the Card
  - subtitle: `hydrated ? latched : text.subtitles[0]`, with latch `useState(() => pickSignInSubtitle(text.subtitles))`
  - `localError` state type `"" | "username" | "password"`; messages via `text[localError].required`; the `errorEffect && localError === "username"` checks replace the string compares at `:178,180`
  - all literals → `text` + `formatText(…, { app: APP_NAME, time: formatCountdown(countdown) })`
  - credential handling, `useAuth`, CSRF and the redirect logic are unchanged
- NEW `Logout.page.tsx` → `<LogoutView text={getAuthText(lang).logout} />`. MOD `Logout.view.tsx`: `text` prop, `label={text.signingOut}`.
- MOD the 2 route pages.
- MOD `test/integration/auth/logout-hard-navigation.test.tsx:21`, `test/performance/smartHome.perf.test.tsx` (LoginView renders), and the hydration test Login case (`<LoginPage lang="de" />`): pass text from `getAuthText("en-US"|"de")`.
- NEW `test/unit/features/login.page.test.tsx`:
  - en renders "Sign in to …", validation shows "Username is required" on an empty submit, the card shakes
  - de renders German labels
  - every locale's subtitle pool has a single length
  - static: `Login.page.tsx` has no `"use client"` and contains no `useAuth`, `password` state or `httpClient` (security: no credential logic in the shell)

### B1-ERR-ART (22 files)

- NEW `src/views/errors/art/types.ts`: `export interface ErrorArt { illustration?: ReactNode; left?: ReactNode; right?: ReactNode }` and `export type ErrorArtCode = 400 | 401 | 404 | 422 | 429 | 440 | 498 | 523;`.
- NEW `art/space.tsx` (`SpaceLeftDecor`, `SpaceRightDecor`, `PageNotFoundIllustration`), `terminal.tsx` (+`BadRequestIllustration`), `vault.tsx` (+`UnauthorizedIllustration`), `time.tsx` (+`LoginTimeOutIllustration`), `circuit.tsx` (+`InvalidTokenIllustration`), `queue.tsx` (`QueueLeftDecor`, `QueueRightDecor`, `TooManyRequestsIllustration`), `seal.tsx` (`SealLeftDecor`, `SealRightDecor`, `SignatureMismatchIllustration`), `server.tsx` (`ServerLeftDecor` only).
  - Move verbatim from `ClientErrorResponses.tsx` (ranges `445-2768`, `2966-3022`, `3029-3097`, `3104-3173`, `3185-3265`, `3279-3380`, `3535-3619`, `3824-4040`, `4080-4135`; confirm each by function name).
  - Helpers used by both sides move to `art/shared.ts`.
  - Keep in `ClientErrorResponses.tsx`: `ServerRightDecor`, `ServiceUnavailableIllustration`, `SPARKLES`, `NO_MOTION_HIDDEN`, `CooldownSpinner`.
- NEW `art/index.tsx`: `export function errorArt(code: ErrorArtCode): ErrorArt`. 523 → `{ left: <ServerLeftDecor/> }`; others → `{ illustration, left, right }` per the pairing at `:2959-2961, 3026, 3101, 3182, 3275, 3506-3508, 4063-4065`.
- MOD `ClientErrorResponses.tsx`:
  - `ErrorPageProps` += `art?: ErrorArt`
  - every page passes `illustration={art?.illustration}`, `leftDecor={art?.left}`, `rightDecor={art?.right}`
  - `ServiceUnavailable` uses `art?.left` plus its own client illustration and right decor
  - when `art` is absent, no decor and no illustration (except 523)
  - delete the moved functions and the now-unused imports
  - `useErrorOverrides`, `useSmartHome`, keyframes and countdown are untouched
- NEW `src/views/errors/ErrorRoute.page.tsx`: `export interface ErrorRoutePageProps { code: ErrorArtCode; View: ComponentType<ErrorPageProps> }`, `export function ErrorRoutePage({ code, View }) { return <View art={errorArt(code)} />; }` + default.
- MOD the 8 route `page.tsx` files: `import { BadRequest } from "@/views/errors/ClientErrorResponses"; import ErrorRoutePage from "@/views/errors/ErrorRoute.page";` → `<ErrorRoutePage code={400} View={BadRequest} />`. The component name must stay in the page source (`clientErrorResponses.test.tsx` "imported by a page" check).
- NEW `test/unit/views/errorArt.test.tsx`:
  - static: `art/*.tsx` have no `"use client"`, no `/\buse[A-Z]\w*\(/`, no `on[A-Z]\w*=`, no `Math.random|Date\.now|new Date|window|document`
  - `renderToStaticMarkup` of `errorArt(c)` is identical across two calls for every code
  - `ClientErrorResponses.tsx` no longer defines `SpaceLeftDecor|TerminalLeftDecor|…`
  - `<ErrorRoutePage code={404} View={PageNotFound}/>` renders 2 `aria-hidden` side panels + the h1 "404"
- Existing `test/unit/views/clientErrorResponses.test.tsx`, `serviceUnavailable.recovery.test.tsx` and `test/security/**` must pass **unchanged**. Watch the dark-parity test (`/dark:text-/`); if it relied on decor, stop and escalate rather than edit.
- **Byte gate (E-3 accepted):** after a build, error-route `jsGzip + htmlBytes` (route-weight, en-US) must not exceed the baseline by more than 15%. Otherwise stop and escalate.
- **Completed 2026-12-01:** merged as `53449b8` (unit commit `de773c8`). Error view/security/app tests 398/398, `test:built` 15/15, lint, typecheck, build (88 pages), export Playwright 9/9; all eight error routes passed the byte gate (maximum increase +4.34%).

### B1-ERR-TEXT (after ERR-ART; C2 already in; 10 files)

- MOD `src/i18n/dictionaries/en-US.ts` `errors`: `{ caption: "Error", 400: {title, subtitle, cta: "Start fresh"}, 401: {…, cta: "Return to safety"}, 404: {…, cta: "Beam me home"}, 422: {…, cta: "Start over"}, 429: {…, cta: "Back to home"}, 440: {…, cta: "Sign in again"}, 498: {…, cta: "Get a fresh token"}, 523: { title: SERVICE_PAGE_COPY.defaultTitle, subtitle: SERVICE_PAGE_COPY.defaultSubtitle, cta: SERVICE_PAGE_COPY.goHome } }`.
  - Literal strings, byte-identical to the component defaults (`:2948, 3024, 3099, 3175, 3267, 3473-3524, 4042`, `serviceStatus.copy.ts`).
  - MOD `de.ts` (machine-drafted). `en-PH.ts` is unchanged.
- MOD `ClientErrorResponses.tsx`: `ErrorPageProps` += `cta?: string; caption?: string`. `linkLabel={cta ?? "<current literal>"}`; ErrorLayout caption `codeLabel ?? caption ?? "Error"` (523 keeps its own `codeLabel`).
- MOD `ErrorRoute.page.tsx`: `ErrorRoutePageProps` += `lang: Locale`; `const e = getDictionary(lang).errors;` → `<View title={e[code].title} subtitle={e[code].subtitle} cta={e[code].cta} caption={e.caption} art={errorArt(code)} />`.
- MOD the 8 route pages → async template with `lang`.
- MOD `src/app/providers/NotFoundScreen.tsx`: props += `art?: ErrorArt`; pass `cta={dict.errors[404].cta} caption={dict.errors.caption} art={art}`.
- MOD `GlobalNotFoundApp.tsx`: `art?: ErrorArt` forwarded.
- MOD `src/app/global-not-found.tsx` (on top of C2's committed version): `<GlobalNotFoundApp dictionaries={DICTIONARIES} art={errorArt(404)} />`.
- NEW `test/unit/views/errorCopyParity.test.tsx`:
  - for each code, rendering the component **without props** shows exactly `enUS.errors[code].title/subtitle/cta`
  - `ErrorRoutePage lang="de"` shows the de title
  - `NotFoundScreen` with `art` renders the decor
- `test/security/global-not-found-open-redirect.test.tsx` must pass unchanged (no-prop render).
- **Completed 2026-12-01:** merged as `4747928` (unit commit `49e38d1`). Error view/security/app tests 409/409; typecheck, changed-file ESLint, build (88 pages; largest CSP header 5613 B), `test:built` 15/15, and export Playwright 9/9 pass. Whole-repo lint fails on generated `Frontend/dist/` assets; changed-file ESLint is clean.

### B2 · Protected routes stay client (tests only; 2 files; any time)

- NEW `test/unit/app/protectedBoundary.test.ts` (static):
  1. `src/app/[lang]/(authenticated|admin|super-admin)/layout.tsx`:
     - no `"use client"`
     - contains `import ProtectedRoute from "@/components/routing/ProtectedRoute"` and `<ProtectedRoute role=`
  2. `ProtectedRoute.tsx` first statement is `"use client"`.
  3. Every `page.tsx` under those groups:
     - no `"use client"`
     - no import of `@/i18n/server`, `@/i18n/dictionaries`, a `*.page` module, or a `/i18n` feature loader
     - imports exactly one `@/features/**/<X>.view` whose file starts with `"use client"`
  4. No `src/**` file outside those 9 pages imports `Dashboard.view`, `ChangePassword.view`, `AdminManagement.view`, `LogsManagement.view`, `IntegrityCenter.view`, `DataPurge.view`, `DevDocs.view`, `Architecture.view` or `Runtime.view`.
- MOD `test/built/export-output.test.ts`, protected describe block:
  - `PROTECTED_ROUTE_SENTINELS: Readonly<Record<string, string>>`, one per protected route (9). Executor picks each: an ASCII JSX text literal of ≥ 20 chars from that view's folder where `grep -rnF "<s>" src` hits only that folder (not dictionaries, `help.data.tsx` or docs).
  - Assert:
    - (a) each sentinel appears in ≥ 1 `out/_next/static/**/*.js` (positive control: it is client code)
    - (b) it is absent from **every** `out/**/index.html` and `*.txt` (all routes, public included, so a server shell can never pull protected content)
    - (c) the protected dir count is `≥ 27` (9 routes × 3 locales; today `≥ 21`)
  - Keep the existing `"Keeping"` and user-data assertions.

### B1-Z · Integration + metrics (after all; 4 files)

- NEW `test/built/server-content.test.ts`:
  - per public route, one ASCII sentinel that is unique in src (executor confirms with `grep -rnF`). Suggested:
    - Money "Single-entry is a stated limit"
    - GettingStarted "Regular end-user accounts with Argon2id password hashes"
    - MiraOrm "Integration (scratch table)"
    - Home "Cybersecurity in the Age of AI"
    - CORS "Credentialed CORS"
    - DB: pick one
    - 404 art: a unique ≥ 20-char SVG attribute literal from `art/space.tsx`
  - Each sentinel must be **present** in `out/en-US/<route>/index.html` and **absent** from all `out/_next/static/**/*.js`.
  - The de help/changelog/auth/error pages contain their German heading.
  - help/changelog HTML contains its header and not `"Keeping"`.
  - Every public page's HTML contains no `hidden id="S:` segment (keeps the plain-visible-HTML property C1+C2 established).
- MOD `e2e-out/hydration.spec.ts`: add the 5 docs routes and all 8 error routes (de) to the page set (zero hydration console errors).
- Run route-weight after → `plans/b1-route-weight.md` (before/after table + deltas + directive counts).

### Deferred text-extraction units (each its own dispatch; mark ☐ in the tracker)

| Unit | Scope | Size | Status / note |
|---|---|---|---|
| T-DOCS-0 | NEW `src/i18n/rich.tsx`: `rich(text: string, opts?: { codeClassName?: string }): ReactNode`. Tokens: `**b**` → `<strong>`, `` `c` `` → `<code>`, no nesting, no HTML parsing, no `dangerouslySetInnerHTML`. Test: `"<img onerror=x>"` renders as text. | 2 files | Complete locally; focused tests, typecheck, and ESLint pass. Prerequisite for T-DOCS-1..5 |
| T-DOCS-1 | CORS Setup page → `src/features/other/corssetup/i18n/*`; `CORSSetupPage({ lang })`, async route, code samples unchanged. | 8 files | Complete locally; 40 focused tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (27/27) pass. |
| T-DOCS-2 | Database Connection page → `src/features/other/databaseconnection/i18n/*`; `DatabaseConnectionPage({ lang })`, async route, code samples unchanged. | 8 files | Complete locally; 97 focused tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (28/28) pass. |
| T-DOCS-3 | Getting Started page → `src/features/other/gettingstarted/i18n/*`; `GettingStartedPage({ lang })`, async route, code samples unchanged. | 8 files | Complete locally; 39 focused tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (28/28) pass. Locale parity caught and corrected a non-string optionality flag in the text object; optional row state now remains structural. |
| T-DOCS-4 | Mira ORM page → `src/features/other/miraorm/i18n/*`; `MiraOrmPage({ lang })`, async route, code samples unchanged. | 8 files | Complete locally; 106 focused tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (29/29) pass. Verified all 14 CodeBlock bodies and language props unchanged. |
| T-DOCS-5 | Money page → `src/features/other/money/i18n/*`; `MoneyPage({ lang })`, async route, code samples unchanged. | 5-6 files, large text | Complete locally; 111 focused tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (29/29) pass. Verified all 9 CodeBlock bodies and language props unchanged. |
| T-HOME | `home.content.ts` → `getHomeContent(text: HomeText)` + section literals → `src/features/home/i18n/*` | ≈20 files | Complete locally; 64 Home copy/boundary/hydration/parity tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (30/30) pass. Added optional localized `Banner.dismissLabel`; existing callers retain the default. |
| T-HELP-ARTICLES | `help.data.tsx` (JSX articles, used by HelpAssistant on every page) | own planner later (E-2 accepted) | **Done (option B).** The corpus comes from server-only `getHelpArticles(locale)` and is emitted as static `out/<lang>/help-articles.json` (`app/[lang]/help-articles.json/route.ts`). HelpAssistant lazily fetches it on first open via `helpArticles.store.ts`, with dedupe and loading/error states. `about/help` seeds `HelpArticlesProvider` on the server. The layout-prop delivery was rejected (+52/57 KB HTML on every route). Result: −10.9 KB jsGzip on every route, with other routes' HTML unchanged. |
| T-ERR-SVC | `serviceStatus.copy.ts` + 429 body copy | ≈6 files | Complete locally; 247 locale/boundary/error/hydration/performance tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (30/30) pass. Global 429/523 title, subtitle, CTA, and caption remain in shell dictionaries. |
| T-HOOK-MSGS | toasts and validation in `changelog.hook.ts`, `auth.hook.ts`, `changelogMeta.ts` | ≈8 files | Complete locally; 48 focused auth/changelog/parity/boundary tests, typecheck, changed-file ESLint, static build (88 pages), and `test:built` (30/30) pass. API/server message precedence, validation, and hook result shapes are unchanged. |

---

## 6. Order of work inside each unit (each step verifiable)

1. **B1-0** (after V1 commits):
   - Baseline build + report.
   - Directives on the 5 leaves + the `docs` dict keys → `bun run typecheck && bun run lint && bun run test` green, `bun run build` ✓ (nothing imports them from server yet).
   - `server.ts`/`format.ts` + their tests.
   - AppRouter async support → `bun run test -- test/unit/app test/integration/i18n-shell.test.tsx`.
   - The new security / parity / server-safe tests.
   - CLAUDE.md.
2. **B1-DOCS / B1-HOME:** rebase on V1 → rename + strip (keep V1 glyph classes) → page route → test edits → `bun run build`.
3. **B1-HELP / CHLOG / AUTH:** text module + parity test green → components take text → view → page shell → route → test updates → build.
4. **B1-ERR-ART:** `art/` files + `errorArt` + its test (the component still has its own copies; still green) → switch the component to `art` props and delete the duplicates → `ErrorRoute.page` + routes → build + byte gate.
5. **B1-ERR-TEXT:** dict → props → `ErrorRoutePage` lang → 404 wiring → parity test.
6. **B2:** static test → built test (needs a build).
7. **B1-Z:** last.

---

## 7. Risks and non-obvious constraints

1. **C1+C2 is committed (`8d8181d`); V1 is in flight.**
   - B1 depends on C1's committed `[lang]/error.tsx` (DOCS/HOME drop `ErrorBoundary` because of it), `test/helpers/AppRouter.tsx` and `global-not-found.tsx`.
   - There is no `loading.tsx`, and none is to be added.
   - The plan requires **no** edits to `AppShell.tsx`, `[lang]/layout.tsx`, `index.css`, `error.tsx`, `ErrorBoundary.tsx` or `ErrorFallback.tsx`.
   - B1-0 waits for V1. DOCS/HOME rebase on V1's glyph classes.
2. **Local Suspense is load-bearing.** No `loading.tsx` exists and `AppShell` has no Suspense, so the Help/Changelog `.page.tsx` `<Suspense>` is the only Suspense ancestor of the `useSearchParams` reader. Remove it and `next build` fails with "Missing Suspense boundary" for `useSearchParams()`. Keep it **inside** the server page, wrapping only the client `.view`, so the header and footer stay plain visible HTML (0 `hidden id="S:` segments; B1-Z asserts this).
3. **Server → client prop serialization:** no functions or `IconComponent` into `Tabs`/`Accordion`/`Banner`/`DocShell`. The build fails with "Functions cannot be passed directly to Client Components". Docs and home usages were checked to be clean.
4. **Calling client-module functions from server code** returns client references (runtime error). Server files import only components and types from `"use client"` modules.
5. **AppRouter async detection** relies on native async functions (`[object AsyncFunction]`). Vitest's esbuild keeps them. If the detection ever fails, i18n-shell/appRouteTable tests show blank pages. Do not "fix" it by calling sync client pages as functions (hooks would break).
6. **Bytes trade-off:** server content is duplicated in the HTML markup + inline flight data, and is per locale (no shared JS cache). JS shrinks, HTML grows. CSP: more or larger inline flight scripts mean more hashes per `<location>`. Watch the `verify-export` "largest header … B" line (warns > 8 KB) before and after.
7. **en-US text must be byte-identical** to today's literals: unit tests (`help-center.test.tsx` "Search help…", `logout` /signing out/), e2e (`smart-home.spec.ts`) and the `clientErrorResponses` overrides depend on them.
8. **Login:** string-compared validation (`:178,180`) must become key-based, or translated messages break the field-error wiring. No credential, CSRF or auth call moves to the shell (static export has no runtime server anyway).
9. **Hook-object:** `text` slices go alongside `hook` (CLAUDE.md "view-local" exception). Do not bundle them into the hook. `LiveDemoPanel {...hook}` and Login's `useAuth()` destructuring are pre-existing; do not refactor.
10. **Font Awesome CSS** is injected at runtime by fontawesome-svg-core (no `autoAddCss=false` or `styles.css` import in src). This is pre-existing and unchanged by B1. Flag it for E2/C.
11. **Admin help articles** live in the public client JS chunk (`help.data.tsx`). This is pre-existing static documentation, not per-user data, and B1 does not change it. Note it for E2.
12. **Directive count:** 37 → **37** after B1 core (−6: Home.view + 5 docs views; +1: SecurityDemo.view; +5: DocShell, CodeBlock, Tabs, Accordion, Banner). Accepted under E-1: metrics a–c replace the count.
13. **Shell dict growth:** `docs` (3 keys) + `errors` (8 codes) ride in every page's payload, about 1.5-2 KB raw. Accepted (E-4).
14. **German is machine-drafted** everywhere, with the `⚠ Machine-drafted` header (parity test enforces it).
15. If any existing `test/security/**` or `test/chaos/**` test fails: **stop and escalate**. Never edit them.

### Escalations (all resolved; see "Resolved owner decisions" at the top)

- **E-1 (accepted):** metrics replacing "`"use client"` count drops":
  - (a) public feature-level client boundaries 11 → 6 (`Home`, 5 docs views out; `SecurityDemo.view` in; `Login`, `Logout`, `Help`, `Changelog`, `ClientErrorResponses` stay)
  - (b) client-graph feature LOC: home 2,160 → ≈890; docs 2,179 → 0; errors 4,145 → ≈1,090 client + ≈3,060 server
  - (c) first-load JS gzip per route from `route-weight`
- **E-2 (accepted):** T-HELP-ARTICLES gets its own planner later.
- **E-3 (accepted):** error-art byte gate (+15%); escalate if exceeded.
- **E-4 (accepted):** error copy in the shell dictionary.

---

## 8. Verification

| Unit | Commands / observations |
|---|---|
| B1-0 | `bun run typecheck && bun run lint && bun run test`; `bun run test -- test/security/client-feature-text-imports.test.ts test/unit/i18n test/unit/components/serverSafeShared.test.ts test/unit/build/routeWeight.test.ts`; `bun run build`; `bun run report:route-weight` prints 18 public rows + dashboard; `head -1 src/components/shared/DocsPage/DocShell.tsx` = `"use client";` |
| DOCS | `bun run test -- test/unit/app/appRouteTable.test.tsx test/unit/features/docsPages.server.test.tsx`; `grep -l '"use client"' src/features/other/*/*.page.tsx` → empty; build; `grep -c "Single-entry is a stated limit" out/en-US/about/money/index.html` ≥ 1; `grep -rlF "Single-entry is a stated limit" out/_next/static \| wc -l` = 0 (baseline ≥ 1); `grep -c "Auf dieser Seite" out/de/about/money/index.html` ≥ 1; `git diff <V1-commit> -- <moved files> \| grep -- '-.*text-(--.*-icon)'` → empty (V1 classes kept) |
| HOME | `bun run test -- test/unit/features/home.server.test.tsx test/integration/hydration test/unit/app`; build; `grep -rlF "Cybersecurity in the Age of AI" out/_next/static \| wc -l` = 0; the `out/en-US/home/index.html` count is ≥ 1 |
| HELP | `bun run test -- test/integration/support-help test/unit/features/help.page.test.tsx test/unit/i18n/featureTextParity.test.ts`; build (passes without "Missing Suspense boundary") + `bun run test:built`; `grep -o '<h1[^>]*>Hilfe<span' out/de/about/help/index.html`; `grep -c Keeping out/de/about/help/index.html` = 0; `grep -c 'hidden id="S:' out/de/about/help/index.html` = 0 |
| CHLOG | `bun run test -- test/unit/features/changelog.page.test.tsx`; build; `grep -c "Version" out/en-US/about/changelog/index.html` ≥ 1; signed-out rendered body has no New Entry / Release / modal UI (ignore `<script>` payloads, which serialize the feature-text props); no `hidden id="S:"` stream segment |
| AUTH | `bun run test -- test/unit/features/login.page.test.tsx test/integration/auth test/performance/smartHome.perf.test.tsx test/integration/hydration`; build; `grep -c "Benutzername" out/de/auth/index.html` ≥ 1 (de label) |
| ERR-ART | `bun run test -- test/unit/views test/security test/unit/app`; `git diff --stat -- test/security test/chaos` → empty; build; route-weight error rows within +15%; `bun run test:e2e:out` |
| ERR-TEXT | `bun run test -- test/unit/views/errorCopyParity.test.tsx test/security/global-not-found-open-redirect.test.tsx`; build; the German 404 title shows in `out/de/page-not-found/index.html`; `out/404.html` contains the decor sentinel. Verified: view/security/app 409/409; build + `test:built` 15/15 + export E2E 9/9 |
| T-DOCS-0..5 | `bun run test -- test/unit/i18n/featureTextParity.test.ts test/unit/i18n/rich.test.tsx test/unit/features/corsSetup.i18n.test.tsx test/unit/features/databaseConnection.i18n.test.tsx test/unit/features/gettingStarted.i18n.test.tsx test/unit/features/miraOrm.i18n.test.tsx test/unit/features/money.i18n.test.tsx test/unit/features/docsPages.server.test.tsx test/unit/app/appRouteTable.test.tsx`; `bun run typecheck`; changed-file ESLint; `bun run build`; `bun run test:built -- test/built/server-content.test.ts` |
| T-HOME | `bun run test -- test/unit/i18n/featureTextParity.test.ts test/unit/features/home.i18n.test.tsx test/unit/features/home.server.test.tsx test/security/client-feature-text-imports.test.ts test/integration/hydration/public-prerender-hydration.test.tsx`; `bun run typecheck`; changed-file ESLint; `bun run build`; `bun run test:built -- test/built/server-content.test.ts` |
| T-ERR-SVC | `bun run test -- test/unit/i18n/featureTextParity.test.ts test/security/client-feature-text-imports.test.ts test/unit/views/errorCopyParity.test.tsx test/unit/views/clientErrorResponses.test.tsx test/unit/views/serviceUnavailable.recovery.test.tsx test/unit/views/useErrorOverrides.test.tsx test/integration/hydration/public-prerender-hydration.test.tsx test/performance/smartHome.perf.test.tsx`; `bun run typecheck`; changed-file ESLint; `bun run build`; built 429/523 checks |
| T-HOOK-MSGS | `bun run test -- test/unit/i18n/featureTextParity.test.ts test/security/client-feature-text-imports.test.ts test/unit/features/authHookText.test.tsx test/unit/features/changelogHookText.test.tsx test/unit/features/changelogMeta.test.ts test/integration/auth-login-flow.test.tsx test/integration/auth/logout-hard-navigation.test.tsx test/unit/features/login.page.test.tsx test/unit/features/changelog.page.test.tsx`; `bun run typecheck`; changed-file ESLint; `bun run build` |
| B2 | `bun run test -- test/unit/app/protectedBoundary.test.ts`; `bun run build && bun run test:built`; manual: `for s in <9 sentinels>; do grep -rlF "$s" out --include='*.html' --include='*.txt'; done` → nothing; `grep -rlF "<sentinel>" out/_next/static \| wc -l` ≥ 1 each |
| B1-Z / all | `bun run typecheck && bun run lint && bun run test && bun run build && bun run test:built && bun run test:e2e:out && bun run test:e2e`; `grep -rlE '^"use client"' src \| wc -l` (expect 37 + any V1 delta); `grep -rlE '^"use client"' src/features src/views \| sort` (public ones: `auth/Login.view`, `auth/Logout.view`, `home/SecurityDemo.view`, `support/help/Help.view`, `support/changelog/Changelog.view`, `views/errors/ClientErrorResponses`); `grep -l 'hidden id="S:' out/{en-US,en-PH,de}/{home,about/*,auth}/index.html` → empty; `bun run report:route-weight -- --json ../plans/b1-route-weight.after.json`; compare with `.before.json`; record the `verify-export` largest-header line before and after |

---

## 9. Out of scope

- C1-C4: `error.tsx`, `next/font`, `typedRoutes`, `next/link`. There is no `loading.tsx`; do not add one.
- Any edit to `AppShell.tsx` (no Suspense; do not re-add one), `[lang]/layout.tsx`, `index.css`, `error.tsx`, `ErrorBoundary.tsx`, `ErrorFallback.tsx`.
- V1's glyph tokens and classes (keep as V1 left them; do not restyle).
- The T-* text units (planned above, deferred).
- Hook and toast message strings.
- `help.data.tsx` articles.
- `serviceStatus.copy.ts`.
- Refactoring `LiveDemoPanel`'s spread or Login's `useAuth` destructuring.
- The `[lang]/page.tsx` and `(root)/page.tsx` client redirects.
- The FA CSS config.
- Moving `KEYFRAMES` injection to CSS.
- Protected views (B2 only verifies them).
- Version bump and changelog (E4).

**Hand this plan to `senior-nextjs-engineer` (Sonnet) for implementation.**
