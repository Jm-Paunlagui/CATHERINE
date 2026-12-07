# CLAUDE.md — Aumovio UI Component Usage Guide

> **Persona:** Senior Next.js (App Router) + React 19 + TypeScript + Tailwind CSS v4 Developer with design-system expertise.
>
> **Stack:** Next.js 16 App Router, **static export** (`out/`, served by IIS), strict TypeScript, route locales **en · it · es · fr · de** under `/<locale>/<path>/`. Dev: `bun run dev` → http://localhost:5173/en/. See §0.
> Every feature uses the component library — never inline ad-hoc markup when a component exists.

---

## 0. Next.js, routing and i18n (read first)

| Concern | Where | Rule |
| --- | --- | --- |
| Routes | `src/app/[lang]/**/page.tsx` | One thin `page.tsx` per route. It renders a server `<Feature>.page.tsx` (no directive, no hooks; imported only by route `page.tsx` files and tests). Client code lives in `<Feature>.view.tsx` (the hook caller, starts with `"use client"`) or in leaf components that carry their own `"use client"`. A route `page.tsx` is `async` + `routeLocale(params)` (`@/i18n/server`) only when the page needs text; a public one passes `lang` to a sync `.page.tsx`. Pages in the protected groups have no `.page.tsx`: `page.tsx` returns `<View text={get<Feature>Text(lang)} />` (a slice of it where needed) straight to the client view. |
| Access control | `src/app/[lang]/(authenticated\|super-admin\|admin)/layout.tsx` | Route groups wrap `ProtectedRoute` (children-based). Add a protected page by putting it in the right group folder. |
| Chrome | `src/components/layout/AppShell.tsx` | Navbar/Sidebar/banners; `BARE_ROUTES` / `NAVBAR_ONLY_ROUTES` live in `src/config/routes.ts` (pure, locale-free paths; AppShell re-exports them). |
| Error and loading segments | `src/app/[lang]/error.tsx` | This boundary keeps the locale shell mounted and offers a retry via `reset()`. There is deliberately no shared `loading.tsx`: it hid prerendered public content behind a streamed fallback. Use local Suspense for interactive islands that need it. |
| Providers + boot | `src/app/[lang]/layout.tsx`, `src/app/providers/AppProviders.tsx` | `[lang]/layout.tsx` (server) → `LocaleProvider({locale, dict})` → `AppProviders` (telemetry, cross-tab sign-out, `NextNavigationProvider`, `ClientProviderChain` = Theme → Csrf + `CsrfBootRedirect` → Layout → Version → ErrorBoundary → AppShell). **Non-blocking**: no top-level Suspense and no CSRF render gate; the token initialises in the background, every mutation still awaits `ensureTokenReady()`, boot failures redirect from `CsrfBootRedirect`, and `AuthService.isAuth()` waits for the boot to settle. |
| Navigation | `@/lib/navigation` | **Never import `next/navigation` or `next/link` in app code.** Use `Link`, `NavLink`, `Navigate`, `useNavigate`, `useLocation`, `useSearchParams` from `@/lib/navigation` — same API as React Router. Static internal paths are checked against the generated route tree via `AppPath`; `bun run typecheck` runs `next typegen` before TypeScript. Runtime return paths must come from `sanitizeReturnTo`. Reads return **locale-free** paths (`"/dashboard"`); writes add the active locale. `useLocation()` has `readSearch()` (call it in effects/handlers), not `search`. `useSearchParams()` is the ONLY reactive query reader and CSR-bails the nearest `<Suspense>` at prerender, so wrap its callers in a local `<Suspense>` (Help, Changelog do). |
| Hard navigation | `@/lib/navigation/hard` | `hardReplace(appPath)`, `currentAppPath()` — never `window.location.replace("/x")` with a bare path. |
| Locales | `src/i18n/config.ts` | `LOCALES = ["en","it","es","fr","de"]`; these exact lowercase identifiers appear in URLs. Legacy English preferences `en-US` and `en-PH` canonicalize to `en`; IIS permanently redirects their old paths. `localizePath`, `splitLocalePath`, `matchLocale`. |
| Strings | `src/i18n/dictionaries/{en-US,it,es,fr,de}.ts` and per-feature `i18n/` modules | `en-US.ts` is the internal English source; runtime locale `en` maps to it. Its shape defines `Dictionary`. Read shell/shared UI copy with `useDictionary()`; locale with `useLocale()`. Nav wording is keyed by href (`nav.items["/dashboard"]`). Extracted feature text lives outside the shell dictionary in typed `src/features/<f>/i18n/{en-US,it,es,fr,de,index}.ts` modules (or the equivalent `src/views/*/i18n/`); server-only registries select the active locale. Auth, home, dashboard, reference/support/Help, System Admin, and error text now have five-locale modules. Pass feature copy from the server file (`.page.tsx`, or the route `page.tsx` for protected pages) to client views and islands as props; client islands must not value-import feature source modules (enforced by `test/security/client-feature-text-imports.test.ts`). `{token}` placeholders go through `formatText` (`@/i18n/format`), never `dangerouslySetInnerHTML`; when a slot must hold a React node, use `fillSlots` (`@/i18n/rich`) so that each locale controls word order. `test/unit/i18n/featureTextParity.test.ts` checks keys/placeholders and locale selection for completed modules. Italian, Spanish, French, and German machine-drafted copy needs native review; the final authored-copy audit remains open. `getDictionary()` / `getAllDictionaries()` are **server-only** (`import "server-only"`): in app code only server modules import them (`[lang]/layout.tsx`, `global-not-found.tsx`, `i18n/metadata.ts`, `views/errors/ErrorRoute.page.tsx`); client code gets the dictionary through `LocaleProvider` and `useDictionary()`. Client-safe pieces: `@/i18n/types`, `@/i18n/title`. |
| Env | `.env` | `NEXT_PUBLIC_*` (was `VITE_*`). Only `NEXT_PUBLIC_` vars reach the browser; they are inlined at build. |
| Hydration | `src/hooks/useHydrated.ts`, `src/contexts/*/…Store.ts` | Never read storage, `window`, `navigator`, time or random during render: prerender and the first client pass must match. Use an external store with `useSyncExternalStore(subscribe, readClient, readServer)` (Theme, Layout) or gate the value with `useHydrated()` (false until after hydration). Persist only in setters, never in a mount effect. `NEXT_PUBLIC_*` names matching `SECRET\|TOKEN\|KEY\|PASSWORD` fail the build (`build/public-env-guard.ts`). |
| CSP | `build/verify-export.ts`, `build/csp-origin.ts` | Runs after `next build`: hashes every page's inline scripts into per-page `<location>` CSP blocks in `out/Web.config`, merging the site-wide (root + 404) hashes into each. `connect-src` comes from `build/.csp-origin.json`, written by `next.config.ts` from `NEXT_PUBLIC_API_BASE_URL` in production builds only (gitignored, consumed by verify-export) — never from verify-export's own env. Never add `'unsafe-inline'` / `'unsafe-eval'`. The theme boot script (`src/app/themeBootScript.ts`) is the one static inline script, set in `<head>` of `[lang]/layout.tsx` and `global-not-found.tsx`; it only sets `dataset.theme` from allow-listed storage values and is hashed automatically. Change it only together with a build (`bun run test:built` checks the hash in every location). |
| TypeScript | `tsconfig.json`, `src/types/` | `strict` + `noUncheckedIndexedAccess`, no `@ts-nocheck` / `@ts-ignore` anywhere (migration finished — `docs/ts-migration.md` is history). API responses: `httpClient.get<ApiSuccess<T>>()`, errors via `apiErrorOf(err)` / `httpStatusOf(err)`, CSRF 403s are `CsrfErrorEnvelope` — all in `src/types/api.ts`; never redeclare envelope shapes. Roles: `Role` from `src/types/auth.ts`. Components export `<Name>Props`; hooks export `Use<Feature>Result`. |
| Prefetch | `@/lib/navigation` `Link`, `build/verify-export.ts` | Delegates to Next.js native prefetch behavior. Unset uses Next's default policy (including visible static-route prefetch); `prefetch={false}` opts out. No adapter-level prefetch implementation. Use `bun run build`: the post-build step flattens nested RSC segment filenames emitted by Next 16.4.6 on Windows to the dot-separated URLs the browser requests. Keep the built-output and browser prefetch checks on Next upgrades. |
| 404 | `src/app/global-not-found.tsx` (`experimental.globalNotFound`) | Becomes `out/404.html`; locale from the URL segment or browser language; no app chrome, no API calls. Re-verify the flag on every Next upgrade. |
| Fonts | `src/app/fonts.ts` | Aumovio 400 and 700 use `next/font/local`. Locale pages preload both faces; the standalone 404 loads them through CSS without preload. |
| Page metadata | `src/i18n/metadata.ts` | Every `page.tsx` exports `generateMetadata = pageMetadata("/route")`; titles live in `meta.pages` of each dictionary (missing key = compile error, enforced by `test/unit/app/pageMetadataCoverage.test.ts`). Error routes + `/user/logout` are noindex via `NOINDEX_ROUTES`. Do not set `document.title` by hand (`useDocumentTitle` is unused). |
| Static images | `@/components/ui/assetSrc` | `import x from "*.png"` is a `StaticImageData` object under Next — always `src={assetSrc(x)}`, never `src={x}`. |

Rules:

- A page is a static file per locale (`out/de/dashboard/index.html`). No server, no runtime API routes, no Server Actions, no middleware/proxy — static export forbids them. The one route handler, `[lang]/help-articles.json`, is rendered to a static file at build time.
- Keep app logic locale-agnostic: compare and store **locale-free** paths (returnTo, lastLocation, BARE_ROUTES). Only `@/lib/navigation` and `localizePath` know about the prefix.
- New user-facing shared UI text goes in all five runtime dictionaries. New feature-page text goes in all five locale modules and the feature's server-only registry, never in the shell dictionary. Extract authored JSX literals rather than leaving untranslated defaults in rendered views.
- **All localized copy is public — never put secrets or user data in it** (accepted decision, 2026-12-04). Everything in a feature `i18n/` module, a shell dictionary, or a prop passed from a server file to a client view ends up in the static export and can be downloaded without signing in, including the copy of protected pages. No credentials, tokens, internal hosts or file paths, real e-mail addresses, or per-user data; load anything sensitive at runtime from an authenticated API. `bun run test:built` guards this (`test/built/export-output.test.ts`, matchers in `test/built/protectedGuards.ts`): it scans protected routes for secret shapes, keeps each protected route's copy under its own `<locale>/<route>/` directory, and checks the protected-route list. A new protected page must be added to that list and its sentinels. The scan is a safety net, not permission to rely on it.

---

## 1. Quick Reference: Component Map

| Need                     | Component               | Import path                           |
| ------------------------ | ----------------------- | ------------------------------------- |
| Alert / feedback message | `Alert`                 | `components/ui/Alert`                 |
| Avatar / initials        | `Avatar`, `AvatarGroup` | `components/ui/Avatar`                |
| Badge / status pill      | `Badge`                 | `components/ui/Badge`                 |
| Top announcement bar     | `Banner`                | `components/ui/Banner`                |
| Mobile bottom nav        | `BottomNav`             | `components/layout/BottomNav`         |
| Page breadcrumbs         | `Breadcrumb`            | `components/ui/Breadcrumb`            |
| Primary action           | `Button`                | `components/ui/Button`                |
| Attached button set      | `ButtonGroup`           | `components/ui/ButtonGroup`           |
| Content container        | `Card`                  | `components/ui/Card`                  |
| Image slider             | `Carousel`              | `components/ui/Carousel`              |
| Chat message             | `ChatBubble`            | `components/ui/ChatBubble`            |
| Copy-to-clipboard        | `Clipboard`             | `components/ui/Clipboard`             |
| Colour picker (HSV)      | `ColorPicker`           | `components/ui/ColorPicker`           |
| Date picker              | `Datepicker`            | `components/ui/Datepicker`            |
| Device frame             | `DeviceMockup`          | `components/ui/DeviceMockup`          |
| Side panel               | `Drawer`                | `components/ui/Drawer`                |
| Contextual menu          | `Dropdown`              | `components/ui/Dropdown`              |
| Image grid + lightbox    | `Gallery`               | `components/ui/Gallery`               |
| Notification overlay     | `Indicator`             | `components/ui/Indicator`             |
| Hero / CTA section       | `Jumbotron`             | `components/ui/Jumbotron`             |
| Keyboard shortcut        | `KBD`                   | `components/ui/KBD`                   |
| Bordered list            | `ListGroup`             | `components/ui/ListGroup`             |
| Dialog overlay           | `Modal`                 | `components/ui/Modal`                 |
| Page number nav          | `Pagination`            | `components/ui/Pagination`            |
| Floating info panel      | `Popover`               | `components/ui/Popover`               |
| Progress bar / ring      | `Progress`              | `components/ui/Progress`              |
| QR code                  | `QRCode`                | `components/ui/QRCode`                |
| Star rating              | `Rating`                | `components/ui/Rating`                |
| Loading skeleton         | `Skeleton`              | `components/ui/Skeleton`              |
| FAB with sub-actions     | `SpeedDial`             | `components/ui/SpeedDial`             |
| Loading spinner          | `Spinner`               | `components/ui/Spinner`               |
| Multi-step progress      | `Stepper`               | `components/ui/Stepper`               |
| Data table               | `Table`                 | `components/ui/Table`                 |
| Tab navigation           | `Tabs`                  | `components/ui/Tabs`                  |
| Theme toggle button      | `ThemeToggle`           | `components/ui/ThemeToggle`           |
| Chronological events     | `Timeline`              | `components/ui/Timeline`              |
| Hover label              | `Tooltip`               | `components/ui/Tooltip`               |
| **Forms**                |                         |                                       |
| Checkbox                 | `Checkbox`              | `components/forms/Checkbox`           |
| File upload              | `FileInput`             | `components/forms/FileInput`          |
| Floating-label input     | `FloatingLabel`         | `components/forms/FloatingLabel`      |
| Number stepper           | `NumberInput`           | `components/forms/NumberInput`        |
| Phone + country code     | `PhoneInput`            | `components/forms/PhoneInput`         |
| Radio group              | `Radio`                 | `components/forms/Radio`              |
| Slider                   | `Range`                 | `components/forms/Range`              |
| Dropdown select          | `Select`                | `components/forms/Select`             |
| **Text / search**        |                         |                                       |
| Text input               | `Input`                 | `components/forms/Input`              |
| Debounced search         | `SearchInput`           | `components/forms/SearchInput`        |
| Search bar (UI only)     | `SearchBar`             | `components/ui/SearchBar`             |
| Multi-line input         | `Textarea`              | `components/forms/Textarea`           |
| Time picker              | `Timepicker`            | `components/forms/Timepicker`         |
| Toggle switch            | `Toggle`                | `components/forms/Toggle`             |
| **Typography**           |                         |                                       |
| Headings H1-H6           | `Heading`, `H1`…`H6`    | `components/ui/typography/Heading`    |
| Body text                | `Paragraph`             | `components/ui/typography/Paragraph`  |
| Pull quote               | `Blockquote`            | `components/ui/typography/Blockquote` |
| Responsive image         | `Image`                 | `components/ui/typography/Image`      |
| Bullet / ordered list    | `List`                  | `components/ui/typography/List`       |
| Styled anchor            | `Link`                  | `components/ui/typography/Link`       |
| Inline text variants     | `Text`                  | `components/ui/typography/Text`       |
| Horizontal rule          | `Divider`               | `components/ui/typography/Divider`    |
| **Charts (ApexCharts)**  |                         |                                       |
| Line                     | `LineChart`             | `components/charts/LineChart`         |
| Bar                      | `BarChart`              | `components/charts/BarChart`          |
| Area                     | `AreaChart`             | `components/charts/AreaChart`         |
| Donut / Pie              | `DonutChart`            | `components/charts/DonutChart`        |
| Radial bar               | `RadialChart`           | `components/charts/RadialChart`       |
| Heatmap                  | `HeatmapChart`          | `components/charts/HeatmapChart`      |
| Scatter                  | `ScatterChart`          | `components/charts/ScatterChart`      |
| **Layout / routing**     |                         |                                       |
| Auth guard               | `ProtectedRoute`        | `components/routing/ProtectedRoute`   |
| Error catch              | `ErrorBoundary`         | `components/feedback/ErrorBoundary`   |
| Copyable Request ID      | `RequestIdTag`          | `components/feedback/RequestIdTag`    |
| Outage lock + auto-redirect | `ServerLockGuard` | `components/shared/serverStatus` (renders `null`; mounted once in `AppShell.tsx` after `ServerStatusWatch`; never mount it again). Reader hook: `useServerLock`. A control that must stay usable during an outage carries `data-lock-exempt` (see "Outage lock" below) |
| Loading indicator        | `LoadingSpinner`        | `components/feedback/LoadingSpinner`  |
| Toast utilities          | `toast`                 | `components/ui/toast.utils`           |

