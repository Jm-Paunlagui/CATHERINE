# A1 + A2 Implementation Plan: provider split, no global CSR bailout, hydration-safe Theme/Layout, non-blocking CSRF, server-only dictionaries

Repo `/Users/carolnicole/WebAndCloudDevelopment/CATHERINE/Frontend`, branch `frontend-nextjs-ts`, HEAD `17b989b` (the rename landed in `39f990b`, so `AuthService` / `CsrfService` / `csrfService` already exist). Read-only plan. Nothing was edited. I could not run commands that need a build.

**Coordinator additions folded in:**
- §2b S3 theme-script rules and tamper test.
- D3 tests (a) to (d).
- A test that `out/` has no protected or user data.
- `server-only` on dictionaries and metadata.
- A build check on `NEXT_PUBLIC_*` names.
- `startCrossTabSignoutListener` stays mounted once.
- `BARE_ROUTES` moves to `src/config/routes.ts`.
- S1 is not touched: no edits to `src/hooks/useRequest.ts` or `AuthService.signout`.

---

## 1. Objective

Every public route (`home`, `about/*`, `auth`, error pages, the 404) prerenders its real markup and hydrates with no mismatch. Today they prerender only `LoadingScreen`.

When this is done:
- No provider reads `window`, storage, `matchMedia` or `navigator` during render.
- The theme is applied before first paint by a static, hashed inline script.
- CSRF init runs in the background, and every mutation still waits for a token.
- Each `[lang]` page ships only its own locale's dictionary, passed from a `server-only` loader.
- Protected groups stay client-rendered behind `ProtectedRoute`, with no protected content in `out/**/*.html` or `.txt`.

---

## 0. Evidence: the Next 16.4.6 behaviour this plan relies on

| # | Behaviour | Source (path : line) | What it says |
|---|---|---|---|
| E1 | `useSearchParams` CSR bailout | `node_modules/next/dist/esm/client/components/navigation.js:27-28` → `dist/esm/server/app-render/dynamic-rendering-client.js:53-85` | `useSearchParams()` calls `useDynamicSearchParams`. In a `prerender-legacy` work unit it throws `BailoutToCSRError`, unless `workStore.forceStatic`. With no workStore (tests, browser) it returns early. |
| E2 | Same, from the docs | `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md:82-88,183` | The tree up to the closest `Suspense` becomes client-rendered. Without a Suspense the production build fails. Recommended fix: a local `<Suspense>` around only the reader. |
| E3 | `usePathname` / `useRouter` do not bail out | `navigation.js` `usePathname` → `dynamic-rendering-client.js:15-45` | `useDynamicRouteParams` only hangs for `prerender-client` with fallback params. `prerender-legacy` passes. `useRouter` is plain context. |
| E4 | `force-static` makes search params empty | `docs/01-app/02-guides/caching-without-cache-components.md:104` | `'force-static'` makes `useSearchParams()` return empty values. Rejected (see D-NAV). |
| E5 | Client components are prerendered, then hydrated | `docs/01-app/01-getting-started/05-server-and-client-components.md:109,125-129` and `docs/01-app/02-guides/static-exports.md:55-57` | Client Components plus the RSC payload prerender HTML, and JS hydrates it. In export mode Server Components run at build time only. |
| E6 | Render-time client values cause a mismatch; the recovery loses state | `docs/01-app/02-guides/preventing-flash-before-hydration.md:11,109-113` | "A Client Component that re-renders with client values causes a hydration error." On a mismatch React re-renders from the nearest boundary, so lazy `useState` initialisers run again. This is why consume-once storage reads must be latched (see §3 error pages). |
| E7 | Inline theme script in the root layout | same doc `:246-298` | A `<script dangerouslySetInnerHTML>` in `<head>` of the root layout sets `data-theme` before paint. `<html suppressHydrationWarning>` is required. |
| E8 | CSP: no nonce under static export | `docs/01-app/02-guides/content-security-policy.md:181` | Nonces need dynamic rendering, so hashes are the only option. `build/verify-export.ts:39` (`INLINE_SCRIPT_RE`), `:54-62` (sha256 of every inline body) and `:101-121` (per-page `<location>` = page hashes ∪ site-wide hashes from `index.html` / `404.html`) already hash any inline script, including a new one. |
| E9 | `server-only` | `docs/01-app/01-getting-started/05-server-and-client-components.md:562-602` | A client import becomes a build-time error. Next handles it internally, so installing the npm package is optional. |
| E9a | `server-only` types and resolution | `node_modules/next/types/global.d.ts:57` declares the module. `node_modules/next/dist/compiled/server-only/package.json` maps export condition `react-server` → `empty.js`, default → `index.js`, which throws. | The package is **not** in `node_modules/server-only`. Vitest resolves bare imports itself, so it needs an alias to `next/dist/compiled/server-only/empty.js`. |
| E10 | Telemetry POST without a CSRF header is exempt by design | `Backend/src/app.ts:134-141` | `CSRF_EXEMPT_PATHS = ["/api/v1/csrf", "/api/v1/metrics/frontend"]`. This is the only mutating request that bypasses HttpClient (`src/utils/frontendMetrics.ts:119`). The invariant test scopes it as a documented exemption. |

---

## 2. Architecture decisions