---

## 2. Design Tokens (Tailwind v4 `@theme`)

All colours, spacing, shadow values defined in `src/assets/styles/index.css`.

### Colour hierarchy

```
Primary   → orange-400  (#FF4208)   60 % of colour usage — CTAs, active states
Secondary → purple-400  (#4827AF)   30 % — accents, gradients
Blue      → blue-400    (#18A9E7)   Info / links
Success   → success-400 (#32CB70)
Danger    → danger-400  (#D82822)
Warn      → warn-400    (#FFD600)
Grey      → grey-50…950             Neutral surfaces, text
```

All token names available as standard Tailwind utilities:
`bg-orange-400`, `text-purple-400`, `border-success-400/30`, etc.

### Dark mode

Dark mode controlled by `data-theme="dark"` on `<html>`. Use `dark:` prefix:

```jsx
<div className="bg-white dark:bg-[#1a1030] text-black/85 dark:text-white/85" />
```

### Contrast-safe foreground and accent tokens (runtime CSS variables)

These variables are computed per palette by `applyPaletteVars()` in `personalize.palettes.ts` to guarantee WCAG contrast regardless of which accent palette is active. Use them instead of raw accent or semantic shades when the element must meet contrast requirements.

| Variable              | Guarantees                    | Light mode                       | Dark mode                       |
| --------------------- | ----------------------------- | -------------------------------- | ------------------------------- |
| `--text-accent`       | ≥ 4.5:1 on surface            | Darkened primary                 | Lightened primary               |
| `--accent-foreground` | ≥ 4.5:1 on white/dark surface | Same as `--text-accent`          | Same as `--text-accent`         |
| `--accent-icon`       | ≥ 3:1 on white/dark surface   | Slightly lighter than foreground | Slightly darker than foreground |
| `--success-icon`      | ≥ 3:1 on own /10–/20 tint, worst surface (icons only) | success-700 `#1a703e` | success-400, solved upward per palette |
| `--warn-icon`         | ≥ 3:1 on own /10–/20 tint, worst surface (icons only) | warn-700 `#8c7600`    | warn-400, solved upward per palette    |
| `--danger-icon`       | ≥ 3:1 on own /10–/20 tint, worst surface (icons only) | danger-500 `#b82220`  | danger-300, solved upward per palette  |
| `--{success,warn,danger}-foreground` | ≥ 4.6:1 on semantic fills and bare surfaces | Solved for active palette | Solved for active palette |
| `--{success,warn,danger}-foreground-{300,400,500,600}` | ≥ 4.6:1 on matching graded fills and surfaces; grade order preserved | Solved for active palette | Solved for active palette |
| `--nav-active-text`   | ≥ 4.5:1 on nav surface        | Computed active text             | Computed active text            |
| `--side-active-text`  | ≥ 4.5:1 on sidebar surface    | Computed active text             | Computed active text            |
| `--accent-on-dark`    | ≥ L 0.3 relative luminance    | —                                | Lightened primary               |

```jsx
// ✅ Correct — contrast-safe accent text
<span className="text-(--text-accent)">Active breadcrumb</span>
<FontAwesomeIcon className="text-(--accent-icon)" />

// ✗ Wrong — raw palette anchor may fail contrast for light palettes
<span className="text-orange-400">Active breadcrumb</span>
```

> **Rule — accent foreground in the content area:** Never use `text-orange-400` / `text-orange-500` / `text-primary-400` (or any raw accent-family shade) for an **icon, inline value, or label that sits on a surface**. The raw anchor equals the palette's primary, which is invisible for near-black primaries in dark mode (Star, Through the Window, Cheap Motel) and for near-white primaries in light mode (Eternity, Broken, Set Me Free). Instead:
>
> - **Icons** (FontAwesome/Heroicon on a card, header, toolbar, or tinted badge) → `text-(--accent-icon)` (≥ 3:1).
> - **Inline accent text / numeric values / active tab labels** → `text-(--accent-foreground)` (≥ 4.5:1).
> - **Accent _backgrounds_, fills, borders, dots, and hover-bg pairs** (`bg-orange-400`, `bg-orange-400/10`, `border-orange-400/20`) stay as-is — only the **foreground colour** on a surface needs the token.
> - **Semantic icons** (success / warn / danger glyphs on a tile, card or inline) → `text-(--success-icon)` / `text-(--warn-icon)` / `text-(--danger-icon)`, never raw `text-*-400` (`text-success-400` is only 2.12:1 on white, `text-warn-400` 1.41:1). Icon tokens are **3:1 only — never use them for text** (text needs 4.5:1; use a `-foreground` token). Share tile classes via `ICON_TILE_TONE` in `pre-set-styles.ts`.
> - **Semantic text** (success / warn / danger messages, errors, status labels) → `text-(--{family}-foreground)`. Graded pills that retain their shade identity use `text-(--{family}-foreground-{shade})`. Never use raw semantic shade text or icon tokens for text. For shared icon tiles, use `ICON_TILE_TONE.<family>.text` for labels and `.icon` for glyphs.
> - **Palette families.** `applyPaletteVars()` re-shifts the orange/primary, purple/secondary, blue, turquoise and yellow families with the user's palette (blue and purple **are** palette-shifted: use `--blue-foreground` / `--secondary-foreground`). Success / danger / warn **fills** remain fixed, while their common and grade-specific foreground tokens are solved for the active palette and theme. Always-dark panels keep literal dark shades.
>   The `text-orange-700 dark:text-orange-300` shade-pair pattern is acceptable where already used (it follows the "darkest readable shade" rule), but new code should prefer the tokens.

### Radius tokens (`@theme`, `src/assets/styles/index.css`)

Corners are semantic, never raw `rounded-sm/md/lg/xl/2xl/3xl` anywhere in `src/components`, `src/features` or `src/views` (`test/unit/styles/radiusTokens.test.ts` scans all of them). Plain `rounded` and `rounded-full` stay.

| Utility | px | Use |
| --- | --- | --- |
| `rounded-micro` | 6 | Highlight layers and tiny chips: tooltips, badges, status pills, embedded buttons (input reveal toggle, search clear), underline tabs (`rounded-t-micro`), skeleton text |
| `rounded-control` | 10 | Real controls: Button sm/md, Input/Textarea/NumberInput/PhoneInput, Select sm/md, ButtonGroup and boxed Tabs outer, close buttons, Card inner panels, modal footer buttons |
| `rounded-control-lg` | 12 | Large controls (Button lg/xl, Input lg, FloatingLabel) and rows that sit inside a `rounded-surface` container (menu items, pill-tab items) |
| `rounded-surface` | 16 | Containers: Card, Alert, popover/dropdown/select lists, pill-tab track, dropzones |
| `rounded-overlay` | 24 | Modal, Drawer exposed edge (`rounded-l-overlay` for a right drawer, etc.), Help Assistant panel (`rounded-t-overlay sm:rounded-overlay`). A `size="full"` modal is `rounded-none` |
| `rounded-pill` | 9999 | Pills |

**Concentric rule:** inner radius = max(floor, outer − inset). Floor is `micro` for highlight layers and `control` for real controls and inner panels. Example: dropdown list `rounded-surface p-1` (16, inset 4) holds items `rounded-control-lg` (12).

**Feature-file role rule (WU-12, complete).** Pick the token by the element's role, never by the old class: `rounded-xl` meant both control and surface.

| Role | Token | Examples |
| --- | --- | --- |
| Alert / info box, card, panel, table or list wrapper, dropzone, stepper card, nav rail, skeleton block of that size | `rounded-surface` | `ExcelStepDropzone`, `StepUploadComplete`, `HealthTab` cards, `DocShell` rail |
| Button-like, icon button, small tile or chip up to about 48 px, list row, inner sub-panel (`p-3`), code `pre`, toolbar | `rounded-control` | `DateJourneyPanel` icon buttons, `FlowPanel` rows, `PurgeStepperModal` inner boxes |
| Tall selectable tile (about 80 px) | `rounded-control-lg` | `PersonalizeModal` theme / palette tiles |
| Modal, drawer, large hero panel | `rounded-overlay` | (core `Modal`, `Drawer`) |
| Tooltip, tag chip, control nested in a `rounded-control` toolbar | `rounded-micro` | `SystemMapCanvas` tooltip, `HelpArticleCard` tags, `MermaidBlock` toolbar buttons |

Concentric pairs follow the rule above (boxed track `rounded-control p-1` holds `rounded-micro` items). Side variants (`rounded-t-micro`, `rounded-l-overlay`) compile from the `--radius-*` tokens. Error-page artwork under `src/views/errors/art` and the keyboard / stand shapes inside `ClientErrorResponses.tsx` keep raw radii on purpose; the test lists them in `LINE_ALLOWLIST`.

### Spacing tokens (`@theme`)

Never override `--spacing` or numeric keys. Tokens are used only where they encode a rule; ordinary numeric padding stays as is (`px-6 py-5` in Modal).