| Decision | Choice | Why | Alternative rejected |
|---|---|---|---|
| **D-NAV: search params** (D1) | `NavigationAdapter` loses `search` and gains imperative `readQuery(): string`. A new hook `useAdapterQuery()` in `adapter.tsx` reads `MemoryQueryContext` (tests) or else Next `useSearchParams()`. Only `@/lib/navigation` `useSearchParams()` calls it. `useLocation()` loses `search` and gains `readSearch(): string` (`"?a=1"` or `""`) for effects and handlers. | The provider no longer reads search, so the global bailout disappears (E1, E3). Only the 4 hooks that need reactive search can bail, and they sit under local Suspense (E2). | `export const dynamic = "force-static"` (E4): search is empty in the HTML but real on the client, so render-from-URL either mismatches or, in `help.hook.ts:73-74,184-196`, the empty first pass wipes `?category`/`?q` from the URL. Also rejected: `useSyncExternalStore` over `window.location.search`, because Next `router.replace` updates the URL asynchronously, so there is no reliable change signal. |
| Who reads reactive search | `help.hook.ts:68`, `changelog.hook.ts:186` (public, so they get local Suspense in the view), `devdocs.hook.ts:69`, `useSystemMap.ts:125` (protected, never rendered during prerender because `ProtectedRoute` is "checking"). | — | — |
| Non-reactive search readers | `LocaleSwitcher.tsx:58`, `ServerLockGuard.tsx:22` / `useOutageRedirect.ts:39`, `ProtectedRoute.tsx:46`. All use it only in a handler or effect, so they switch to `readSearch()`. `ProtectedRoute` moves last-location recording into a child `<RecordLastLocation>` that is rendered only when `status === "allowed"` and uses reactive `useSearchParams()`. That keeps "re-record on a query change" and never runs in prerender. | — | — |
| **Provider tree** | Server `[lang]/layout.tsx` → `LocaleProvider({locale, dict})` (client, props from the server) → `AppProviders` (client) = `NextNavigationProvider` → `ClientProviderChain` (exported) = `ThemeProvider` → `CsrfProvider` → `<CsrfBootRedirect/>` + `LayoutProvider` → `VersionProvider` → `ErrorBoundary` → `AppShell`. No Suspense at the top. | The contract is `LocaleProvider({ locale, dict })`. Exporting `ClientProviderChain` lets tests and the hydration harness mount the real chain under `MemoryNavigationProvider`. | Keeping `LocaleProvider` inside `AppProviders` would make `AppProviders` receive the dict as a prop, which is an extra hop and not what the contract says. |
| **Rendering per route** | Static (SSG, export) for all. Public pages: real markup. Protected groups: the HTML contains the `LoadingScreen` from `ProtectedRoute`'s initial `"checking"` state. `[lang]/page.tsx` and `(root)/page.tsx` render `null` and redirect client-side (unchanged). | D2. Protected children never render at build time. | — |
| **Initial state of each client provider during prerender and hydration** | Theme: `getServerThemePrefs()` = `{mode: ENV_THEME_MODE, transparency: true, palette: "aumovio-orange", customColor: null}`, system theme `"light"`. Layout: `ENV_DEFAULT` (from `NEXT_PUBLIC_LAYOUT_MODE`, inlined at build so server and client agree). Csrf: `{csrfToken: null, loading: true, error: null, errorDetail: null, isInitialized: false}` (unchanged). Version: `{version: APP_VERSION, resolved: false}` until hydrated. Navigation: `usePathname()` only. Locale: props. `useNav`: `{user: null, isLoading: true}` (unchanged), so the chrome renders its loading skeleton. | Every value is a build-time constant, so the server equals the client's first hydration pass. | Lazy `useState(loadFromStorage)`: mismatch (E6). |
| **Mechanism for applying browser values** | `useSyncExternalStore(subscribe, readClient, readServer)`: hydration uses `readServer`, then React re-renders with `readClient` (no mismatch). DOM writes (`data-theme`, `data-transparency`, palette vars) sit in `useLayoutEffect` gated on `useHydrated()`. Persisting happens **only in setters**, never in effects. | Precedent in the repo (`NotFoundScreen.tsx:29`, `useServerStatus.ts`). It complies with the react-hooks `set-state-in-effect` rule (`eslint.config.ts` uses `reactHooks.configs.flat.recommended`). | Setting state from storage in a mount effect: blocked by the lint rule, and the first-commit persist effect would overwrite stored prefs with defaults. |
| **D4: theme pre-paint** | A static `THEME_BOOT_SCRIPT` constant in `src/app/themeBootScript.ts`, rendered in `<head>` of `[lang]/layout.tsx` **and** `global-not-found.tsx`. It sets only `document.documentElement.dataset.theme`. Palette CSS vars, `data-transparency` and the layout mode apply after hydration. | S3 limits the script to `dataset.theme`. `verify-export` hashes it automatically (E8): the `[lang]` pages per location, the 404 as a site-wide hash. | Interpolating `NEXT_PUBLIC_THEME` into the script would break "no interpolated values". |
| Flash trade-offs (stated) | (1) Palette override users see the aumovio-orange accent until JS hydrates. (2) `transparency: false` users see blur until hydration. (3) Users whose stored `aumovio-layout` differs from `NEXT_PUBLIC_LAYOUT_MODE` see the default chrome, then a swap (layout shift). (4) If `NEXT_PUBLIC_THEME` is `light`/`dark` (currently `system` in `.env` / `.env.example`), first-visit users without stored prefs get system, then env. (5) `isDark`-dependent icons and images show light until hydration. | — | Removing (3) needs a `data-layout` script plus CSS. That is outside S3, so it is escalated (§5). |
| **D3: CSRF** | `CsrfGate` is deleted. `<CsrfBootRedirect/>` renders `null` and keeps the 429 → `/too-many-requests` (stash throttle payload) and other-failure → `/service-is-currently-unavailable` hard redirects, computed **in the effect**. HttpClient is unchanged: it already awaits `ensureTokenReady()` and rejects tokenless (`HttpClient.ts:192-203`). | D3. Concurrent fetches are already de-duplicated by `_fetchPromise` (`CsrfService.ts:354-364`), and `ensureTokenReady` re-fetches after a failed init (`:243-258`). | — |
| **Boot ordering guard (new, non-obvious)** | `CsrfService.startBoot()` / `whenBootSettled()`. `AuthService.isAuth()` waits for the boot to settle before `GET auth/me`. If the boot failed: on a boot error route return `false` without touching storage, otherwise return a never-resolving promise (a hard redirect is in flight; same idiom as the 498/440 handling at `AuthService.ts:217-223`). | The old `CsrfGate` guaranteed that no `isAuth` ran before CSRF succeeded. Without it, an outage at boot makes `auth/me` fail, which `removeItem("user_session")` (`AuthService.ts:230`) treats as a local sign-out, and `ProtectedRoute` flashes `/unauthorized` before the 523 redirect. | Gating only `ProtectedRoute`: the public chrome (`useNav`) would still drop the session hint. |
| **Mutation path** | Unchanged: Axios `httpClient` only (static export has no Server Actions or Route Handlers). | §0 constraints. | — |
| **Streaming / Suspense** | No top-level Suspense. Local `<Suspense>` in `Help.view.tsx` (fallback: static header + `Skeleton`) and `Changelog.view.tsx` (fallback: static heading + `Skeleton`). The `AppShell` `<Suspense fallback={<PageLoader/>}>` stays as the safety net. `GlobalNotFoundApp` loses its Suspense. | E2. The heading ships in the HTML; only the search-dependent body is CSR. | — |
| **A2: dictionaries** | `src/i18n/dictionaries/index.ts` and `src/i18n/metadata.ts` start with `import "server-only"`. A client-safe `src/i18n/types.ts` (type `Dictionary`) and `src/i18n/title.ts` (`formatPageTitle`, `TITLE_SEPARATOR`, `PageRoute`). The layout passes `getDictionary(lang)`. The 404 receives `getAllDictionaries()` (the locale is only known on the client). The `LocaleContext` default becomes `null`, so there is no en-US fallback bundled. | E9. A2 acceptance requires the en-US-only phrase to be absent from `out/_next/static`. | Keeping the en-US default context: en-US would ship in every client chunk. |
| **Secret boundary** | Dictionaries are public UI text. They now travel in each page's RSC payload, about 5 KB, which is public anyway. No env, token or storage value is rendered at build. New check: `NEXT_PUBLIC_*` names must not match `/SECRET\|TOKEN\|KEY\|PASSWORD/i` (allow-list `NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL`, see §5). | §2b. | — |
| **LoadingScreen role after the change** | Used only by `ProtectedRoute` (`status === "checking"`), so it is the prerendered body of protected routes. It is no longer used at boot or in `AppProviders` / `CsrfGate`. It is already deterministic (`LoadingScreen.tsx:97-125` identity order, then shuffle in an effect). | — | — |
| **AppShell / Navbar / Sidebar prerender** | They render signed-out **loading-skeleton chrome**. `useNav` starts with `isLoading: true` (`useNav.ts:70-71`): Navbar shows "Loading…" pulse items (`Navbar.tsx:185`) and an avatar placeholder (`:277`). Sidebar shows public links with `isAuth = false` (`Sidebar.tsx:318`). Layout mode is `ENV_DEFAULT`. `BARE_ROUTES` uses `usePathname`, so it is deterministic. There is no wrong signed-in chrome, because the user is never known at build. Skeleton → real chrome after `isAuth` (same as today after `CsrfGate`). | — | Rendering signed-out chrome without a skeleton: a signed-in user would see signed-out chrome flash. |

---

## 3. File-by-file plan

Paths are relative to `Frontend/`. "May import" and "must not import" are binding.

### 3.1 Routes module (coordinator item 2)

**NEW `src/config/routes.ts`**
- Pure: no React, no "use client".
- Moved verbatim from `AppShell.tsx:26-42`:
  - `export const BARE_ROUTES: readonly string[] = [...]` (keep exactly this declaration text; the test regex depends on it)
  - `export const NAVBAR_ONLY_ROUTES: readonly string[] = []`
  - `export function isBareRoute(pathname: string): boolean`
  - `export function isNavbarOnlyRoute(pathname: string): boolean`
- Add `export function isBootErrorRoute(appPath: string): boolean`. It is true when `appPath` starts with `ERROR_PAGE_ROUTES[523]` or `ERROR_PAGE_ROUTES[429]`, and is the logic moved from `AppProviders.tsx:106-110`.
- May import `@/constants/httpStatus` only.

**MOD `src/components/layout/AppShell.tsx`**: delete lines 26-42. Use `import { isBareRoute, isNavbarOnlyRoute } from "@/config/routes"` and re-export `export { BARE_ROUTES, NAVBAR_ONLY_ROUTES, isBareRoute, isNavbarOnlyRoute } from "@/config/routes";` so existing imports keep working.

**MOD `src/lib/auth/crossTabSignout.ts:13`**: `import { isBareRoute } from "@/config/routes";`. Lib must not import components.

**MOD `test/unit/views/clientErrorResponses.test.tsx:41,204-205`**: `APP_SHELL` → `ROUTES_MODULE = path.resolve(HERE, "../../../src/config/routes.ts")`. Keep the same regex. Message `"BARE_ROUTES not found in src/config/routes.ts"`.

### 3.2 Public-env guard (§2b A2)

**NEW `build/public-env-guard.ts`** (pure, like `build/csp-origin.ts`):
```ts
export const PUBLIC_ENV_SECRET_RE = /SECRET|TOKEN|KEY|PASSWORD/i;
export const PUBLIC_ENV_ALLOW: ReadonlySet<string> = new Set(["NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL"]); // a URL, not a credential
export function findSecretLikePublicEnvNames(names: Iterable<string>, allow: ReadonlySet<string> = PUBLIC_ENV_ALLOW): string[];
```
It returns the sorted names that start with `NEXT_PUBLIC_`, match the regex and are not allow-listed.

**MOD `next.config.ts`**: after `assertApiBaseUrl()`, add `assertNoSecretLikePublicEnv()`. It throws `Error("NEXT_PUBLIC_* is inlined into the browser bundle; these names look like secrets: …")` when `findSecretLikePublicEnvNames(Object.keys(process.env))` is non-empty. It runs in every `NODE_ENV`.

### 3.3 A2 i18n

**NEW `src/i18n/types.ts`**: `export type { Dictionary } from "./dictionaries/en-US";`. Type-only, client-safe.

**NEW `src/i18n/title.ts`**:
- Pure, client-safe.
- Moved from `metadata.ts:14-27`: `PageRoute`, `TITLE_SEPARATOR`, `formatPageTitle(dict: Dictionary, route: PageRoute): string`.
- Imports type from `./types` only.

**MOD `src/i18n/dictionaries/index.ts`**:
- First line `import "server-only";`.
- Keep `getDictionary(locale: Locale): Dictionary`.
- Add `export function getAllDictionaries(): Readonly<Record<Locale, Dictionary>>` (returns `DICTIONARIES`).
- Update the header comment (server-only; the client receives a dict via props).

**MOD `src/i18n/metadata.ts`**:
- First line `import "server-only";`.
- Import `PageRoute`, `TITLE_SEPARATOR`, `formatPageTitle` from `./title` and re-export them, so tests that import them from metadata keep working.
- The rest is unchanged.

**MOD `src/i18n/nav.ts:11`**: `import type { Dictionary } from "./types";`

**MOD `src/i18n/LocaleProvider.tsx`**:
```ts
"use client";
import type { Dictionary } from "./types";            // NEVER ./dictionaries
export interface LocaleProviderProps { locale: Locale; dict: Dictionary; children: ReactNode }
export function LocaleProvider({ locale, dict, children }: LocaleProviderProps): ReactElement; // memo [locale, dict]
export function useLocale(): Locale;                       // ctx?.locale ?? DEFAULT_LOCALE
export function useDictionary(): Dictionary;               // throws Error("useDictionary: no LocaleProvider mounted ([lang]/layout.tsx in the app, renderWithProviders in tests).")
export function useOptionalDictionary(): Dictionary | null;
```
`createContext<LocaleContextValue | null>(null)`.

**MOD `src/app/global-not-found.tsx`**:
- Add `<head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} /></head>`.
- `const DICTIONARIES = getAllDictionaries();`, then `<GlobalNotFoundApp dictionaries={DICTIONARIES} />`.
- Update the header comment ("No inline <script>" becomes "only the static, hashed theme boot script").

**MOD `src/app/providers/GlobalNotFoundApp.tsx`**:
- `export default function GlobalNotFoundApp({ dictionaries }: { dictionaries: Readonly<Record<Locale, Dictionary>> }): ReactElement`.
- Tree: `NextNavigationProvider` → `ThemeProvider` → `NotFoundScreen dictionaries={dictionaries}`.
- Remove the Suspense. Import types from `@/i18n/types`.

**MOD `src/app/providers/NotFoundScreen.tsx`**:
```ts
export interface NotFoundScreenProps { dictionaries?: Readonly<Partial<Record<Locale, Dictionary>>> }
export function NotFoundScreen({ dictionaries }: NotFoundScreenProps = {}): ReactElement
```
- `const hydrated = useHydrated();`
- `const locale = hydrated ? (urlLocale ?? preferred) : DEFAULT_LOCALE;` This fixes the mismatch: the prerender is en-US and the URL locale is known only on the client.
- `const dict = dictionaries?.[locale] ?? ambient;` where `ambient = useOptionalDictionary()`. If both are null, throw (developer error).
- Render `<LocaleProvider locale={locale} dict={dict}>`.
- `formatPageTitle` comes from `@/i18n/title`.
- The `document.documentElement.lang` effect stays.
- Must not import `@/i18n/dictionaries` or `@/i18n/metadata`.

### 3.4 Navigation (D1)

**MOD `src/lib/navigation/adapter.tsx`**:
```ts
export interface NavigationAdapter {
  pathname: string;
  /** Current query WITHOUT "?", read at call time. Effects/handlers only — never in render. */
  readQuery(): string;
  push(href: string): void; replace(href: string): void; back(): void;
  prefetch?(href: string): void; action?: "POP" | "PUSH" | "REPLACE";
}
const MemoryQueryContext = createContext<string | null>(null);   // not exported from index
/** Reactive query. Under Next it reads next/navigation useSearchParams → CSR-bails during prerender: callers need a local <Suspense>. */
export function useAdapterQuery(): string; // const m = useContext(MemoryQueryContext); const n = useNextSearchParams(); return m ?? n?.toString() ?? "";
export function NextNavigationProvider({ children }: { children: ReactNode }): ReactElement; // NO useNextSearchParams; readQuery: () => window.location.search.replace(/^\?/, ""); memo deps [router, pathname]
export function MemoryNavigationProvider(props): ReactElement; // value.readQuery = () => search; wraps children in <MemoryQueryContext.Provider value={search}>
```
Update the doc comment on line 38: "No Suspense needed."