| Utility family | Tokens | Use |
| --- | --- | --- |
| `*-hairline` | 1 px | Hairline offsets |
| `*-inset-{xs,sm,md,lg,xl}` | 4 / 8 / 16 / 24 / 32 px | Padding inside a container (`p-inset-xs` menu inset) |
| `*-stack-{xs,sm,md,lg,xl}` | 4 / 8 / 16 / 24 / 32 px | Vertical rhythm: label → field is `mb-stack-sm`, help / error text is `mt-stack-xs` |
| `*-inline-{xs,sm,md,lg}` | 4 / 8 / 12 / 16 px | Horizontal gaps (`gap-inline-sm` between a Button's icon and label) |
| `min-h-touch`, `--spacing-touch` | 44 px | Touch target floor: `pointer-coarse:min-h-touch` on Button sm/md |

**Hit areas.** `hit-area` (an `@utility`) gives a small icon control an invisible 44 px target on coarse pointers: `relative hit-area rounded-control` on a real `<button>` (Modal, Drawer, Help Assistant close; Alert dismiss; Input reveal; SearchInput clear; Datepicker nav). The element must be positioned, must keep its 44 px inside any overflow-hidden ancestor padding, and is never used on `Button` (its `ripple-host` is `overflow:hidden` and clips the `::after`).

**Page gutters.** Page-level containers use `PAGE_GUTTER` (`px-4 sm:px-6 lg:px-8`) from `pre-set-styles.ts` plus their own `py-*`.

### Card surface border token

`--color-card-surface-border` — adaptive border for tinted card surfaces. Set to a higher-opacity accent tint automatically when the card surface contrast against white drops below 1.25:1 (washed-out palettes). Use on all card/panel containers:

```jsx
// ✅ Correct — adaptive border
<div className="rounded-xl bg-(--bg-surface) border border-(--color-card-surface-border)">

// ✗ Wrong — fixed 40% opacity may be invisible on washed-out palettes
<div className="rounded-xl bg-(--bg-surface) border border-grey-200/40">
```

### Sidebar hover border token

`--side-hover-border` / `--nav-hover-border` — left border indicator for sidebar/navbar hover states. Transparent in light mode; 50%-opacity active border in dark mode. Handled automatically by the orange GROUP_COLOR_MAP entry — no direct usage needed.

### Sidebar user card tokens

`--side-card-bg` / `--side-card-border` — surface + border for the sidebar user card. Light mode = faint accent tint (`--accent-subtle`); dark mode = a white overlay (`rgba(255,255,255,0.06)` / `0.14`) so the card lifts off the dark sidebar surface for **every** palette, including low-chroma ones where an accent tint is indistinguishable from the surface. Use these instead of `--accent-subtle` for any persistent panel that must read as elevated on the sidebar in dark mode.

### Per-group nav family tokens

`--side-{purple,blue,yellow,turquoise}-text` / `-bg` — contrast-safe colours for each sidebar nav group (`color` in `nav.config.tsx`; current groups: Reference=blue, System=purple, Support=grey; yellow and turquoise are available for project groups). Computed per palette by `applyPaletteVars()` against the sidebar surface so a group's dot and active item stay visible in dark mode even when the palette's raw family anchor is near-black (e.g. _The Divine_ yellow `#3a2824`). The orange group continues to use `--side-active-*`. Consumed by `GROUP_COLOR_MAP` in `Sidebar.tsx`; brand defaults live in `index.css`. **Never** put a raw `dark:text-yellow-400` / `bg-blue-400` style on a sidebar group — it is not contrast-checked against dark palette surfaces.

---

## 3. Feature Development Workflow

### Step 0 — Page shell (`Feature.page.tsx`, server)

Server Component, no directive, no hooks. Renders static markup and the shared server-safe components, reads feature text via `get<Feature>Text(lang)` (sync; `lang: Locale` arrives as a prop from the async route `page.tsx` that called `routeLocale(params)`), and mounts the client island(s) with serializable props only (strings, numbers, plain objects, ReactNode; never functions or icon components). From a `"use client"` module a server file imports components and types only, never calls its functions. A shell that wraps a `useSearchParams()` reader keeps a local `<Suspense>` around that client view (there is no `loading.tsx` and no Suspense in `AppShell`). Static data for a server page lives in `<feature>.content.ts` (a pure function, not a hook).

**Feature text:** `src/features/<f>/i18n/{en-US,it,es,fr,de,index}.ts` (`en-US` is the internal source and defines `<F>Text`; each of `it`, `es`, `fr`, `de` is its own translated module, whose line 1 is the `/** ⚠ Machine-drafted <Language> … */` marker (tests check it) and line 2 the review note; `index.ts` is `import "server-only"` + `get<F>Text`). Term decisions live in `docs/i18n/glossary-<locale>.md`; German and French address the user formally, Spanish and Italian informally.

### Step 1 — API layer (`feature.api.ts`)

HTTP calls only. No state, no React. Returns raw Axios response.

```js
export const widgetApi = {
    list: () => httpClient.get("widgets"),
    create: (data) => httpClient.post("widgets", data),
    update: (id, data) => httpClient.put(`widgets/${id}`, data),
    delete: (id) => httpClient.delete(`widgets/${id}`),
};
```

### Step 2 — Hook (`feature.hook.ts`)

Business logic, state, toasts, navigation. Imports `feature.api.ts`.

```js
import { widgetApi } from "./widget.api";
import { toast } from "../../components/ui/toast.utils";

export const useWidget = () => {
    const [loading, setLoading] = useState(false);

    const createWidget = async (data) => {
        setLoading(true);
        try {
            const res = await widgetApi.create(data);
            toast.success(res.data?.message || "Widget created");
            return true;
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed");
            return false;
        } finally {
            setLoading(false);
        }
    };

    return { loading, createWidget };
};
```

### Step 3 — View (`Feature.view.tsx`, client)

Starts with `"use client"`; the one hook caller. Presentation only. Imports hook + components. Never imports API directly.

**Hook-object pattern (mandatory):** Call the hook in one line with no destructuring. Pass the whole hook object to every first-level sub-component as `hook={hook}`. Sub-components receive `{ hook }` and access properties directly (`hook.loading`, `hook.rows`, etc.). Never assemble prop bundles (e.g. `uploadProps`, `listProps`) to spread into children.

```jsx
import { useWidget } from "./widget.hook";
import Button from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { Modal } from "../../components/ui/Modal";
import { WidgetListTab } from "./components/WidgetListTab";
import { WidgetUploadTab } from "./components/WidgetUploadTab";

// ✅ Correct — one line, no destructuring
const hook = useWidget();

// ✅ Correct — whole hook passed to first-level sub-components
const tabs = [
    { id: "list",   label: "List",   content: <WidgetListTab hook={hook} /> },
    { id: "upload", label: "Upload", content: <WidgetUploadTab hook={hook} /> },
];

// ✅ Correct — Tabs onChange uses hook method directly
<Tabs tabs={tabs} activeTab={hook.activeTab} onChange={hook.setActiveTab} />

// ✅ Correct — Modal receives hook
<WidgetEditModal hook={hook} />
```

```jsx
// ✅ Correct — sub-component signature
export function WidgetListTab({ hook }) {
    // Internal destructuring is fine when the component body needs many hook properties
    const { rows, loading, page, totalPages, setPage } = hook;
    // ... render with hook.rows, hook.loading, etc.
}
```

```jsx
// ✗ Wrong — never destructure at the view level
const { rows, loading, handleSubmit } = useWidget();

// ✗ Wrong — never build prop bundles in the view
const listProps = { rows: hook.rows, loading: hook.loading };
<WidgetListTab {...listProps} />;
```

> **Second-level rule:** Sub-components that in turn render step/wizard children (e.g. `StepVerify`, `StepComplete`) pass individual props down to those children — the hook-object pattern applies only to the view → first-level interface. Do not cascade `hook={hook}` beyond the first level unless the second-level component is also written to accept it.

> **View-local state exception:** UI-only concerns that do not belong in the hook (e.g. a transient `refreshing` flag that drives a local spinner) may remain as `useState` in the view. Pass them as named props alongside `hook` when sub-components need them.

---

## 4. Component Usage Patterns

### 4.1 Forms

Always compose form from typed form components. Never write raw `<input>` unless rendering on dark background where white `Input` surface clashes (apply same design tokens manually as shown in `Login.view.tsx`).

```jsx
// Standard light-background form
<Input
  label="Email"
  name="email"
  type="email"
  value={form.email}
  onChange={handleChange}
  error={errors.email}
  required
/>

<Select
  label="Role"
  options={roleOptions}
  value={form.role}
  onChange={(v) => setForm(f => ({ ...f, role: v }))}
  error={errors.role}
/>

<Toggle
  label="Send notifications"
  checked={form.notify}
  onChange={(v) => setForm(f => ({ ...f, notify: v }))}
/>

<Button type="submit" loading={loading} fullWidth>
  Save Changes
</Button>
```

### 4.2 Feedback

```jsx
// Inline feedback
<Alert variant="success" title="Saved!" dismissible>
    Your changes have been applied.
</Alert>;

// Toast (side-effect, anywhere)
import { toast } from "../../components/ui/toast.utils";
toast.success("Record created");
toast.error("Something went wrong");
toast.promise(apiCall(), {
    loading: "Saving…",
    success: "Saved!",
    error: "Failed",
});
```

### 4.3 Data display

```jsx
<Table
  columns={columns}
  data={rows}
  loading={loading}
  selectable
  selectedIds={selected}
  onSelect={(id, checked) => /* … */}
  sortKey={sortKey}
  sortDir={sortDir}
  onSort={setSort}
  striped
  scrollResetKey={`${page}:${pageSize}`}   // paginated table: jump back to the top on page change
/>

// Wrap Table with Pagination
<Pagination
  page={page}
  totalPages={totalPages}
  onChange={setPage}
/>
```

**Table virtualisation.** Above `virtualizeThreshold` rows (default `TABLE_VIRTUALIZE_THRESHOLD` = 200, exported from `components/ui/Table`) the body renders windowed through `@tanstack/react-virtual` (`components/ui/table/TableVirtualBody`): only the rows near the viewport (plus 10 overscan) are mounted, the scroller becomes height-bounded, the header turns sticky, column widths lock, and the table exposes `aria-rowcount` / `aria-rowindex`. At or below the threshold the DOM is unchanged. Rows fade in once as they first appear; reduced motion shows them instantly.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `virtualizeThreshold` | `number` | `200` | Rows above this render windowed. `Infinity` disables virtualisation for that table. |
| `scrollResetKey` | `string \| number` | — | When the value changes, a virtualised table scrolls back to the top. Pass `` `${page}:${pageSize}` `` on every paginated table, otherwise page 2 opens at page 1's scroll offset. No-op when not virtualised. |

- Never virtualised: a `loading` table and a table with `expandRow`. A `loading` table whose `loadingRows` exceeds the threshold shows `TABLE_SKELETON_MAX_ROWS` (30) skeleton rows.
- The bounded scroller uses `TABLE_VIRTUAL_MAX_H` unless `wrapperClassName` already carries a `max-h-*` (any variant, e.g. `lg:max-h-96`).
- Browser find (Ctrl+F) cannot reach rows that are not mounted; this is by design.
- Tables over 200 rows now scroll inside their own box rather than growing the page.

### 4.4 Modals & Drawers

```jsx
const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Open</Button>

<Modal
  open={open}
  onClose={() => setOpen(false)}
  title="Confirm Delete"
  variant="danger"
  footer={
    <>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      <Button variant="danger" loading={loading} onClick={handleDelete}>Delete</Button>
    </>
  }
>
  Are you sure you want to delete this record? This action cannot be undone.
</Modal>
```

### 4.5 Empty / loading states

```jsx
{
    loading ? <Skeleton variant="list" lines={5} /> : data.length === 0 ? <div className="text-center py-16 text-grey-400">No records found.</div> : <ListGroup items={data} selectable />;
}
```

### 4.6 Charts

```jsx
import { BarChart } from '../../components/charts/BarChart';
import { DonutChart } from '../../components/charts/DonutChart';

<BarChart
  title="Monthly Revenue"
  categories={['Jan','Feb','Mar']}
  series={[{ name: 'Revenue', data: [12000, 18000, 15000] }]}
  height={280}
/>

<DonutChart
  labels={['Organic', 'Direct', 'Social']}
  series={[42, 28, 30]}
  height={250}
/>
```

---

## Excel Upload Stepper

### Location

`src/components/shared/ExcelUploadStepper/`

### When to use

Any feature that uploads an Excel file via a 3-step stepper (Upload → Verify → Complete). Use this shared component for Step 1 instead of writing a feature-specific dropzone.

### Files

| File                       | Purpose                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `ExcelStepDropzone.tsx`    | Shared Step 1 dropzone — requirements panel, react-dropzone area, file info card, duplicate warning, Proceed button |
| `ExcludeRestoreButton.tsx` | Shared per-row Exclude/Restore toggle for Step 2 verify tables                                                      |
| `excelStepperHelpers.ts`   | `makeUploadSteps`, `sortAndIndexRows`, `rowTintClass`                                                               |
| `StepUploadComplete.tsx`   | Shared Step 3 result summary                                                                                        |
| `uploadOutcome.ts`         | `normalizeUploadOutcome` and related result helpers                                                                 |
| `index.ts`                 | Barrel export                                                                                                       |

### `ExcelStepDropzone` props

| Prop                 | Type             | Default                              | Description                                                                                                   |
| -------------------- | ---------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `uploadFile`         | `File \| null`   | —                                    | Currently selected file                                                                                       |
| `parsedRows`         | `array`          | `[]`                                 | SheetJS-parsed rows for row-count display                                                                     |
| `parsedDuplicates`   | `array \| null`  | `null`                               | Intra-file duplicates. `null` = feature does not use duplicate detection (hides the duplicate panel entirely) |
| `parseError`         | `string \| null` | `null`                               | Client-side parse or header error                                                                             |
| `parseWarnings`      | `array`          | `[]`                                 | Non-blocking precision warnings from `parseExcelBufferSafe`                                                   |
| `headersMissing`     | `string[]`       | `[]`                                 | Missing required column names                                                                                 |
| `fileError`          | `string \| null` | —                                    | File type or size validation error                                                                            |
| `shaking`            | `bool`           | —                                    | Applies `ANIMATE_SHAKE` to the dropzone when true                                                             |
| `verifying`          | `bool`           | —                                    | True while the verify request is in flight                                                                    |
| `maxFileSize`        | `number`         | —                                    | Maximum accepted file size in bytes                                                                           |
| `onShakingEnd`       | `func`           | —                                    | `onAnimationEnd` handler — resets the shaking flag                                                            |
| `onFile`             | `func`           | —                                    | `(file: File) => void` — called when a file is dropped or selected                                            |
| `onRemoveFile`       | `func`           | —                                    | Clears the selected file and resets to step 1                                                                 |
| `onProceed`          | `func`           | —                                    | Triggers the verify step                                                                                      |
| `onDownloadTemplate` | `func`           | —                                    | Generates and downloads the sample .xlsx template                                                             |
| `formatFileSize`     | `func`           | —                                    | `(bytes: number) => string`                                                                                   |
| `requiredHeaders`    | `string[]`       | `[]`                                 | Header names shown in the requirements panel                                                                  |
| `dropzoneLabel`      | `string`         | Localized dictionary text            | Idle label inside the dropzone                                                                                |
| `proceedLabel`       | `string`         | Localized dictionary text            | Text on the Proceed button                                                                                    |

### Usage — wrapper tab component pattern

```jsx
import Stepper from "../../../../components/ui/Stepper";
import { ExcelStepDropzone, makeUploadSteps } from "../../../../components/shared/ExcelUploadStepper";
import { BASE_COLOR_BG, STANDARD_BORDER } from "../../../../assets/styles/pre-set-styles";
import StepVerify from "./StepVerify";
import StepComplete from "./StepComplete";

// `labels` holds localized text: { uploadLabel, uploadDescription, verifyLabel, verifyDescription, completeLabel }
const STEPS = makeUploadSteps(labels.completeDescription, labels);

export function UploadTab(props) {
    const { currentStep } = props;
    return (
        <div className={`p-8 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER} shadow-lg`}>
            <Stepper steps={STEPS} current={currentStep - 1} variant="numbered" orientation="horizontal" />
            <div className="mt-10">
                {currentStep === 1 && (
                    <ExcelStepDropzone
                        uploadFile={props.uploadFile}
                        parsedRows={props.parsedRows}
                        parseError={props.parseError}
                        fileError={props.fileError}
                        shaking={props.shaking}
                        verifying={props.verifying}
                        maxFileSize={props.maxFileSize}
                        onShakingEnd={() => props.setShaking(false)}
                        onFile={props.handleDropzoneFile}
                        onRemoveFile={props.handleClearFile}
                        onProceed={props.proceedToVerify}
                        onDownloadTemplate={props.handleDownloadTemplate}
                        formatFileSize={props.formatFileSize}
                        requiredHeaders={props.requiredHeaders}
                        dropzoneLabel="Drag & drop your Feature Excel file"
                        proceedLabel="Proceed to Verify"
                    />
                )}
                {currentStep === 2 && <StepVerify {...props} />}
                {currentStep === 3 && props.uploadResult && <StepComplete {...props} />}
            </div>
        </div>
    );
}
```