**MOD `src/lib/navigation/index.tsx`**:
```ts
export interface AppLocation { pathname: string; hash: string; state: unknown; locale: string;
  /** "?a=1" or "" — read at call time (effects/handlers). Reactive reads: useSearchParams(). */
  readSearch(): string; }
export function useSearchParams(): [URLSearchParams, SetSearchParams]; // query = useAdapterQuery(); params memo [query]; setParams: prev = new URLSearchParams(query); deps [nav, query]
```
- `useLocation` builds `readSearch` with `useCallback` over `nav.readQuery` (deps `[nav]`).
- Header comment: state that `useSearchParams` is the only Suspense-requiring hook.

**MOD `src/components/ui/LocaleSwitcher.tsx:58-63`**: `const { pathname, readSearch } = useLocation();` and in the handler `hrefForLocale(pathname, readSearch(), next)`.

**MOD `src/components/shared/serverStatus/ServerLockGuard.tsx:22-24`** and **`useOutageRedirect.ts:29-49`**:
- Args become `{ shouldRedirect: boolean; onOutageRoute: boolean; pathname: string; readSearch: () => string }`.
- Inside the effect: `returnToFor(pathname, readSearch())`.
- Deps: replace `search` with `readSearch`.

**MOD `src/components/routing/ProtectedRoute.tsx`**:
- Drop `search` and the `useEffect` at 51-53.
- Add an internal `function RecordLastLocation({ userId }: { userId: string | number }): null`. It uses `useLocation().pathname` and `useSearchParams()[0].toString()` and calls `recordLastLocation(path + (qs ? "?" + qs : ""), userId)` in an effect with deps `[path, qs, userId]`.
- When allowed, render `<>{verifiedUserId != null && <RecordLastLocation userId={verifiedUserId} />}{children}</>`.

**MOD `src/features/support/help/Help.view.tsx`**:
- New internal `HelpHeader()`, holding the static h1 and subtitle moved from lines 29-34.
- `HelpView`: `<ErrorBoundary><div …><HelpHeader/><Suspense fallback={<HelpBodySkeleton/>}><HelpBody/></Suspense><HelpFooter/></div></ErrorBoundary>`.
- `HelpBody` is the current content without header and footer, and uses `useHelp()`.
- `HelpBodySkeleton` uses `@/components/ui/Skeleton` (with matching `dark:` styling).

**MOD `src/features/support/changelog/Changelog.view.tsx`**:
- Extract `ChangelogHeading()` (h1 "Version History" plus subtitle, from lines 38-41). It is used inside `ChangelogContent` and in the fallback.
- Export `<Suspense fallback={<><ChangelogHeading/><Skeleton …/></>}><ChangelogContent/></Suspense>` (inside the existing ErrorBoundary, if there is one).

### 3.5 Hydration-safe providers and render paths

**NEW `src/hooks/useHydrated.ts`**: `export function useHydrated(): boolean`, implemented as `useSyncExternalStore(subscribeNoop, () => true, () => false)`. JSDoc: false during prerender and the hydration pass, true after (and on any client-only mount).

**NEW `src/contexts/theme/themeStore.ts`** (no React, no "use client"; browser access only inside functions):
```ts
export const PERSONALIZE_KEY = "aumovio-personalize"; export const LEGACY_KEY = "aumovio-theme";
export interface ThemePrefs { readonly mode: ThemeMode; readonly transparency: boolean; readonly palette: string; readonly customColor: string | null }
export function parseThemePrefs(personalizeRaw: string | null, legacyRaw: string | null): ThemePrefs; // EXACT rules of today's loadPrefs (ThemeContext.tsx:25-49) incl. NEXT_PUBLIC_THEME fallback
export function getServerThemePrefs(): ThemePrefs;   // frozen parseThemePrefs(null, null)
export function readThemePrefs(): ThemePrefs;        // reads both keys (try/catch); returns the SAME object while both raw strings are unchanged (cache key = raw pair); memory override when storage throws
export function writeThemePrefs(next: ThemePrefs): void; // memory override + localStorage set PERSONALIZE_KEY (JSON) and LEGACY_KEY (mode) in try/catch + notify
export function subscribeThemePrefs(cb: () => void): () => void;
export function readSystemTheme(): ResolvedTheme;    // matchMedia("(prefers-color-scheme: dark)")
export function subscribeSystemTheme(cb: () => void): () => void; // mql "change"
export function getServerSystemTheme(): ResolvedTheme; // "light"
```

**MOD `src/contexts/theme/ThemeContext.tsx`**:
- Add `"use client"`.
- `prefs = useSyncExternalStore(subscribeThemePrefs, readThemePrefs, getServerThemePrefs)`; `system = useSyncExternalStore(subscribeSystemTheme, readSystemTheme, getServerSystemTheme)`; `resolved = prefs.mode === "system" ? system : prefs.mode`; `hydrated = useHydrated()`.
- Delete `loadPrefs`, `getSystemTheme`, the `prevMode` adjust block, the mql effect, and the persist effect (lines 88-99).
- Three `useLayoutEffect`s, each starting with `if (!hydrated) return;`: `data-theme = resolved`; `data-transparency`; palette apply/clear (logic from 112-123).
- Setters keep the `ThemeContextValue` types (`Dispatch<SetStateAction<…>>`). Each computes from `readThemePrefs()` and calls `writeThemePrefs({...cur, field})`. `toggle` cycles as today.
- Value memo is unchanged in shape.

**NEW `src/contexts/layout/layoutStore.ts`**: same pattern. `LAYOUT_KEY`, `getServerLayout(): LayoutMode` (= `ENV_DEFAULT`), `readLayout()`, `writeLayout(mode)`, `subscribeLayout(cb)`. The memory override is used only when storage throws.

**MOD `src/contexts/layout/LayoutContext.tsx`**:
- Add `"use client"`.
- `layout = useSyncExternalStore(subscribeLayout, readLayout, getServerLayout)`.
- `setLayout(mode)` → `writeLayout` (validate `top|sidebar`); `toggleLayout` → `writeLayout(readLayout() === "top" ? "sidebar" : "top")`.
- Delete the persist effect. `sidebarOpen` stays `useState(false)`.
- Memoise the value. The exported API is unchanged.

**MOD `src/contexts/version/VersionContext.tsx`**:
- Add `"use client"`.
- `const hydrated = useHydrated();`
- The context value exposes `version: hydrated ? version : APP_VERSION` and `resolved: hydrated && resolved`.
- The module-level `cachedVersion = readStoredVersion()` at line 92 stays (it is `try` guarded, so `null` on the server).

**MOD `src/contexts/security/CsrfContext.tsx`**:
- Add `"use client"`.
- Init calls `csrfService.startBoot()` instead of `initialize()` at line 57.
- Nothing else changes (`useCsrf` shape kept for `CsrfBootRedirect`).

**MOD `src/lib/security/CsrfService.ts`** (add only; do not change `clearToken`, which S1 / crossTabSignout depend on):
```ts
private _bootPromise: Promise<boolean> | null = null;
/** Boot-time init (CsrfProvider mount). Same result/rejection as initialize(); records settle state. */
async startBoot(): Promise<string>;            // const p = this.initialize(); this._bootPromise = p.then(() => true, () => false); return p;
/** null when no boot started in this document; resolves true (token ready) / false (boot failed). Never rejects. */
whenBootSettled(): Promise<boolean> | null;
/** Test-only. */
_resetBootForTests(): void;
```

**MOD `src/lib/auth/AuthService.ts` `isAuth()` only** (lines ~196-201; S1 owns `signout`, which this does not touch):
Inside the `_pendingAuthRequest` IIFE, before `httpClient.get("auth/me")`:
```ts
const boot = csrfService.whenBootSettled();
if (boot && !(await boot)) {
  if (isBootErrorRoute(currentAppPath())) { _pendingAuthRequest = null; return false; } // no storage writes
  return new Promise<never>(() => {}); // CsrfBootRedirect is hard-navigating
}
```
- Imports: `isBootErrorRoute` from `@/config/routes`, `currentAppPath` from `@/lib/navigation/hard`. No cycle: CsrfService imports neither.
- Update the JSDoc steps.

**NEW `src/app/providers/CsrfBootRedirect.tsx`**:
- `"use client"`; `export function CsrfBootRedirect(): null`.
- Reads `useCsrf()`. One effect with deps `[error, errorDetail, isInitialized]`:
  - Return if `isInitialized` or `!error`, or if `isBootErrorRoute(currentAppPath())`.
  - On 429: `stashErrorPagePayload(buildThrottlePayload(errorDetail, currentAppPathWithSearch()))` then `hardReplace(ERROR_PAGE_ROUTES[429])`.
  - Otherwise `hardReplace(ERROR_PAGE_ROUTES[523])`.
- There is no `window` read in render.

**MOD `src/app/providers/AppProviders.tsx`**:
- Delete `CsrfGate`, `MIN_LOADING_MS`, the `Suspense` / `LoadingScreen` imports and the `locale` prop.
- Keep `startTelemetry` and its helpers verbatim, and **both** effects in `AppProviders`: `useEffect(() => { startTelemetry(); }, [])` and `useEffect(() => startCrossTabSignoutListener(), [])`. That keeps a single mount, because `AppProviders` mounts once per document under the root layout.
- Exports:
```ts
export function ClientProviderChain({ children }: { children: ReactNode }): ReactElement; // Theme → Csrf → <CsrfBootRedirect/> + Layout → Version → ErrorBoundary → AppShell
export default function AppProviders({ children }: { children: ReactNode }): ReactElement; // effects + <NextNavigationProvider><ClientProviderChain>{children}</ClientProviderChain></NextNavigationProvider>
```
- Header comment: the new chain, and the note "no Suspense; useSearchParams readers bring their own".

**NEW `src/app/themeBootScript.ts`**: a single exported string literal, with no imports and no template literal:
```ts
export const THEME_BOOT_SCRIPT =
  '(function(){var d=document.documentElement,m=null,r=null;try{r=localStorage.getItem("aumovio-personalize");if(r!==null){m=JSON.parse(r).mode}}catch(e){r=null;m=null}if(r===null){try{m=localStorage.getItem("aumovio-theme")}catch(e){m=null}}if(m!=="light"&&m!=="dark"){try{m=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){m="light"}}d.dataset.theme=m})()';
```
- It is equivalent to `parseThemePrefs` except for the `NEXT_PUBLIC_THEME` fallback (trade-off 4).
- It reads only those two keys, uses no innerHTML, and makes no network call.

**MOD `src/app/[lang]/layout.tsx`**:
```tsx
return (
  <html lang={lang} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} /></head>
    <body>
      <LocaleProvider locale={lang} dict={getDictionary(lang)}>
        <AppProviders>{children}</AppProviders>
      </LocaleProvider>
    </body>
  </html>
);
```
- Imports `getDictionary` from `@/i18n/dictionaries` (server).
- Keep `generateStaticParams`, `dynamicParams`, `generateMetadata` and `viewport`.
- Do **not** add `dynamic = "force-static"`.

**MOD `src/views/errors/ClientErrorResponses.tsx`**:
- `useErrorOverrides` (lines 215-235): `const hydrated = useHydrated(); const [latched] = useState<ErrorPagePayload | null>(consumeErrorPagePayload);` (consumes once and survives the hydration pass). `payload` derives from `hydrated ? latched : null`.
- Extend `ErrorOverrides` with `hydrated: boolean` and `latched: ErrorPagePayload | null` (the code-matched, ungated payload).
- `TooManyRequests` (line ~3455): seed `useState(() => resolveRetryAfter(retryAfterProp, state, overrides.latched))`. Render the countdown as `hydrated ? remaining : resolveRetryAfter(retryAfterProp, null, null)`.

**MOD `src/features/auth/Login.view.tsx:49`**: `const [latchedSubtitle] = useState(pickSignInSubtitle); const signInSubtitle = hydrated ? latchedSubtitle : SIGN_IN_SUBTITLES[0];`

**MOD `src/components/shared/HelpAssistant/useHelpAssistant.ts`**: return `showHint: hydrated && showHint` at line 455. The internal effect at line 432 keeps the raw value.