### `makeUploadSteps` usage

```js
import { makeUploadSteps } from "../../../../components/shared/ExcelUploadStepper";

// First argument: the feature's step-3 description. Second: the localized step labels.
// All visible text comes from feature or dictionary copy, never from literals.
const steps = makeUploadSteps(completeDescription, { uploadLabel, uploadDescription, verifyLabel, verifyDescription, completeLabel });
```

### Exclude / Restore Pattern

#### When to use

Any Step 2 verify table that needs per-row soft exclusion before the final save. A row that is excluded is visually deprioritised (opacity-50, sinks to the bottom of the table via `sortAndIndexRows`) but is never deleted from the local state — the user can restore it at any time before saving.

#### Shared component

`ExcludeRestoreButton` — imported from `src/components/shared/ExcelUploadStepper/`.

| Prop                 | Type       | Required | Default                            | Description                                        |
| -------------------- | ---------- | -------- | ---------------------------------- | -------------------------------------------------- |
| `excluded`           | `boolean`  | Yes      | —                                  | Whether the row is currently excluded.             |
| `onToggle`           | `function` | Yes      | —                                  | Callback fired with no arguments when clicked.     |
| `status`             | `string`   | Yes      | —                                  | Row's classification status from the verify step.  |
| `excludableStatuses` | `string[]` | No       | `["Create", "Update", "Conflict"]` | Rows whose status is not in this list render null. |

The component renders `null` (no DOM node) when `status` is not in `excludableStatuses` — `"Retain"` rows never show the button because they are already in the DB and cannot be soft-excluded.

#### How the three helpers work together

| Helper                                     | Role                                                                                                                                                                       |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sortAndIndexRows(rows, sortOrder)`        | Sorts rows by status priority and sinks excluded rows to the bottom. Returns `{ row, originalIndex }` pairs so the hook's array index is preserved for `handleExcludeRow`. |
| `rowTintClass(status, excluded, colorMap)` | Returns the correct background class for the row. Excluded rows receive `opacity-50` automatically regardless of status.                                                   |
| `ExcludeRestoreButton`                     | Renders the Exclude/Restore toggle. Pass `excluded`, `onToggle`, and `status` — the component handles which icon and colour to show.                                       |

#### Example usage in a StepVerify table cell

```jsx
import { ExcludeRestoreButton, rowTintClass, sortAndIndexRows } from "../../../../components/shared/ExcelUploadStepper";

// In the table body:
{
    sortedRows.map(({ row, originalIndex }, displayIdx) => (
        <tr key={originalIndex} className={rowTintClass(row.status, row.excluded, STATUS_COLOR_MAP)}>
            {/* ... data cells ... */}
            <td className="px-3 py-2 whitespace-nowrap">
                <ExcludeRestoreButton excluded={row.excluded} onToggle={() => handleExcludeRow(originalIndex)} status={row.status} />
            </td>
        </tr>
    ));
}
```

#### Feature matrix

No template feature mounts the stepper yet; it ships as shared infrastructure for project upload features. Typical shapes:

| Upload shape            | Excludable statuses                                            | Notes                                                           |
| ----------------------- | -------------------------------------------------------------- | --------------------------------------------------------------- |
| Upsert (create/update)  | `Create`, `Update`, `Conflict` (default)                       | All three actionable statuses                                   |
| Upsert with inline edit | `Create`, `Update`, `Conflict` (default)                       | Conflict rows also show an Edit button alongside                |
| Insert-only             | `Create` (default applies — no Update/Conflict statuses exist) | Only Create rows reach this component with an excludable status |

All three use `<ExcludeRestoreButton>` without an `excludableStatuses` override — the default `["Create", "Update", "Conflict"]` covers them. Only pass `excludableStatuses` explicitly when a feature has a genuinely different status vocabulary.

#### Rules

- **Never copy the inline button** — always import `ExcludeRestoreButton` from `src/components/shared/ExcelUploadStepper/`.
- **Use the default `excludableStatuses`** — do not pass a custom override unless the feature's status vocabulary genuinely differs from the standard three.
- **Excluded rows always remain in local state** — the hook's `handleExcludeRow` toggles the `excluded` flag; it never splices the array.
- **Save count and payload must filter out excluded rows** — the hook filters `rows.filter(r => !r.excluded)` before sending to the API, and derives the actionable count from that filtered set.

### Rules

- **Never duplicate the dropzone/upload step** — always use `ExcelStepDropzone` from `src/components/shared/ExcelUploadStepper/`.
- **Use `makeUploadSteps` for step definitions** — never inline the 3-step array in a feature helper or tab component.
- **Use `sortAndIndexRows` + `rowTintClass` from shared helpers** — never copy these functions into feature-level helper files.
- **Use `ExcludeRestoreButton` for per-row soft exclusion** — never inline the Exclude/Restore button in a feature StepVerify component.

---

## 5. Security: CWE & CVE Hardening Guidelines

Rules apply to **every feature** in this codebase.

### 5.1 Authentication & Session (CWE-287, CWE-384)

- JWT tokens stored **only in HTTP-only cookies** (set by server).
  Never store tokens in `localStorage`, `sessionStorage`, or React state.
- CSRF token lives **in memory only** (`CsrfService._token`).
  Never written to localStorage or non-HTTP-only cookie.
- Logout goes through the feature (`auth.hook.ts` `logout()`), which calls the server and then `AuthService.signout()`. `signout()` only clears client state (localStorage hints, request cache, in-memory CSRF token); it cannot remove an HTTP-only cookie.
- `ProtectedRoute` re-verifies token on every mount — don't cache role checks across navigations at component level.

### 5.2 Cross-Site Request Forgery (CWE-352)

- `HttpClient` auto-injects `x-csrf-token` on every mutating request (POST, PUT, PATCH, DELETE). **Never bypass this interceptor** by importing Axios directly.
- On 403 with `CSRF_TOKEN_INVALID`, interceptor retries once after `CsrfService.forceRefresh()`. No manual handling needed.

### 5.3 Cross-Site Scripting (CWE-79)

- React JSX escapes all interpolated strings. **Never use `dangerouslySetInnerHTML`** unless content sanitised with DOMPurify first.
- User-supplied values in `href` must validate to start with `https://` or `/` — never `javascript:`.

```jsx
// ⚠ Dangerous
<a href={user.url}>Visit</a>;

// ✅ Safe
const safeHref = /^(https?:\/\/|\/)/.test(user.url) ? user.url : "#";
<a href={safeHref}>Visit</a>;
```

### 5.4 Sensitive Data Exposure (CWE-200, CWE-312)

- Never log tokens, passwords, or PII to console in any environment. Remove all `console.log(token)` before committing.
- Mask emails and sensitive values in UI using `maskEmail()` from `src/utils/formatters.ts`.
- New `localStorage` writes: never store raw tokens, passwords, or full PII — store only non-sensitive identifiers.

### 5.5 Input Validation (CWE-20)

- Validate on both client **and** server. Client validation is UX only.
- Use helpers in `src/utils/validators.ts`:

```js
import { isValidEmail, isStrongPassword, isNonEmpty, validateRequired } from "../../utils/validators";

const { valid, missing } = validateRequired(form, ["username", "email", "password"]);
if (!valid) {
    /* … */
}
if (!isValidEmail(form.email)) {
    /* … */
}
if (!isStrongPassword(form.password)) {
    /* … */
}
```

### 5.6 Error Handling — Information Leakage (CWE-209)

- Production builds show only generic messages to user. Full error details go to server log, not UI.

```jsx
// ⚠ Exposes stack trace
<p>{err.stack}</p>

// ✅ Safe
<Alert variant="danger">Something went wrong. Please try again.</Alert>
```

- Wrap every view in `ErrorBoundary` to catch unexpected render errors:

```jsx
<ErrorBoundary>
    <MyFeatureView />
</ErrorBoundary>
```

### 5.7 Dependency Security (CVE hygiene)

- Run `bun audit` before every release. Address critical/high severity advisories.
- Pin exact versions for security-sensitive packages (auth, crypto, HTTP).
- Never commit `.env` files. Only `NEXT_PUBLIC_*` variables are inlined into the browser bundle at build time — never put a secret in one.

### 5.8 Content Security Policy (CSP)

Configure web server or CDN to send:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  connect-src 'self' <your-api-origin>;
  frame-ancestors 'none';
```

`frame-ancestors 'none'` mitigates clickjacking (CWE-1021).

### 5.9 Secure HTTP Headers

Server must send:

```
X-Content-Type-Options: nosniff           # CWE-430
X-Frame-Options: DENY                    # CWE-1021
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), camera=(), microphone=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

### 5.10 Race Conditions & State (CWE-362)

- Always set `cancelled` flag in `useEffect` async functions and check before calling `setState`. See `ProtectedRoute.tsx` for reference pattern.
- `useRequest` hook deduplicates in-flight requests at module scope — use instead of raw `useEffect` + fetch for data loading.

### 5.11 Untrusted files parsed in the browser (CWE-409, CWE-1321)

The Archive Reader (`features/systemadmin/logsmanagement/archiveReader.hook.ts`) parses user-supplied Excel and ZIP files entirely in the browser. Any feature that does the same follows its guards:

| Input | Guard (constant) | Limit |
| --- | --- | --- |
| ZIP | entry count (`MAX_ZIP_ENTRIES`) | 2000 entries |
| ZIP | total uncompressed text (`MAX_UNCOMPRESSED_BYTES`) | 200 MB — checked against the header's declared size **before** inflating (`declaredUncompressedSize`), then counted while streaming (`readEntryText` pauses the inflater and rejects once the budget is spent, so a lying header cannot force a full inflate) |
| XLSX | file size (`MAX_XLSX_FILE_BYTES`) | 25 MB, checked before reading |
| XLSX | declared XML of sheets + `sharedStrings.xml` (`MAX_XLSX_UNCOMPRESSED_BYTES`) | 64 MB, read from the ZIP central directory before exceljs loads; an unknown size is treated as over the limit |

- Check the magic bytes first; reject an Office container where a plain ZIP is expected (`[Content_Types].xml`).
- Look up header names with `Object.hasOwn` on a fixed map, never `map[header]`, so a header named `__proto__` cannot select a prototype property.
- Flatten every cell with `toArchiveCell(cell.value)` before rendering. A workbook re-saved in Excel holds rich-text, formula, hyperlink and error cells as **objects**; rendering one crashes React ("Objects are not valid as a React child"). `toArchiveCell` returns a string or number: rich text → joined text, formula → its result, error → its code, `Date` → ISO string, anything else (or nesting deeper than 4) → `""`.
- Only the hook's own `ArchiveValidationError` messages (localized) are shown to the user; chunk-load and library errors show the generic localized fallback.
- Known residual: exceljs inflates XLSX parts internally, so an XLSX whose header lies about its size is bounded only by the 25 MB file cap, not stream-counted.

---

## 6. Routing & Access Control

> **Roles are STRINGS, not numbers.** `ProtectedRoute` compares
> `role.includes(user.role)` where `user.role` is the `T_ADMINS_DEV.ROLE` value
> (`"SUPER_ADMIN" | "ADMIN" | "USER"`). Passing a numeric array — `role={[2, 3]}` —
> matches nothing and **silently denies every user**, including a super admin.

```tsx
// src/types/auth.ts — define ALL roles here. The value is the string persisted
// in T_ADMINS_DEV.ROLE; the `Role` type rejects numbers at compile time.
export const ROLES = { SADMIN: "SUPER_ADMIN", ADMIN: "ADMIN", USER: "USER" } as const;

// Role-only guard — a route group layout guards every page beneath it.
// src/app/[lang]/(authenticated)/layout.tsx
export default function Layout({ children }: { children: ReactNode }) {
    return <ProtectedRoute role={ALL_ROLES}>{children}</ProtectedRoute>;
}
// → src/app/[lang]/(authenticated)/dashboard/page.tsx  is served at /<lang>/dashboard/

// Role + fine-grained permission — `check` is a predicate over the decoded user;
// the app defines the permission vocabulary, the template ships only the mechanism.
// src/app/[lang]/(reports)/layout.tsx
export default function Layout({ children }: { children: ReactNode }) {
    return (
        <ProtectedRoute role={[ROLES.ADMIN, ROLES.SADMIN]} check={(user) => user.permissions?.includes("REPORTS") ?? false}>
            {children}
        </ProtectedRoute>
    );
}
// → src/app/[lang]/(reports)/reports/page.tsx
```

Canonical role source: `ROLES`, `ALL_ROLES` and the `Role` type in `src/types/auth.ts` (mirrored by `VALID_ROLES` in `features/systemadmin/adminmanagement/adminmanagement.hook.ts`). Current route gates:

| Routes | Access |
| --- | --- |
| `/home`, `/auth`, `/user/logout`, `/about/{getting-started,database-connection,mira-orm,money,cors-setup,changelog,help}` | public |
| `/dashboard`, `/auth/change-password` | `ALL_ROLES` |
| `/system/{admin-management,logging-and-observability,data-integrity,data-purge}` | `SUPER_ADMIN` |
| `/support/dev-docs` | `ADMIN`, `SUPER_ADMIN` |
| `/support/{architecture,runtime}` | `SUPER_ADMIN` |

`HelpAssistant`, `ServerStatusBanner`, `ServerStatusWatch` and `ServerLockGuard` are mounted globally. The fixed-height shell scrolls inside `#app-main-scroll`; `BARE_ROUTES` render without chrome and `NAVBAR_ONLY_ROUTES` is currently empty. Sidebar groups (`nav.config.tsx`): Reference, System, Support.

**Outage lock, countdown and auto-redirect.** `ServerLockGuard` (renders `null`, inside the Router) reads `useServerLock({ tick: false })`: `locked` = phase `restarting`|`unavailable` **and** `visible` (the banner's own reveal: restarting/OUTAGE at once, a network failure after `SERVER_SHOW_AFTER_MS`); `shouldRedirect` = store severity `danger` (the store's own `SERVER_DANGER_AFTER_MS` timer — never add a second timer). While locked and not on the 523 route (`outageRoute.ts` `isOutageRoute`) a layout effect runs `serverLockDom.applyServerLock(document)`: `html[data-server-locked]` (dimming CSS in `assets/styles/index.css`), `inert` on each **control** (never on a container — inert is inherited and would kill exemptions and scrolling), a MutationObserver for late-mounted controls, a capture click blocker for non-semantic targets, and blur of a locked focused control; the returned release undoes exactly that. Locked controls carry `data-server-inert`; the dimming CSS keys on it, so dimmed = locked. Exempt (`LOCK_EXEMPT_SELECTOR`): `[data-lock-exempt]`, the banner, `.Toastify`. **Rule:** a control that must work during an outage — local-only actions and anything that closes an overlay — carries `data-lock-exempt` (today: `ThemeToggle` in `Navbar`/`SidebarHeader`, `LocaleSwitcher`, the `Modal` and `Drawer` ×, `ProfileModal`, the Gallery lightbox and Help Assistant close buttons). The lock is UX only, not an access control: the API stays authoritative. `useOutageRedirect`, on `shouldRedirect`, once per episode id: `handOffErrorPagePayload({ code: 523, …, returnTo: returnToFor(pathname, search) })` then `navigate(OUTAGE_ROUTE, { replace: true })`. The banner shows " · Redirecting in Ns" (dictionary `serverStatus.redirectingIn` / `secondsUnit`, composed with `fillSlots`; countdown `aria-hidden`, one sr-only sentence) while locked and not danger. WCAG 2.2.1: the forced redirect is an essential time limit. The 523 page's `available` latch is unchanged (Continue is required) except for paths in `useServiceRecovery` `AUTO_CONTINUE_PATHS` (empty in the template; add unattended public screens there).

`ProtectedRoute` props: `role` (array of role strings), `check` (`(user) => boolean`),
`redirectTo` (default `/unauthorized`).

Permission predicates (`check`) are defined **inline in the route group's `layout.tsx`**, not in a shared constant — keeps access control readable and co-located with the routes it guards.

---

## 7. State Management Guidelines

| Data type                  | Solution                                        |
| -------------------------- | ----------------------------------------------- |
| Server data with caching   | `useRequest` hook                               |
| Auth state                 | `AuthService.isAuth()` (cached 5 min)        |
| UI / local component state | `useState` / `useReducer`                       |
| Cross-component UI state   | React context (`LayoutContext`, `ThemeContext`) |
| Form state                 | Local `useState` object                         |
| Global server mutations    | `useCallback` inside feature hook               |

Never use external state managers (Redux, Zustand, etc.) unless explicitly required — existing patterns cover all standard cases.

### 7.1 Preventing Duplicate Requests (React Strict Mode)

React Strict Mode intentionally mounts → unmounts → remounts every component in development to surface side-effect bugs. This means every `useEffect` fires **twice** on mount. The `cancelled` flag guards stale `setState` calls but does **not** prevent the HTTP call in the second invocation — each mount gets its own fresh `cancelled = false` closure.

**Decision table — how to guard mount-time fetches:**

| Fetch mechanism                          | Protection against duplicate HTTP calls                                   | Notes                                      |
| ---------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------ |
| `useRequest`                             | **Built-in** — module-scope `IN_FLIGHT` map deduplicates concurrent calls | Preferred for all server data              |
| `AuthService.isAuth()`                | **Built-in** — 5-min internal cache absorbs the second call               | No guard needed in consuming hooks         |
| Raw `useCallback` fetcher in `useEffect` | **Must add `initFiredRef` guard manually**                                | Required whenever `useRequest` is not used |

**The `initFiredRef` pattern (mandatory for raw fetchers):**

```js
// ✅ CORRECT — ref persists across Strict Mode's artificial unmount/remount
const initFiredRef = useRef(false);

useEffect(() => {
    if (initFiredRef.current) return;
    initFiredRef.current = true;

    let cancelled = false; // still needed to guard setState after real unmount
    const run = async () => {
        if (cancelled) return;
        await Promise.all([fetchA(), fetchB()]);
    };
    run();
    return () => {
        cancelled = true;
    };
}, [fetchA, fetchB]);
```

```js
// ❌ WRONG — cancelled flag does not prevent the duplicate HTTP call
useEffect(() => {
    let cancelled = false;
    fetchData(); // fires again on Strict Mode remount
    return () => {
        cancelled = true;
    };
}, [fetchData]);

// ❌ WRONG — no guard at all
useEffect(() => {
    fetchEntries(); // fires twice in Strict Mode
}, [fetchEntries]);
```

**Why `useRef` works but a local variable does not:** `useRef` values survive the artificial cleanup/remount cycle — the second invocation reads `initFiredRef.current === true` and exits before making any HTTP call. When the component genuinely unmounts (navigation away), the ref is destroyed along with the component instance, so a fresh mount creates a new ref at `false` and fetches correctly.

**Checklist — before writing a new hook with `useEffect` fetching:**

- [ ] Can I use `useRequest`? If yes — do it. Deduplication is automatic.
- [ ] Am I calling only `AuthService.isAuth()`? It caches internally — no guard needed.
- [ ] Am I calling any other async/API function from `useEffect`? → Add `initFiredRef`.

---

## 8. Performance Guidelines

### Code splitting — lazy-load views only

```jsx
const LogsManagementView = lazy(() => import("./features/systemadmin/logsmanagement/LogsManagement.view"));
// ⚠ Never lazy-load shared UI components
```

### Heavy libraries — load on use, never at module top level

exceljs (~245 KiB gzipped) and jszip load only when a workbook or archive is actually parsed or exported. Static-importing either puts it in the first-load bundle of every route that imports the module (it once cost the Logging & Observability page ~300 KiB).

```ts
// ✅ exceljs — through the shared loader; only `import type` at top level
import type * as ExcelJS from "exceljs";
import { loadExcelJS } from "@/utils/excelUtils";
const { Workbook } = await loadExcelJS();

// ✅ jszip — dynamic import at the point of use
const { default: JSZip } = await import("jszip");

// ✗ Never
import ExcelJS from "exceljs";
import JSZip from "jszip";
```

A chunk can fail to load (offline, stale deploy). Every caller catches it and shows its localized error toast, never the raw `err.message`.

### Data fetching — use `useRequest`

```js
const { data: users, loading, refetch } = useRequest("users/list", () => httpClient.get("users").then((r) => r.data), { staleTime: 60_000 });
```

### Memoisation — only where measurable

```jsx
// Large pure list components
export const DataTable = memo(({ rows, columns }) => {
    /* … */
});

// Handlers passed as props
const handleDelete = useCallback((id) => widgetApi.delete(id), []);

// Expensive derived data
const filtered = useMemo(() => rows.filter((r) => r.active), [rows]);
```

### Images

```jsx
<img src={url} alt={desc} width={400} height={300} loading="lazy" decoding="async" />
```

---

## 9. File & Folder Structure

```
src/
├── assets/styles/
│   ├── index.css           # @theme tokens, animations (fonts: app/fonts.ts)
│   └── pre-set-styles.ts   # Tailwind class constants + animation system
├── components/
│   ├── charts/             # ApexCharts wrappers
│   ├── feedback/           # ErrorBoundary, LoadingSpinner
│   ├── forms/              # Input, Select, Toggle, FileInput, …
│   ├── layout/             # Navbar, Sidebar, Footer, BottomNav, LoadingScreen
│   ├── routing/            # ProtectedRoute
│   ├── shared/             # Cross-feature pieces:
│   │                       #   ExcelUploadStepper/ (index, ExcelStepDropzone, ExcludeRestoreButton,
│   │                       #     StepUploadComplete, excelStepperHelpers, uploadOutcome)
│   │                       #   DocsPage/ (DocShell, WhereToGoNext, DefRow, CodeBlock, Callout)
│   │                       #   serverStatus/, systemMap/, HelpAssistant
│   │                       #   VerifyStatusSummary, VerifyStatusBadge, verifyStatus.ts,
│   │                       #   StatusFilterPills, ExportButtons, EmailFailureModal, money.ts
│   └── ui/
│       ├── typography/     # Heading, Paragraph, List, Link, Divider, …
│       └── *.tsx           # All other UI components
├── contexts/               # layout/, theme/, security/ (Csrf), version/
├── features/
│   ├── auth/               # Login, Logout, ChangePassword
│   ├── dashboard/  home/  personalize/
│   ├── other/              # Reference pages: gettingstarted, databaseconnection, miraorm, money, corssetup
│   ├── systemadmin/        # adminmanagement, logsmanagement (+ archiveReader.hook), metrics,
│   │                       #   integrity, datapurge
│   ├── support/            # architecture, changelog, devdocs, help, runtime
│   └── <feature>/
│       ├── <feature>.api.ts
│       ├── <feature>.hook.ts
│       ├── <Feature>.page.tsx           ← server shell (no directive); renders text + islands
│       ├── <feature>.content.ts         ← static data for a server page (pure fn, not a hook)
│       ├── i18n/                        ← {en-US,it,es,fr,de,index}.ts feature text (index is server-only)
│       ├── <Feature>.view.tsx           ← client orchestrator ("use client"); calls hook, fans out props to tab components
│       └── components/                  ← add when view exceeds ~400 lines
│           ├── <TabName>Tab.tsx         ← one file per tab / major section
│           ├── <ModalName>Modal.tsx     ← one file per modal
│           └── shared/                  ← sub-components + pure helpers used by 2+ components
├── hooks/                  # useDebounce, useDocumentTitle, usePagination, useRequest, useLiveStream,
│                           #   useSessionWarning, useExportAccess, useScrollportHeightVar, useHydrated, usePresence
├── app/                    # Next.js App Router — routes only
│   ├── (root)/             # "/" → best-locale redirect (own root layout)
│   ├── providers/          # AppProviders (provider chain + boot, ex-main.jsx)
│   └── [lang]/             # layout.tsx (html lang, metadata), page.tsx, one folder per route
│       ├── (authenticated)/ (super-admin)/ (admin)/   # guarded route groups
├── i18n/                   # config.ts, LocaleProvider.tsx, nav.ts, dictionaries/
├── lib/
│   ├── auth/AuthService.ts
│   ├── security/CsrfService.ts
│   ├── http/HttpClient.ts
│   └── navigation/         # locale-aware Link/useNavigate/… + hard.ts
├── types/                  # auth.ts (ROLES, Role, AuthUser), api.ts
├── config/  constants/     # apiBase, routes, appVersion; currencies, httpStatus
├── views/                  # errors/ (error routes + i18n), coming-soon/
└── utils/                  # chartDefaults, formatters, storage, tokens, validators, pagination,
                            #   clientLogger, frontendMetrics, serverStatus, excelUtils, retryAfter, …
```

### Docs pages — sticky rail offset

`DocShell.tsx` pins its side rail with `RAIL_TOP = "lg:top-6"`; pass `railTop` to override. `DateJourneyNav`, `DocIndexNav` and `HelpCategoryNav` use the same `lg:top-6`. The offset is relative to `#app-main-scroll` (the scrolling element), not the viewport — do not add the navbar height.

---

## 10. Naming Conventions

| Artifact           | Convention               | Example                                  |
| ------------------ | ------------------------ | ---------------------------------------- |
| Component file     | PascalCase + `.tsx`      | `UserCard.tsx`                           |
| View file          | PascalCase + `.view.tsx` | `Dashboard.view.tsx`                     |
| Page shell (server) | PascalCase + `.page.tsx` | `Help.page.tsx`                         |
| Static content     | camelCase + `.content.ts` | `home.content.ts`                      |
| Feature text       | `i18n/<locale>.ts` + `i18n/index.ts` | `i18n/de.ts`                |
| Hook file          | camelCase + `.hook.ts`   | `user.hook.ts`                           |
| API file           | camelCase + `.api.ts`    | `user.api.ts`                            |
| Utility file       | camelCase + `.ts`        | `formatters.ts`                          |
| CSS class constant | SCREAMING_SNAKE          | `MAIN_BUTTON`                            |
| Component export   | Named + default          | `export function X` + `export default X` |

---

## 11. Accordion, Tabs, and Multi-panel Layouts

Use `Tabs` for horizontal navigation, `Accordion` for vertical collapsible sections.
Prefer `Tabs` when all panels visible above fold; prefer `Accordion` for long FAQ/settings pages.

```jsx
<Tabs
  variant="pill"
  tabs={[
    { id: 'profile', label: 'Profile', content: <ProfilePanel /> },
    { id: 'security', label: 'Security', content: <SecurityPanel /> },
  ]}
/>

<Accordion
  variant="separated"
  multiple
  items={[
    { id: 'q1', title: 'How do I reset my password?', content: <p>…</p> },
  ]}
/>
```

### 11.1 Tabs + Inline Action Button (Standardized Pattern)

When a tab needs a single primary action (e.g. Refresh), place it **inline with the tab pill bar** using an absolute-positioned container. The action button appears only when the target tab is active.

**Rules:**

- Wrap `<Tabs>` in `<div className="relative">`.
- Conditionally render a `<div className="absolute top-0 right-0 z-10">` with the action `<Button>` inside.
- Use `variant="primary"` and `size="sm"` for the button — matches the Log Management pattern.
- Use `faRotateRight` from `@fortawesome/free-solid-svg-icons`; apply `animate-spin` on the icon while loading.
- Track the active tab via the hook's `activeTab` state (passed to `onChange`), **not** a separate local `useState` in the view.
- Do **not** add a right margin to an icon inside `<Button>`: `Button` already spaces icon and label with `gap-inline-sm` (8 px).
- Do **not** place the action button inside the tab's `content` — keep it at the view level so it sits on the nav bar row.