**MOD `src/components/layout/Footer.tsx:23`**: put `suppressHydrationWarning` on the `<p>` (build year vs runtime year; React's documented escape for timestamps).

### 3.6 Tests, config and helpers

**MOD `vitest.config.ts`**:
- `resolve.alias` add `"server-only": fileURLToPath(new URL("./node_modules/next/dist/compiled/server-only/empty.js", import.meta.url))`.
- `test.exclude` add `"test/built/**"`.
- Fix the comment `CsrfMiddleware`/`AuthMiddleware` → `CsrfService`/`AuthService`.

**NEW `vitest.built.config.ts`**: `environment: "node"`, `include: ["test/built/**/*.test.ts"]`, same aliases.

**MOD `package.json` scripts**: add `"test:built": "bun --bun vitest run -c vitest.built.config.ts"` and `"test:e2e:out": "playwright test -c playwright.out.config.ts"`. devDependency: `"@types/jsdom"` (version matching jsdom 29; escalate if none).

**MOD `test/helpers/renderWithProviders.tsx`**:
- New option `locale?: Locale` (default `"en-US"`).
- Wrapper outermost: `<LocaleProvider locale={locale} dict={getDictionary(locale)}>`. Tests may import `@/i18n/dictionaries` (aliased).
- The rest of the chain is unchanged.
- Rewrite the header comment: the chain mirrors `ClientProviderChain` minus `AppShell`/`ErrorBoundary`/`CsrfBootRedirect`, and the localStorage seeding still precedes the render because `readLayout()` reads on each snapshot.
- The matchMedia shim stays.

**`test/helpers/AppRouter.tsx`**: no code change. It uses only `useLocation().pathname`.

**Tests that must be updated for the new contracts** (unit/integration only; **never** `test/security/**` or `test/chaos/**`):
- `test/unit/i18n/nav.test.tsx:44-49` and `test/integration/i18n-shell.test.tsx:25`: `LocaleProvider` gets `dict={getDictionary("de")}`.
- `test/unit/navigation/navigation.test.tsx:14-25`, `test/unit/navigation/prefetch.test.tsx`, `test/integration/shared/serverLockGuard.test.tsx:23-28`: probes read `useSearchParams()[0].toString()` instead of `search`, and `dict` is added to `LocaleProvider`.
- `test/unit/app/globalNotFound.test.tsx`, `test/unit/app/notFoundTitle.test.tsx`: pass `dictionaries={getAllDictionaries()}`.
- `test/unit/contexts/CsrfContext.test.tsx`: `initialize` spies become `startBoot` where they assert boot.
- The executor runs the full suite after each step and fixes the remaining failures only in unit/integration.

**New tests:**

| Matrix | File | Asserts |
|---|---|---|
| unit | `test/unit/navigation/noGlobalSearchBailout.test.tsx` | `vi.mock("next/navigation")` with spies. Rendering `NextNavigationProvider` plus a `useLocation()` consumer never calls `useSearchParams`. Only `@/lib/navigation` `useSearchParams()` does. `readSearch()` returns `"?a=1"` from `window.location`. Memory adapter: reactive `useSearchParams` and `readQuery`. |
| unit | `test/unit/contexts/themeStore.test.ts` | `parseThemePrefs` matrix (valid, invalid mode → system, malformed JSON → legacy, `"null"` → legacy, nothing → env). Snapshot identity is stable across calls when storage is unchanged. Setters persist both keys. Storage-throws → memory override. |
| unit | `test/unit/contexts/layoutStore.test.ts` | Same pattern. A seeded `"top"` is read. `toggleLayout` persists. |
| unit | `test/unit/i18n/localeProvider.test.tsx` | `useDictionary` throws without a provider. `useLocale` defaults to en-US. The provider passes `dict` through. |
| unit | `test/unit/hooks/useHydrated.test.tsx` | `renderToString` → false. `hydrateRoot` → first pass false, then true. Client `render` → true. |
| security | `test/security/theme-boot-script.test.ts` | Run `new Function(THEME_BOOT_SCRIPT)()` in jsdom per case: `aumovio-personalize` = `{"mode":"<img onerror=alert(1)>"}`, `{"mode":"dark\" onload=\""}`, `"not json"`, `"null"`, `{"mode":{"toString":1}}`; legacy `aumovio-theme` = `dark" onload="`, `<script>`; matchMedia dark/light/throwing; storage getItem throwing. **Every** case gives `dataset.theme ∈ {"light","dark"}`, `documentElement.attributes.length` changes only by `data-theme`, no new nodes (`document.querySelectorAll("*").length` unchanged), and no `fetch` / `XMLHttpRequest` calls (spies). Static source checks on the file text: no `${`, no `innerHTML`, `outerHTML`, `insertAdjacent`, `document.write`, `fetch`, `XMLHttpRequest`, `import`. The only `localStorage.getItem` keys are `aumovio-personalize` and `aumovio-theme`. |
| security | `test/security/csrf-nonblocking-boot.test.tsx` | An MSW `server.events.on("request:start")` recorder runs across the file. (a) `csrf/token` handler held on a deferred promise; render `<CsrfProvider><CsrfBootRedirect/><span>child</span></CsrfProvider>`; the child is visible **before** the token resolves (non-blocking); `httpClient.post/put/patch/delete("probe/x")` fired immediately does not reach the `probe/x` handler until resolve, then each carries `x-csrf-token === token`. (b) 3 concurrent first mutations → `csrf/token` hit exactly once, all three share the token. (c) `csrf/token` → `HttpResponse.error()` (use fake timers or the existing chaos-suite retry pattern): POST rejects `"CSRF token required but unavailable"` and the `probe/x` handler count is 0; then `csrf/token` recovers and the next POST re-inits and carries the header. (d) `authApi.login({userId, password})` → `auth/login` received `x-csrf-token`. Invariant `afterAll`: every recorded POST/PUT/PATCH/DELETE to the API base, except `csrf/*` and `metrics/frontend` (E10), carries `x-csrf-token`. |
| security | `test/security/client-dictionary-imports.test.ts` | Static scan of `src/**/*.{ts,tsx}`: a file whose first statement is `"use client"`, or that is imported by one, must not value-import `@/i18n/dictionaries` / `./dictionaries` / `@/i18n/metadata` (`import type` allowed). Keep it simple: direct imports from `"use client"` files plus the known client modules `LocaleProvider.tsx`, `nav.ts`, `title.ts`, `NotFoundScreen.tsx`, `GlobalNotFoundApp.tsx`. `src/i18n/dictionaries/index.ts` and `src/i18n/metadata.ts` start with `import "server-only";`. |
| security | `test/security/public-env-secret-names.test.ts` | `findSecretLikePublicEnvNames` flags `NEXT_PUBLIC_API_KEY`, `NEXT_PUBLIC_JWT_SECRET`, `next_public_token`-style names (case-insensitive match on the suffix) and allows `NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL`. Every `NEXT_PUBLIC_*` name in `.env.example` and in `src/**` passes. |
| reliability | `test/reliability/csrf-boot-redirect.test.tsx` | `vi.mock("@/lib/navigation/hard")` partial, spying `hardReplace`. `csrf/token` 429 + `Retry-After` → `hardReplace("/too-many-requests")` plus a stashed throttle payload. Network failure → `hardReplace("/service-is-currently-unavailable")`. With `history.pushState` to `/de/service-is-currently-unavailable/` → no redirect. Boot failed → `AuthService.isAuth()` stays pending (race with a 50 ms timer), `localStorage.user_session` is still `"1"`, and there is no `auth/me` request. On a boot error route `isAuth()` resolves `false` and `user_session` is kept. Boot ok → `auth/me` is called. `afterEach`: `csrfService._resetBootForTests()`. |
| integration | `test/integration/hydration/public-prerender-hydration.test.tsx` (`// @vitest-environment node`) + **NEW helper** `test/helpers/prerenderHarness.tsx` | Harness: `renderServerHtml(ui, {locale, url})` → `renderToString(<LocaleProvider locale dict={getDictionary(locale)}><MemoryNavigationProvider initialEntries={[url]}><ClientProviderChain>{ui}</ClientProviderChain></MemoryNavigationProvider></LocaleProvider>)` while `window` is undefined. `hydrateInJsdom(html, ui, {url, seed})` creates `new JSDOM(..., {url, runScripts: "outside-only"})`, seeds localStorage (`aumovio-personalize` = dark + palette + transparency off, `aumovio-layout` = top, `help_assistant_hint_seen` = true, `app_ver` in sessionStorage, an error-page payload for 429/523), runs `THEME_BOOT_SCRIPT` via `dom.window.eval`, installs the globals (window, document, navigator, storage, HTMLElement, MutationObserver, matchMedia stub, rAF), then `hydrateRoot(container, sameTree, { onRecoverableError })` inside `act`, with a `console.error` spy. Cases: `/de/about/help/` HelpView, `/en-US/home/` HomeView, `/de/auth/` LoginView, `/de/too-many-requests/` (with payload), `/de/service-is-currently-unavailable/`, `/de/dashboard/` (protected layout + view → LoadingScreen), and `NotFoundScreen` at `/de/nope/` with dictionaries. Assert: no `onRecoverableError` call, and no console.error matching `/hydrat\|did not match\|server rendered\|#418\|#423\|#425/i`. After hydration: `data-theme` is still `"dark"`; the layout becomes `top`; the 429 countdown and title come from the payload; the 404 is German. MSW `onUnhandledRequest: "error"` stays (stub `csrf/token`, `auth/me` 401). Known limit: module-level singletons are evaluated once, server-side. |
| performance | inside `themeStore.test.ts` | `JSON.parse` spy: 100 `readThemePrefs()` calls with unchanged storage → 1 parse. |
| chaos | `test/chaos/csrf-boot-malformed.test.tsx` (new file; existing chaos files untouched) | `csrf/token` returns 200 with a non-JSON body at boot. The child still renders, a POST rejects tokenless, the probe handler count is 0, and the boot redirect goes to 523. |
| built (security/reliability) | `test/built/export-output.test.ts` (node; throws `"out/Web.config missing — run bun run build first"`) | **Theme hash:** `'sha256-' + sha256(THEME_BOOT_SCRIPT) base64` appears in the site-wide CSP and in **every** `<location>` of `out/Web.config`. Every `out/{en-US,en-PH,de}/**/index.html` and `out/404.html` contains `<script>${THEME_BOOT_SCRIPT}</script>` exactly once. For every HTML file, each inline script's hash is in that page's location policy (generic). **Protected leak:** for each locale × {`dashboard`, `auth/change-password`, `system/*`, `support/{dev-docs,architecture,runtime}`}, `index.html` plus all `*.txt` in that dir contain none of `PROTECTED_SENTINELS = ["Data Purge, Backup", "Access Control"]` (executor: `grep -rn` to confirm each sentinel exists only in protected views, swap if not) and do contain the LoadingScreen phrase `"Keeping"`. **User data:** no `out/**/*.{html,txt}` matches `/"(firstName\|lastName\|userId\|segmentDesc)"\s*:/`, `/user_display\|user_session\|session_exp/`, `/"role"\s*:\s*"(SUPER_ADMIN\|ADMIN\|USER)"/`. **A2:** `EN_US_ONLY = "Provision administrator accounts and assign their roles"` (confirm it is unique to `en-US.ts` via grep) is absent from every `out/_next/static/**/*.js` and from `out/de/**/*.{html,txt}`, and present in `out/en-US/home/index.html` (positive control). **German help:** `out/de/about/help/index.html` has `<html lang="de"`, `<title>Hilfecenter · CATHERINE</title>`, the h1 regex `/<h1[^>]*>Help <span[^>]*>Center<\/span><\/h1>/`, and does **not** contain `"Keeping"`. |
| e2e (built) | **NEW** `playwright.out.config.ts` (testDir `./e2e-out`, webServer `bunx serve out -l 5174`, baseURL `http://localhost:5174`), **NEW** `e2e-out/hydration.spec.ts`, **MOD** `tsconfig.json` include `"e2e-out/**/*.ts"`, **MOD** `eslint.config.ts` `e2e/**/*.ts` glob add `"e2e-out/**/*.ts"` | `page.route("**/api/v1/**")`: csrf/token 200, auth/me 401, rest 200 `{}`. `addInitScript` seeds dark/top prefs. Page set: `/en-US/home/`, `/de/about/help/`, `/de/about/changelog/`, `/en-PH/auth/`, `/de/too-many-requests/`, `/de/service-is-currently-unavailable/`, `/de/dashboard/`, `/de/nope/`. Assert zero console errors matching `/hydrat\|Minified React error #(418\|419\|421\|422\|423\|425)/` and `html[data-theme=dark]` at `domcontentloaded`. Boot redirect: `csrf/token` aborted on `/de/home/` → URL becomes `/de/service-is-currently-unavailable/`. |

### 3.7 Docs (minimal, so they do not lie; E4 does the full pass)

**MOD `Frontend/CLAUDE.md` §0**:
- "Providers + boot" row: `[lang]/layout.tsx` → `LocaleProvider({locale, dict})` → `AppProviders` (telemetry, cross-tab sign-out, `ClientProviderChain`, `CsrfBootRedirect`, non-blocking).
- "Strings" row: `getDictionary` is server-only; client code uses `useDictionary()`.
- "Navigation" row: `useLocation()` has `readSearch()`, not `search`; `useSearchParams()` needs a local `<Suspense>`.
- New row "Hydration": never read storage, window, navigator, time or random during render; use stores + `useSyncExternalStore` or `useHydrated()`.
- "CSP" row: the theme boot script is static and hashed; change it only together with a build.

---

## 4. Order of work

Each step ends green on `bun run typecheck`, `bun run lint` and `bun run test` unless noted.

1. **Routes module:** §3.1. Verifiable alone.
2. **Public-env guard:** §3.2 plus its test.
3. **A2 dictionaries and LocaleProvider contract:**
   - §3.3: types, title, `server-only`, LocaleProvider, layout passes the dict, `AppProviders` loses `locale`, 404 dictionaries.
   - vitest alias; renderWithProviders `locale`; updated tests; `client-dictionary-imports` test.
   - Run `bun run build`. The global Suspense is still present, so the build behaves as before except for the payload.
4. **Navigation seam:** §3.4 (adapter, index, LocaleSwitcher, ServerLockGuard/useOutageRedirect, ProtectedRoute, Help/Changelog local Suspense) plus `noGlobalSearchBailout` and the updated probes. The global Suspense still exists, so this is safe.
5. **Hydration-safe providers and render paths:** §3.5 stores, `useHydrated`, Theme/Layout/Version, error pages, Login, HelpAssistant, Footer, plus the store, provider and `useHydrated` tests.
6. **Theme boot script:** `themeBootScript.ts`, `<head>` in `[lang]/layout.tsx` and `global-not-found.tsx`, plus the tamper test.
7. **D3:**
   - `CsrfService.startBoot`/`whenBootSettled`, the `CsrfContext` switch, the `AuthService.isAuth` gate, `CsrfBootRedirect`.
   - Delete `CsrfGate` (`AppProviders` still has the Suspense at this point).
   - Add the security, reliability and chaos CSRF tests.
8. **Remove the bailout:**
   - `AppProviders` without Suspense, plus the `ClientProviderChain` export; `GlobalNotFoundApp` without Suspense.
   - Add `test/helpers/prerenderHarness.tsx` and the hydration integration test.
   - `bun run build` must pass, with no "Missing Suspense boundary" and no "window is not defined" errors.
9. **Built gates:** `vitest.built.config.ts`, `test/built/export-output.test.ts`, the Playwright out config and spec, the scripts, and `@types/jsdom`.
10. **CLAUDE.md §0 rows**, and a tracker log line (A1/A2 ☑ once the gates are green).

Steps 4 and 5 must land **before** step 8. Removing the Suspense first makes the build execute render-time `localStorage` / `matchMedia` and either crash or mismatch.

---

## 5. Risks, constraints and escalations

**Security contract (§2a/§2b), per change:**

| Contract item | Touched by | How it holds |
|---|---|---|
| CSRF in memory, injected on every mutation, single 403 retry | step 7 | HttpClient is unchanged. A new test proves (a) to (d) and the invariant. `startBoot` wraps `initialize` without changing token storage. `clearToken` is untouched (S1 and crossTabSignout rely on it). |
| CSP `script-src 'self'` + hashes, no `unsafe-inline` | step 6 | The static constant is hashed by `verify-export` (E8). The built test fails if a location lacks the hash or `out/` is stale. |
| No `dangerouslySetInnerHTML` without sanitising | step 6 | The theme script is a compile-time constant with no input path. Other existing uses are unchanged. E2 records it as a new, accepted static use. |
| No protected or per-user data in HTML or `.txt` | steps 5 and 8 | No render reads cookies or storage at build. `ProtectedRoute` stays `"checking"`. The built leak test enforces it. |
| `returnTo` same-origin (CWE-601) | step 4 | `readSearch()` feeds the same `returnToFor` / `hrefForLocale`, whose sanitising is unchanged. |
| JWT only in HTTP-only cookies; storage holds only hints | steps 5 and 7 | The stores touch only `aumovio-personalize`, `aumovio-theme` and `aumovio-layout`. The `isAuth` gate *prevents* the boot-outage removal of `user_session`, which is stricter. |
| `server-only` guards | step 3 | dictionaries, metadata. |
| `NEXT_PUBLIC_*` secret names | step 2 | Build fails. |
| `test/security/**`, `test/chaos/**` unchanged | all | `global-not-found-open-redirect.test.tsx` renders `<NotFoundScreen />` with no props. It works through the ambient-dict fallback and the URL locale for the link. **If any existing security or chaos test fails, stop and escalate; do not edit it.** |

**Other risks:**

1. **Acceptance wording conflict, needs a decision.** The tracker wants "`out/de/about/help/index.html` contains the German heading and body text". Neither `Help.view.tsx:30-33` nor `Changelog.view.tsx:38-41` has German text; both headings are hard-coded English, and text extraction is §6 / B1. Proposed revised acceptance, used in §6: `lang="de"`, German `<title>Hilfecenter · CATHERINE</title>`, German nav chrome ("Hilfecenter"), and the real (English) h1. The Help **body** is CSR under a local Suspense, because it depends on `?category`/`?q`. B1 can split it further.
2. **Layout flash (trade-off 3)** for users with a non-default stored layout. Fixing it needs the script to also set an allow-listed `data-layout` plus CSS, which widens S3. The security owner must decide; it is not planned here.
3. The **`AuthService.isAuth` edit** shares a file with S1 (`signout`). Coordinate merge order; no overlapping lines.
4. The **`NEXT_PUBLIC_HRIS_FORGOT_PASSWORD_URL`** allow-list entry needs owner sign-off. It is a URL, but it matches `/PASSWORD/`.
5. **New devDependency `@types/jsdom`.** If that is not wanted, drop the node+JSDOM harness and rely on the Playwright `out/` spec only.
6. **Payload size.** The dictionary (about 5 KB) is in every page's RSC payload. That can add one or two inline flight chunks, so a few more hashes per location. `verify-export` warns above 8 KB. The 404 page carries all three dictionaries (unavoidable, because the locale is resolved on the client).
7. **Dev-mode script warning.** React may warn in `next dev` about a `<script>` inside the layout tree. It does not occur in production, and it is not a hydration error.
8. **Order is load-bearing.** Do step 8 only after steps 4 and 5 (§4).
9. **Theme persistence change.** The old code wrote both keys on every mount, which migrated legacy to personalize. The new code writes only on change. `parseThemePrefs` still reads legacy, so nothing is lost. Any unit test asserting a write on mount must be updated (unit only).
10. **`useSearchParams` setter identity** now changes with the query (it previously changed via `nav`). This matches today's re-run behaviour in the `help.hook.ts:184-196` effect. Do not "optimise" it to `readQuery()`; that would break the functional `prev`.
11. `useAdapterQuery` calls Next `useSearchParams()` even under the Memory adapter. That is safe: without a workStore it returns early (E1), and the dev branch does `use(NavigationPromisesContext)` → null.

**Escalation list: render-time non-determinism found by grep** (all fixed in §3.5 unless marked "verify"):
- `src/contexts/theme/ThemeContext.tsx:22,27,42,52,59,74`: localStorage and matchMedia in render.
- `src/contexts/layout/LayoutContext.tsx:34,43`: localStorage in the `useState` initialiser.
- `src/contexts/version/VersionContext.tsx:92,96-97`: sessionStorage version seeds state.
- `src/views/errors/ClientErrorResponses.tsx:220` (consume-and-clear in `useState`; would be **lost** on a hydration recovery, E6) and `:3455` (countdown from payload).
- `src/features/auth/Login.view.tsx:49` → `signInSubtitles.ts:45`: `Math.random` subtitle.
- `src/components/shared/HelpAssistant/useHelpAssistant.ts:193`: localStorage hint (every page).
- `src/components/layout/Footer.tsx:12`: `new Date().getFullYear()`.
- `src/app/providers/NotFoundScreen.tsx:27-31`: URL locale on the client vs en-US prerender.
- `src/app/providers/AppProviders.tsx:108`: `currentAppPath()` in render (deleted with `CsrfGate`).
- **Verify via the hydration test (523/429 cases):**
  - `src/views/errors/components/ServiceStatusPanel.tsx:77,107` (`Date.now()` state)
  - `src/components/shared/serverStatus/useServerStatus.ts:224` (`document.visibilityState`)
  - `useServerLock.ts:126`
  - `useServiceRecovery.ts:106`
  
  If any of these renders time-derived text on the first pass, gate it with `useHydrated()` the same way.
- Already safe (checked): `LoadingScreen.tsx:97-125`; the keyframe injectors at `ClientErrorResponses.tsx:290` and `LoadingScreen.tsx:227` run in effects; the `AuthService` / `storage.ts` window guards; `Navbar.tsx:153-166` scroll in an effect.

---

## 6. Verification

| Step | Command / observation |
|---|---|
| 1 | `bun run typecheck && bun run lint && bun run test -- test/unit/views/clientErrorResponses.test.tsx`; `grep -n "components/layout" src/lib/auth/crossTabSignout.ts` → nothing |
| 2 | `bun run test -- test/security/public-env-secret-names.test.ts`; `NEXT_PUBLIC_FOO_SECRET=x bun run build` fails with the guard message |
| 3 | `bun run test`; `bun run build`; `grep -rl "Provision administrator accounts and assign their roles" out/_next/static` → nothing; `grep -c "Provision administrator" out/en-US/home/index.html` ≥ 1; `grep -rn "i18n/dictionaries\"" src --include='*.tsx'` → only `src/app/[lang]/layout.tsx` and `src/app/global-not-found.tsx` |
| 4 | `bun run test -- test/unit/navigation test/integration/shared/serverLockGuard.test.tsx`; `grep -n "useNextSearchParams" src/lib/navigation/adapter.tsx` → only inside `useAdapterQuery` |
| 5 | `bun run test -- test/unit/contexts test/unit/hooks test/unit/app test/integration` |
| 6 | `bun run test -- test/security/theme-boot-script.test.ts`; after build, `grep -c "aumovio-personalize" out/de/about/help/index.html` = 1 |
| 7 | `bun run test -- test/security test/reliability test/chaos`; existing security and chaos files show no diff: `git diff --stat -- test/security test/chaos` lists only the new files |
| 8 | `bun run build` succeeds with the `verify-export` ✓ line. `grep -c "Hilfecenter" out/de/about/help/index.html` ≥ 2 (title + nav); `grep -o '<title>[^<]*' out/de/about/help/index.html` → `<title>Hilfecenter · CATHERINE`; `grep -c 'Help <span' out/de/about/help/index.html` ≥ 1; `grep -c "Keeping" out/de/about/help/index.html` = 0; `grep -c "Keeping" out/de/dashboard/index.html` ≥ 1; `grep -rlE "Data Purge, Backup\|Access Control" out/*/system out/*/dashboard out/*/support --include='*.html' --include='*.txt'` → nothing. `bun run test -- test/integration/hydration` |
| 9 | `bun run build && bun run test:built && bun run test:e2e:out` |
| all | Final: `bun run typecheck && bun run lint && bun run test && bun run build && bun run test:built && bun run test:e2e:out`, plus the existing `bun run test:e2e` (dev server) green |

---

## 7. Out of scope

Do not add these.

- B1: converting public views to Server Components or islands, and extracting feature text to dictionaries.
- B2 beyond the leak test.
- C1 `loading.tsx` / `error.tsx`. Keep the `AppShell` Suspense and ErrorBoundary.
- C2 `next/font`.
- C3 `typedRoutes`.
- C4 `next/link` and removing the hand-rolled prefetch. The `Link` API stays locale-aware; its implementation is handled by the separate C3+C4 unit.
- D-2 Prettier.
- S1 (request cache and cross-tab sign-out). Do not edit `src/hooks/useRequest.ts`, `AuthService.signout` or `crossTabSignout.ts` beyond the one import line.
- S2 (Backend).
- A `data-layout` / `data-transparency` / palette pre-paint script (escalated).
- A cross-tab `storage` event sync for theme or layout.
- SRI, Trusted Types, COOP/CORP (E2).
- A version bump or changelog entry (E4).

**Hand this plan to `senior-nextjs-engineer` (Sonnet) for implementation.**