```jsx
import { faRotateRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Button from "../../../components/ui/Button";
import { Tabs } from "../../../components/ui/Tabs";

// In the view — hook.activeTab is already tracked by the feature hook
<div className="relative">
    {hook.activeTab === "masterfile" && (
        <div className="absolute top-0 right-0 z-10">
            <Button variant="primary" size="sm" onClick={hook.refetchMasterList} disabled={hook.masterListLoading}>
                <FontAwesomeIcon icon={faRotateRight} className={`w-3.5 h-3.5 ${hook.masterListLoading ? "animate-spin" : ""}`} />
                Refresh
            </Button>
        </div>
    )}
    <Tabs tabs={tabs} variant="pill" size="md" defaultTab="upload" onChange={hook.handleTabChange} />
</div>;
```

The snippet above is illustrative (`masterfile` is a placeholder tab key).

---

## 12. Animation System

All animation, transition, motion constants defined in `src/assets/styles/index.css` and exposed as named exports from `src/assets/styles/pre-set-styles.ts`.

> **Rule:** Always use named constant or animation class from `index.css`. Never hard-code `transition: all 300ms` inline — use design tokens.

---

### 12.1 Easing Curves

Easing lives in `:root` as CSS custom properties. Reference in `style={{ transition: ... }}` or raw CSS. Never write a raw bezier curve; use a token.

**There is no overshoot anywhere** (owner decision, 2026-12-07). `--ease-smooth` is a critically damped curve (a `linear()` spring where supported, a bezier fallback otherwise) that never exceeds 1. Every legacy spring / bounce / overshoot name is kept as an alias of it, so existing call sites and constants stay valid. Prefer `--ease-smooth` in new code.

| CSS var              | Curve                                    | When to use                                                |
| -------------------- | ---------------------------------------- | ---------------------------------------------------------- |
| `--ease-smooth`      | `linear(...)` spring, fallback `cubic-bezier(0.32, 0.72, 0, 1)` | **Default for entrances, buttons, toggles, panels, cards** |
| `--ease-standard`    | `cubic-bezier(0.4, 0, 0.2, 1)`           | General colour/opacity changes, nav links                  |
| `--ease-decelerate`  | `cubic-bezier(0, 0, 0.2, 1)`             | Elements entering screen (ease-out)                        |
| `--ease-accelerate`  | `cubic-bezier(0.4, 0, 1, 1)`             | **Every exit** (ease-in)                                   |
| `--ease-snap`        | `cubic-bezier(0.2, 0, 0, 1)`             | Tooltips, instant snap                                     |
| `--ease-spring`, `--ease-spring-soft`, `--ease-spring-hard`, `--ease-bounce`, `--ease-bounce-out`, `--ease-overshoot` | alias of `var(--ease-smooth)` | Legacy names, kept so call sites need no change |

```jsx
// Using a CSS easing token in an inline style
<div style={{ transition: `transform var(--duration-moderate) var(--ease-smooth)` }} />
```

---

### 12.2 Duration Tokens

| CSS var               | Value | Use case                                  |
| --------------------- | ----- | ----------------------------------------- |
| `--duration-instant`  | 80ms  | Ripple click feedback, micro interactions |
| `--duration-fast`     | 150ms | Tooltip show/hide, snap interactions      |
| `--duration-normal`   | 250ms | Most UI state transitions                 |
| `--duration-moderate` | 350ms | Modals, drawers, slide animations         |
| `--duration-slow`     | 500ms | Page enters, hero animations              |
| `--duration-lazy`     | 700ms | Background decorations, ambient motion    |
| `--duration-exit-fast`     | 100ms | Reduced-motion fade-out, tiny exits          |
| `--duration-exit`          | 175ms | Exits of normal entrances (dropdown, popover, select list; `POPOVER_EXIT_MS`) |
| `--duration-exit-moderate` | 250ms | Exits of moderate entrances (modal, drawer, toast; `OVERLAY_EXIT_MS`) |

Exits run at about 70 % of the matching entrance and use `--ease-accelerate`. UI motion stays at or under 400 ms. Never hard-code a duration: `duration-(--duration-fast)` / `ease-(--ease-standard)` in Tailwind, `var(--duration-*)` in CSS and inline styles (`test/unit/styles/noHardcodedMotion.test.ts` enforces it). The JS constants `OVERLAY_EXIT_MS` and `POPOVER_EXIT_MS` in `pre-set-styles.ts` must equal the CSS tokens.

```jsx
// Combining tokens
<div style={{ transition: `opacity var(--duration-normal) var(--ease-decelerate)` }} />
```

---

### 12.3 Transition Preset Classes

Import from `pre-set-styles.ts` or use class name directly.

> **Tailwind v4 note:** `translate-*`, `scale-*` and `rotate-*` set the separate CSS properties `translate` / `scale` / `rotate`, not `transform`. Every custom transition class therefore lists all four, otherwise the motion jumps instead of animating. Never pair a `duration-(--x)` utility with a `TRANSITION_*` constant on one element.

```jsx
import { TRANSITION_SMOOTH, TRANSITION_SPRING, TRANSITION_BOUNCE, TRANSITION_SNAP, TRANSITION_LAZY, TRANSITION_OVERLAY } from "../../assets/styles/pre-set-styles";
```

| Constant            | Class               | What it transitions                       | Best for                            |
| ------------------- | ------------------- | ----------------------------------------- | ----------------------------------- |
| `TRANSITION_SMOOTH` | `transition-smooth` | transform, translate, scale, rotate + opacity + shadow + bg + color | Nav links, colour swaps, tabs, chevrons |
| `TRANSITION_SPRING` | `transition-spring` | transform, translate, scale, rotate + shadow (smooth easing, legacy name) | Toggles, interactive cards |
| `TRANSITION_BOUNCE` | `transition-bounce` | transform, translate, scale, rotate + opacity (smooth easing, legacy name) | Prefer `TRANSITION_OVERLAY` for panels |
| `TRANSITION_OVERLAY` | `transition-overlay` | translate + transform + opacity; exit (`data-state="closed"`) is 250 ms accelerate | Always-mounted sliding panels (Drawer) |
| `TRANSITION_SNAP`   | `transition-snap`   | transform + opacity (snap easing, 150ms)  | Tooltips                            |
| `TRANSITION_LAZY`   | `transition-lazy`   | All, 700ms standard                       | Decorative, hero, ambient           |

**Shorthand property constants:**

| Constant                      | Class                         | Transitions                    |
| ----------------------------- | ----------------------------- | ------------------------------ |
| `TRANSITION_COLORS`           | `transition-colors-fast`      | color, bg, border (150ms)      |
| `TRANSITION_TRANSFORM_SPRING` | `transition-transform-spring` | transform only (350ms spring)  |
| `TRANSITION_SHADOW`           | `transition-shadow`           | box-shadow (350ms standard)    |
| `TRANSITION_OPACITY`          | `transition-opacity`          | opacity (250ms standard)       |
| `TRANSITION_SCALE_SPRING`     | `transition-scale-spring`     | transform scale (350ms spring) |

---

### 12.4 Enter / Exit Animation Classes

All one-shot animations use `animation-fill-mode: both`. Safe to apply at mount.

```jsx
import { ANIMATE_FADE_IN, ANIMATE_SLIDE_UP, ANIMATE_SCALE_IN, ANIMATE_ENTER_UP, ANIMATE_BOUNCE_IN, ANIMATE_FADE_IN_UP, ANIMATE_FADE_IN_DOWN, ANIMATE_FADE_IN_LEFT, ANIMATE_FADE_IN_RIGHT, ANIMATE_PAGE_ENTER, ANIMATE_PAGE_EXIT } from "../../assets/styles/pre-set-styles";
```

| Constant                  | Class                     | Description                                           |
| ------------------------- | ------------------------- | ----------------------------------------------------- |
| `ANIMATE_FADE_IN`         | `animate-fade-in`         | Opacity 0 → 1. 250ms decelerate.                      |
| `ANIMATE_FADE_OUT`        | `animate-fade-out`        | Opacity 1 → 0. 250ms accelerate. Modal backdrop exit. |
| `ANIMATE_SLIDE_UP`        | `animate-slide-up`        | Y(16px) + fade. 350ms smooth. Panels.                 |
| `ANIMATE_SLIDE_DOWN`      | `animate-slide-down`      | Y(-16px) + fade. 350ms smooth. Top dropdowns.         |
| `ANIMATE_SLIDE_LEFT`      | `animate-slide-left`      | X(16px) + fade. Slides from right.                    |
| `ANIMATE_SLIDE_RIGHT`     | `animate-slide-right`     | X(-16px) + fade. Slides from left.                    |
| `ANIMATE_SCALE_IN`        | `animate-scale-in`        | Scale(0.95) + fade. 250ms smooth. Dropdown, popover, select list. |
| `ANIMATE_SCALE_IN_CENTER` | `animate-scale-in-center` | Scale(0.85) + fade. 500ms smooth. Hero / loading.     |
| `ANIMATE_SCALE_OUT`       | `animate-scale-out`       | Scale(1) → scale(0.96) + fade. 175ms accelerate. Exit of dropdown, popover, select list. |
| `ANIMATE_DIALOG_IN`       | `animate-dialog-in`       | Scale(0.96) + fade. 350ms smooth. Modal panel.        |
| `ANIMATE_DIALOG_OUT`      | `animate-dialog-out`      | Reverse of dialog-in. 250ms accelerate. Modal panel exit. |
| `ANIMATE_SCALE_SPRING`    | `animate-scale-spring`    | Scale(0.96) + fade, no overshoot. FABs, badges.       |
| `ANIMATE_ENTER_UP`        | `animate-enter-up`        | Y(12px) + scale(0.97). **Preferred card/item enter.** |
| `ANIMATE_ENTER_DOWN`      | `animate-enter-down`      | Y(-12px) + scale(0.97). Top-entering items.           |
| `ANIMATE_BOUNCE_IN`       | `animate-bounce-in`       | Scale(0.9) + fade, no overshoot. 350ms. Success states (legacy name). |
| `ANIMATE_FADE_IN_UP`      | `animate-fade-in-up`      | Y(20px) + fade. 350ms. **⚠ Sets `opacity:0` in CSS.** |
| `ANIMATE_FADE_IN_DOWN`    | `animate-fade-in-down`    | Y(-20px) + fade.                                      |
| `ANIMATE_FADE_IN_LEFT`    | `animate-fade-in-left`    | X(20px) + fade.                                       |
| `ANIMATE_FADE_IN_RIGHT`   | `animate-fade-in-right`   | X(-20px) + fade.                                      |
| `ANIMATE_PAGE_ENTER`      | `animate-page-enter`      | Route enter: Y(10px) + scale(0.99). 350ms smooth.     |
| `ANIMATE_PAGE_EXIT`       | `animate-page-exit`       | Route exit: Y(-10px) + scale(0.99). 250ms accelerate. |

> **Note on `animate-fade-in-*`:** These classes set `opacity: 0` in CSS as initial state — element invisible before animation plays. Intentional — do **not** add `opacity-0` manually, doubles effect.

---

### 12.5 Loop / Ambient Animations

**Decorative loops stop after about 5 s** (owner decision): they carry a finite iteration count in the shorthand (float x1, float-sm x2, float-lg x1, bounce-slow x2, heartbeat x3, pulse-scale x3, ping x5, gradient x1, `.fab-hint::after` x2, `.ai-ring-active` x2). Loaders stay infinite: spin, spin-slow, spin-reverse, `.spinner`, pulse, shimmer / `.skeleton`, `.loader-dots`, `.loader-bars`, `.ai-ring`, `.ai-typing`, progress-indeterminate.

**Inline loops follow the same cap.** Error-page art (`src/views/errors/art/*`, `ClientErrorResponses.tsx` `err-*` keyframes) and the coming-soon scaffold (`cs-*`) write `animation: "name Ns [delay] ease N forwards"`. `N = floor(5 / period)` (min 1) so a symmetric keyframe ends on its rest pose; a period over 5 s is compressed to 5 s x 1, except pure rotations (`err-spin-*`, `err-hand-*`, `err-orbit`, `cs-gear-*`) which keep their speed and stop at a fractional turn. `forwards` holds the last frame (no pop back to the base style). Dynamic periods use `loopDur(p)` / `loopCount(p)` from `src/views/errors/art/shared.ts`. Start delays are not counted in the 5 s. Exempt (stay `infinite`): `LoadingScreen` ring / rotate / shield / dots (boot loader), ComingSoon loading dots, progress-bar stripes and shine sweep, terminal typing cursor. `systemMap.css` (`smap-dash` flow dashes) is a separate follow-up. `test/unit/styles/decorativeLoopCap.test.ts` fails on any new `infinite` in `views`, `components/layout`, `components/shared` or `features` that is not on its allowlist. For a dot that must ping forever inside a loader, use `ANIMATE_PING_LOADER` (`animate-ping-loader`, 1 s infinite).

**Rest-pose rule.** A capped loop ends with `forwards`, so its 100% frame is where the element parks. A decorative keyframe must therefore rest on the natural pose: omit the 0% / 100% frames (the element keeps its own opacity and transform) and put the dip or peak at 50%, e.g. `err-twinkle { 50%{opacity:.1;transform:scale(.6)} }`, `err-laser { 50%{opacity:.08} }`. Never write `0%,100%{opacity:<.3}` on a keyframe that is used with `forwards`; only explicit exit/fall keyframes may end hidden (`err-hexfall`, `err-code-fall`, `err-page-fall`, `err-shoot`, `err-zzz`). Enforced by `test/unit/styles/decorativeLoopCap.test.ts`. Related: buttons and anchor-buttons press (`HOVER_PRESS` / `BTN_MOTION`), they never use `hover:scale-*` or `HOVER_LIFT*` (`test/unit/styles/hoverOnButtons.test.ts`).

```jsx
import { ANIMATE_FLOAT, ANIMATE_FLOAT_SM, ANIMATE_FLOAT_LG, ANIMATE_PULSE, ANIMATE_PULSE_SCALE, ANIMATE_PING, ANIMATE_SPIN, ANIMATE_SPIN_SLOW, ANIMATE_SPIN_REVERSE, ANIMATE_HEARTBEAT, ANIMATE_BOUNCE_SLOW, ANIMATE_SHIMMER, ANIMATE_GRADIENT } from "../../assets/styles/pre-set-styles";
```

| Constant               | Class                  | Description                                          |
| ---------------------- | ---------------------- | ---------------------------------------------------- |
| `ANIMATE_FLOAT`        | `animate-float`        | Y ±8px, 3 s, once. Standard floating illustration.   |
| `ANIMATE_FLOAT_SM`     | `animate-float-sm`     | Y ±4px loop, 2.5 s. Small icons, badges.             |
| `ANIMATE_FLOAT_LG`     | `animate-float-lg`     | Y ±14px loop, 4 s. Large hero elements.              |
| `ANIMATE_BOUNCE_SLOW`  | `animate-bounce-slow`  | Gentle bob 2 s loop. Buttons awaiting interaction.   |
| `ANIMATE_HEARTBEAT`    | `animate-heartbeat`    | Double-beat scale pulse. Like buttons, health dots.  |
| `ANIMATE_PULSE`        | `animate-pulse`        | Opacity 1↔0.5. Standard skeleton / loading.          |
| `ANIMATE_PULSE_SCALE`  | `animate-pulse-scale`  | Scale 1↔1.05. "Breathing" CTA, active ring.          |
| `ANIMATE_PING`         | `animate-ping`         | Scale → 2 + opacity 0. Ring behind dot indicators.   |
| `ANIMATE_SPIN`         | `animate-spin`         | 360° at 0.75 s linear. Standard spinner.             |
| `ANIMATE_SPIN_SLOW`    | `animate-spin-slow`    | 360° at 2 s linear. Slow decorative rotation.        |
| `ANIMATE_SPIN_REVERSE` | `animate-spin-reverse` | Counter-clockwise 1.2 s. Inner ring vs outer ring.   |
| `ANIMATE_SHIMMER`      | `animate-shimmer`      | Moving gradient shimmer. Used by `.skeleton` class.  |
| `ANIMATE_GRADIENT`     | `animate-gradient`     | bg-position shift. Combine with gradient background. |

---

### 12.6 Attention Seeker Animations (Validation)

```jsx
import { ANIMATE_SHAKE, ANIMATE_SHAKE_H, ANIMATE_WOBBLE, ANIMATE_HEADSHAKE } from "../../assets/styles/pre-set-styles";
```

| Constant            | Class               | Description                                                                      |
| ------------------- | ------------------- | -------------------------------------------------------------------------------- |
| `ANIMATE_SHAKE`     | `animate-shake`     | Horizontal rapid shake + colour shift to danger. 250ms. For invalid form submit. |
| `ANIMATE_SHAKE_H`   | `animate-shake-h`   | Horizontal shake, no colour shift. 500ms. General error.                         |
| `ANIMATE_WOBBLE`    | `animate-wobble`    | ±5° rotation wobble. 600ms. Playful attention grab.                              |
| `ANIMATE_HEADSHAKE` | `animate-headshake` | translateX + rotateY "head shake". 500ms.                                        |

Under reduced motion `animate-shake` becomes a colour-only flash (`shake-color`, same danger colours, no movement); `animate-shake-h`, `animate-wobble` and `animate-headshake` become still (`attention-still`). Validation errors only; never use shake for decoration.

```jsx
// Standard invalid form shake pattern
const [shaking, setShaking] = useState(false);

const handleInvalidSubmit = () => {
    setShaking(true);
    // Remove the class once animation finishes so it can re-trigger
};

<Card className={shaking ? ANIMATE_SHAKE : ""} onAnimationEnd={() => setShaking(false)}>
    <form>...</form>
</Card>;
```

---

### 12.7 Toast / Notification Animations

`ToastContainerChunk.tsx` passes `cssTransition({ enter: ANIMATE_TOAST_IN_RIGHT, exit: ANIMATE_TOAST_OUT, collapseDuration: 250 })` to react-toastify (not its default Bounce), so toasts use the token keyframes. react-toastify waits for `animationend`: see the reduced-motion contract in 12.14. Reference when building a custom notification layer.

| Constant                 | Class                    | Description                         |
| ------------------------ | ------------------------ | ----------------------------------- |
| `ANIMATE_TOAST_IN_RIGHT` | `animate-toast-in-right` | Slides in from right. 350ms smooth. |
| `ANIMATE_TOAST_IN_LEFT`  | `animate-toast-in-left`  | Slides in from left.                |
| `ANIMATE_TOAST_IN_UP`    | `animate-toast-in-up`    | Slides up from 80px below.          |
| `ANIMATE_TOAST_OUT`      | `animate-toast-out`      | Slides out right + fades, 250ms accelerate. Toastify collapses the height itself. |

---

### 12.8 Hover Patterns

```jsx
import { HOVER_LIFT, HOVER_LIFT_SM, HOVER_LIFT_LG, HOVER_PRESS, HOVER_SCALE, HOVER_GLOW_ORANGE, HOVER_GLOW_PURPLE, HOVER_GLOW_BLUE, HOVER_GLOW_SUCCESS } from "../../assets/styles/pre-set-styles";
```

| Constant             | Class                | Description                                               |
| -------------------- | -------------------- | --------------------------------------------------------- |
| `HOVER_LIFT`         | `hover-lift`         | translateY(-3px) + shadow-lg on hover, -1px active.       |
| `HOVER_LIFT_SM`      | `hover-lift-sm`      | translateY(-2px) + shadow-md. Compact list items.         |
| `HOVER_LIFT_LG`      | `hover-lift-lg`      | translateY(-3px) + shadow-xl. Featured hero cards.        |
| `HOVER_PRESS`        | `hover-press`        | Press only: scale(0.98) on `:active`, no hover change.    |
| `HOVER_SCALE`        | `scale-hover`        | scale(1.05) hover, scale(0.97) active. 250ms smooth.      |
| `HOVER_GLOW_ORANGE`  | `hover-glow-orange`  | Orange brand glow shadow on hover. CTAs, primary buttons. |
| `HOVER_GLOW_PURPLE`  | `hover-glow-purple`  | Purple glow. Accent/secondary buttons.                    |
| `HOVER_GLOW_BLUE`    | `hover-glow-blue`    | Blue glow. Info items, links.                             |
| `HOVER_GLOW_SUCCESS` | `hover-glow-success` | Green glow. Positive actions.                             |

> **Buttons press only** (owner decision): `Button` uses `BTN_MOTION` (`enabled:active:scale-[0.98]`) with `transition-button`; there is no hover lift or hover scale on buttons. Clickable cards keep the small `HOVER_LIFT`.

```jsx
// Card with lift + spring transition
<Card className={`${TRANSITION_SPRING} ${HOVER_LIFT}`}>
    …
</Card>

// Icon button with press feedback
<button className={`${TRANSITION_SNAP} ${HOVER_PRESS}`}>
    <PlusIcon />
</button>
```

---

### 12.9 Animation Delay Helpers

Append to any `animate-*` class to stagger multiple elements.

```jsx
import { ANIM_DELAY_0, ANIM_DELAY_100, staggerDelay, staggerDelayDense } from "../../assets/styles/pre-set-styles";
```

Available constants: `ANIM_DELAY_0`, `ANIM_DELAY_50`, `ANIM_DELAY_75`, `ANIM_DELAY_100`,
`ANIM_DELAY_150`, `ANIM_DELAY_200`, `ANIM_DELAY_250`, `ANIM_DELAY_300`. `ANIM_DELAY_400` to
`ANIM_DELAY_1000` still exist but are `@deprecated`: a stagger past 300 ms feels slow.

---

### 12.10 Stagger Helpers

```jsx
import { staggerDelay, staggerDelayDense } from "../../assets/styles/pre-set-styles";
import { ANIMATE_FADE_IN_UP } from "../../assets/styles/pre-set-styles";

// Standard stagger (0, 50, 100, 150, 200, 250, 300ms; caps at 300ms)
{
    items.map((item, i) => (
        <div key={item.id} className={`${ANIMATE_FADE_IN_UP} ${staggerDelay(i)}`}>
            {item.name}
        </div>
    ));
}

// Dense stagger (0, 50, 75, 100, 150, 200, 300ms) — nav items, menus
{
    navItems.map((item, i) => (
        <a key={item.href} className={`${ANIMATE_FADE_IN_RIGHT} ${staggerDelayDense(i)}`}>
            {item.label}
        </a>
    ));
}
```

---

### 12.11 Composed Constants

Pre-built combos for common motion patterns.

```jsx
import { CARD_ENTER, BUTTON_SPRING, MODAL_BACKDROP, SKELETON_SURFACE, RIPPLE_HOST, FOCUS_RING } from "../../assets/styles/pre-set-styles";
```

| Constant           | Value                                                        | Description                                |
| ------------------ | ------------------------------------------------------------ | ------------------------------------------ |
| `CARD_ENTER`       | `animate-fade-in-up hover-lift`                              | Standard card: enters from below + lifts.  |
| `BUTTON_SPRING`    | `transition-spring hover-glow-orange`                        | Glow + smooth transform transition for custom interactive elements. `Button` itself uses `BTN_MOTION` (press only), not this. |
| `MODAL_BACKDROP`   | `animate-fade-in fixed inset-0 bg-black/50 backdrop-blur-sm` | Modal overlay.                             |
| `SKELETON_SURFACE` | `skeleton`                                                   | Shimmer placeholder from index.css.        |
| `RIPPLE_HOST`      | `ripple-host`                                                | Container for JS-injected ripple elements. |
| `FOCUS_RING`       | `focus-ring`                                                 | Accessible orange focus ring.              |

---

### 12.12 Motion Usage Examples

#### Page-level section reveal

```jsx
// Apply to each section so it animates in as the view mounts
function FeatureView() {
    return (
        <div className="space-y-8">
            <div className={`${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                <H1>Title</H1>
            </div>
            <div className={`${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_100}`}>
                <Paragraph>Body copy…</Paragraph>
            </div>
            <div className={`${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_200}`}>
                <Button>Get started</Button>
            </div>
        </div>
    );
}
```

#### Staggered data list

```jsx
import { ANIMATE_ENTER_UP, staggerDelay, TRANSITION_SMOOTH, HOVER_LIFT_SM } from "../../assets/styles/pre-set-styles";

function ItemList({ items }) {
    return (
        <ul className="space-y-2">
            {items.map((item, i) => (
                <li key={item.id} className={`${ANIMATE_ENTER_UP} ${staggerDelay(i)} ${TRANSITION_SMOOTH} ${HOVER_LIFT_SM}`}>
                    {item.name}
                </li>
            ))}
        </ul>
    );
}
```

#### Modal with correct enter / backdrop

```jsx
import { ANIMATE_DIALOG_IN, MODAL_BACKDROP } from "../../assets/styles/pre-set-styles";

// Modal component handles this internally (including the exit: see 12.15).
// Building custom overlay from scratch:
function CustomModal({ open, onClose, children }) {
    if (!open) return null;
    return (
        <div className={MODAL_BACKDROP} onClick={onClose}>
            <div className={`relative w-full max-w-md mx-auto mt-24 bg-white dark:bg-[#1a1030] rounded-overlay shadow-2xl ${ANIMATE_DIALOG_IN}`} onClick={(e) => e.stopPropagation()}>
                {children}
            </div>
        </div>
    );
}
```

#### Loading skeleton

```jsx
import { SKELETON_SURFACE } from "../../assets/styles/pre-set-styles";

// Skeleton component wraps this automatically.
// Raw shimmer surface:
<div className={`${SKELETON_SURFACE} h-8 w-48`} />;
```

#### Ambient floating icon

```jsx
import { ANIMATE_FLOAT_SM, ANIMATE_PULSE_SCALE } from "../../assets/styles/pre-set-styles";

// Icon floats and pulses to draw attention
<div className={`${ANIMATE_FLOAT_SM} ${ANIMATE_PULSE_SCALE}`}>
    <StarIcon className="w-8 h-8 text-orange-400" />
</div>;
```

#### Click ripple host

```jsx
import { RIPPLE_HOST } from "../../assets/styles/pre-set-styles";

// Wrap element and attach ripple JS handler
function RippleButton({ onClick, children }) {
    const handleClick = (e) => {
        const btn = e.currentTarget;
        const circle = document.createElement("span");
        const diameter = Math.max(btn.clientWidth, btn.clientHeight);
        const radius = diameter / 2;
        const rect = btn.getBoundingClientRect();
        circle.style.cssText = `width:${diameter}px;height:${diameter}px;left:${e.clientX - rect.left - radius}px;top:${e.clientY - rect.top - radius}px`;
        circle.classList.add("ripple");
        btn.querySelector(".ripple")?.remove();
        btn.appendChild(circle);
        onClick?.(e);
    };

    return (
        <button className={`${RIPPLE_HOST} px-4 py-2 bg-orange-400 text-white rounded-control`} onClick={handleClick}>
            {children}
        </button>
    );
}
```

---

### 12.13 Animation Decision Guide

```
New element entering the screen?
  ├── Full page / route         → animate-page-enter
  ├── Modal / dialog            → animate-dialog-in (+ backdrop animate-fade-in); exit via usePresence
  ├── Drawer / side panel       → transition-overlay + data-state (always mounted, slides)
  ├── Dropdown / popover / list → animate-scale-in; exit animate-scale-out via usePresence
  ├── Card or list item         → animate-enter-up  + staggerDelay(index)
  └── Hero / large section      → animate-fade-in-up  (smooth, 350ms)

Element leaving the screen?
  ├── Modal / dialog            → animate-dialog-out (250ms) + backdrop animate-fade-out
  ├── Dropdown / popover / list → animate-scale-out (175ms)
  ├── Toast                     → animate-toast-out (react-toastify drives it)
  └── Route                     → animate-page-exit

Interactive element hover/click?
  ├── Card surface              → HOVER_LIFT + TRANSITION_SPRING
  ├── Button                    → press only: BTN_MOTION + transition-button (already in Button.tsx)
  ├── Icon button / FAB         → HOVER_PRESS + TRANSITION_SNAP
  └── Logo / avatar             → HOVER_SCALE

Element that loops / idles?
  ├── Illustration              → animate-float / animate-float-sm / animate-float-lg
  ├── Loading spinner           → animate-spin
  ├── Skeleton / placeholder    → SKELETON_SURFACE (.skeleton class)
  ├── Active status dot         → animate-ping (ring) + animate-pulse (dot)
  └── Breathing CTA             → animate-pulse-scale

Validation / error state?
  ├── Invalid form shake        → animate-shake  (onAnimationEnd → remove class)
  ├── General error wobble      → animate-shake-h
  └── Success badge pop         → animate-bounce-in  (no overshoot)
```

---

### 12.14 Reduced-motion contract

One unlayered `@media (prefers-reduced-motion: reduce)` block sits at the very end of `index.css` and covers every animation class. Do **not** add per-component `motion-reduce:` utilities or new reduced-motion blocks; add the class to the right group in that block (`test/unit/styles/reducedMotionCss.test.ts` checks it).

| Group | Classes | Reduced behaviour |
| --- | --- | --- |
| One-shot entrances | fade-in, slide-*, scale-in*, scale-spring, enter-*, bounce-in, fade-in-*, page-enter, toast-in-*, dialog-in, `[data-row-enter]` | `animation-name: fade-in`, `--duration-fast`, no delay |
| Exits | fade-out, scale-out, page-exit, toast-out, dialog-out | `animation-name: fade-out`, `--duration-exit-fast` |
| Decorative loops | float*, bounce-slow, heartbeat, pulse-scale, ping, gradient, shimmer, `.skeleton`, `.fab-hint::after` | `animation: none`; `.ripple` is `display: none`; the AI ring pauses |
| Attention | `animate-shake` | colour-only flash (`shake-color`); shake-h, wobble, headshake become still (`attention-still`) |
| Hover / press transforms | hover-lift*, hover-press, scale-hover, card-tilt, `hover:scale-*`, `active:scale-*`, `hover:rotate-*` | transform / scale / rotate reset |
| Transition classes | transition-smooth, -spring, -bounce, -snap, -lazy, -button, -overlay, hover-*, fab parts | only opacity, colour, border, shadow transition |

**Never `animation: none` or `animation-name: none` on a lifecycle class** (dialog, scale-out, page-exit, toast-out, shake). `usePresence` and react-toastify wait for `animationend`; if the animation is removed the event never fires and the overlay or toast would stay mounted (usePresence has a timer fallback, toastify does not). Swap the animation **name** to a fade instead. Do not reset `translate` in the hover rule: it would break `-translate-x-1/2` centring. `e2e/motion.spec.ts` checks both an entrance and a modal exit under `emulateMedia({ reducedMotion: "reduce" })`.

---

### 12.15 Overlay presence (exit animations)

`usePresence(open, exitMs)` (`src/hooks/usePresence.ts`) returns `{ mounted, exiting, onAnimationEnd }` and keeps an overlay mounted while it animates out. Used by `Modal` (`OVERLAY_EXIT_MS` = 250), and `Dropdown`, `Popover`, `Select` (`POPOVER_EXIT_MS` = 175).

```tsx
const presence = usePresence(open, OVERLAY_EXIT_MS);
if (!presence.mounted) return null;
return (
    <div data-state={presence.exiting ? "closed" : "open"} inert={presence.exiting} onAnimationEnd={presence.onAnimationEnd}
         className={presence.exiting ? `${ANIMATE_DIALOG_OUT} pointer-events-none` : ANIMATE_DIALOG_IN} />
);
```

- During the exit the root gets `inert`, `pointer-events-none` and `data-state="closed"`. **Never `aria-hidden` on a node that may hold focus.**
- Escape handling, scroll lock and focus return stay keyed on `open`, so they release the moment the user closes; only the unmount is delayed.
- The exit ends on the element's own `animationend` (bubbled child events are ignored) or after `exitMs + 50` ms. Reopening during the exit cancels it. Put `onAnimationEnd` on the element that carries the exit animation.
- jsdom ignores `inert`: an overlay `onClick` must also check `exiting`. Tests that close an overlay must `await waitFor(...)` the removal (or use fake timers); there is deliberately no test-only switch that skips the exit.
- `Drawer` is always mounted: it uses `transition-overlay`, `data-state` and `inert` while closed instead of `usePresence`.
- The backdrop blur is `backdrop-blur-sm` on the portalled overlay (Modal, Help Assistant). The old `#root` blur and the `html[data-transparency="off"] #root` rule are gone; the transparency toggle's blanket `backdrop-filter: none` rule covers the overlays. That rule must be written with ONLY the standard `backdrop-filter: none !important` (the build adds the `-webkit-` twin); hand-writing both made the pipeline drop the standard property, so the toggle did nothing. `test/built/transparency-rule.test.ts` guards the compiled CSS.
- Not animated on exit: the Help Assistant panel, the Gallery lightbox, and the five conditionally mounted modals (`SidebarHeader`, `Navbar`, `AppShell`), because their parent unmounts them. Do not change those callers.

---

### 12.16 Build and CSS notes

- Style rules for `.skeleton`: only the **radius** lives in `@layer components` (`var(--radius-micro)`, so `rounded-full` on a circle wins); the shimmer rules stay unlayered.
- Next 16 builds CSS into `out/_next/static/chunks/*.css` (not `static/css`). After a build, `grep -l "linear(" out/_next/static/chunks/*.css` must find the file that carries the `--ease-smooth` `@supports (transition-timing-function: linear(0, 1))` block (Lightning CSS must keep it).
- `.claude` is in the ESLint ignores (skill scripts live there).
---

## 13. Money, live streaming, and the HTTP-status contract

This section is the **worked three-layer example**. It ties together the money
capability (`components/shared/money.ts` + `constants/currencies.ts`), the live
stream hook (`useLiveStream`), the pagination vocabulary (`utils/pagination.ts`),
and the HTTP-status contract (`constants/httpStatus.ts` + `HttpClient`). Read
§3 first — this only adds the money-specific rules on top of that pattern.

### 13.1 The string-first money contract

Money crosses the wire as a **fixed-scale decimal STRING** (`"1500.5000"`),
never a JSON number. The backend serialises it that way on purpose
(`Money.toJSON === Money.toStorage`); a JS `number` cannot carry more than ~15
significant digits without rounding, and rounding money is a defect, not a
detail. The client therefore:

- **keeps the string as the source of truth** — store it, compare it, pass it
  back to the API verbatim;
- **coerces to a Number ONLY at the display boundary**, inside `formatMoney`,
  where the value is thrown away after rendering and nothing is posted from it.

```js
import { formatMoney } from "../../components/shared/money";

formatMoney("1500.5000", "PHP")               // "₱1,500.50"
formatMoney("1500", "JPY")                     // "¥1,500"    (0 display decimals)
formatMoney("1.2345", "KWD")                   // 3 display decimals, ar-KW digits and symbol
formatMoney(null, "USD")                        // "$0.00"     (nullText default = zero)
formatMoney("nope", "USD", { nullText: "—" })  // "—"         (never "$NaN" / "$∞")
```

**Rules:**

- Never do arithmetic on a money string in the browser. Sums, splits, and
  conversions are the backend's job (`Money`, `FxRateService`). The client
  formats; it does not compute.
- There is **no currency column** — the base currency is a system fact. A view
  that shows a converted figure asks the API for the converted amount; it does
  not convert client-side.
- Display scale (2–4 decimals) comes from the registry per currency; storage
  scale is always 4. `getDisplayScale(code)` and the ISO 4217 registry live in
  `constants/currencies.ts` (a frozen mirror of the backend registry).

```js
import { getCurrency, getDisplayScale, isValidCurrency, CURRENCY_CODES } from "../../constants/currencies";
```

### 13.2 The three layers for a money view

**Layer 1 — API (`balance.api.ts`):** raw calls, money returned as strings.
SSE stream URLs are built here (native `EventSource`, not Axios) off
`API_BASE_URL_TRIMMED`, exactly as `logsmanagement.api.ts` does.

```js
import httpClient from "@/lib/http/HttpClient";
import { API_BASE_URL_TRIMMED } from "../../config/apiBase";

export const balanceApi = {
    // Server returns e.g. { data: { amount: "12500.0000", currency: "PHP" }, page, pageSize, total }
    get: (id) => httpClient.get(`accounts/${id}/balance`),
    ledger: (id, { page, pageSize }) =>
        httpClient.get(`accounts/${id}/ledger`, { params: { page, pageSize } }),
    // SSE endpoint — consumed by EventSource in the hook, never by httpClient.
    streamUrl: (id) => `${API_BASE_URL_TRIMMED}/accounts/${id}/stream`,
};
```

**Layer 2 — Hook (`balance.hook.ts`):** state + the live stream + pagination.

```js
import { useState, useCallback } from "react";
import { balanceApi } from "./balance.api";
import { useLiveStream } from "../../hooks/useLiveStream";
import { buildPageSizeOptions } from "../../utils/pagination";

export const useBalance = (accountId) => {
    const [balance, setBalance] = useState(null); // { amount: string, currency: string }
    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [total, setTotal] = useState(0);

    const refetch = useCallback(async () => {
        const [b, l] = await Promise.all([
            balanceApi.get(accountId),
            balanceApi.ledger(accountId, { page, pageSize }),
        ]);
        setBalance(b.data?.data ?? null);   // amount stays a STRING
        setRows(l.data?.data ?? []);
        setTotal(l.data?.total ?? 0);
    }, [accountId, page, pageSize]);

    // Live balance: the SSE `update` event just says "something changed" →
    // invalidate + refetch. Never trust a number pushed down the stream; go
    // ask the authoritative endpoint. Mirrors ScopedSsePoller on the server.
    const { isLive } = useLiveStream({
        url: accountId != null ? balanceApi.streamUrl(accountId) : null,
        enabled: accountId != null,
        onUpdate: refetch,
    });

    const pageSizeOptions = buildPageSizeOptions(total);

    return { balance, rows, page, setPage, pageSize, setPageSize, total, pageSizeOptions, isLive, refetch };
};
```

**Layer 3 — View (`Balance.view.tsx`):** presentation only, hook-object pattern.

```jsx
import { useBalance } from "./balance.hook";
import { formatMoney } from "../../components/shared/money";
import { Pagination } from "../../components/ui/Pagination";
import { Badge } from "../../components/ui/Badge";

const hook = useBalance(accountId);

// Amount is a string; formatMoney is the ONLY place it becomes a number.
<h2>{formatMoney(hook.balance?.amount, hook.balance?.currency)}</h2>
<Badge variant={hook.isLive ? "green" : "grey"}>{hook.isLive ? "Live" : "Offline"}</Badge>

// Ledger rows: each row.amount is also a string.
{hook.rows.map((r) => (
    <td key={r.id}>{formatMoney(r.amount, r.currency ?? hook.balance?.currency)}</td>
))}

<Pagination page={hook.page} totalPages={Math.ceil(hook.total / hook.pageSize)} onChange={hook.setPage} />
```

### 13.3 Pagination vocabulary (`utils/pagination.ts`)

Server pages are 1-based. The client speaks `page` / `pageSize` / `total`, and
derives page-size choices from the row count so a 12-row table does not offer
"100 per page".

```js
import { buildPageSizeOptions, getPageSizeDivisors } from "../../utils/pagination";

buildPageSizeOptions(50)     // [20, 50] — options scale with the dataset size
```

- Always send `page` and `pageSize` as query params (see Layer 1).
- `totalPages = Math.ceil(total / pageSize)` — compute it in the view, don't
  store a stale copy.

### 13.4 The HTTP-status contract (`constants/httpStatus.ts` + `HttpClient`)

`HttpClient`'s response interceptor routes every failed response through
`resolveStatusHandling(status, type)`, which decides — from a single source of
truth — whether the app should:

- **take over the screen** with a full error route (`TAKEOVER_ROUTE_BY_STATUS`,
  e.g. `440 → /login-timeout`, `498 → /invalid-token`, `429 →
  /too-many-requests`, outage statuses → `/service-is-currently-unavailable`);
- **end the session** (`SESSION_ENDING_STATUSES`) — clear auth state and stop
  in-flight work;
- **let the caller handle it inline** (`SELF_HANDLED_ENDPOINTS` /
  `CSRF_ERROR_CODES`), so a form validation error surfaces as a field message,
  not a page takeover.

**What this means for a feature author:**

- Do **not** hand-roll `if (status === 401)` ladders in a hook. Throw the error
  up; the interceptor already applied the contract. Catch only for the inline,
  self-handled cases (a 400 validation body → a toast/field error).
- Money mutations (POST/PUT/PATCH) that must be safe to retry should send an
  `idempotency-key` header so a network retry replays the same server outcome
  instead of double-posting (the backend's `IdempotencyMiddleware` returns the
  stored 2xx, or `409` if the key is reused with a different body).
- SSE streams authenticate with the HTTP-only cookie (`withCredentials`), carry
  no CSRF header (a GET is not a mutating request), and reconnect on their own —
  `useLiveStream` reflects that with `isLive`; do not add a manual retry loop.

### 13.5 Security notes for money views (CWE cross-refs)

- **CWE-200 / CWE-312 (sensitive data exposure):** never log a full balance or
  ledger payload to the console; treat amounts as sensitive. See §5.4.
- **CWE-20 (input validation):** validate a currency code against
  `isValidCurrency` before using it; never pass an arbitrary code into
  `Intl.NumberFormat` (it throws on an unknown code — `formatMoney` already
  guards this and falls back to `nullText`).
- **CWE-362 (race conditions):** the live `update` → `refetch` path can overlap
  a user-driven refetch; `useRequest` de-duplicates concurrent identical calls
  (§7.1). Rely on it rather than juggling in-flight flags by hand.

---

_Last updated: Aumovio Design System v3.1 — React 19 + Tailwind v4 + Animation System_
