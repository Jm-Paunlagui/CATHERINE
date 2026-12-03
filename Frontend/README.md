# CATHERINE Frontend

The web client of **CATHERINE**, a generic full-stack template. It talks to the Express + Oracle API in [`../Backend`](../Backend) and ships the platform screens; project features plug in beside them.

Package: `catherine-frontend` `1.0.0-dev.59`, kept in lockstep with the backend.

## What's inside

| Area | Screens (routes) |
| --- | --- |
| **Public** | Home (`/home`), sign-in (`/auth`), logout (`/user/logout`) |
| **Reference** | Getting Started, Database Connection, Mira ORM, Money, CORS Setup, Version History, Help (`/about/*`) |
| **Signed in** | Dashboard (`/dashboard`), change password (`/auth/change-password`) |
| **System** (Super Admin) | Admin Management, Logging and Observability, Metrics, Data Integrity, Data Purge (`/system/*`) |
| **Support** | Dev Docs (Admin + Super Admin), Architecture and Runtime maps (Super Admin) (`/support/*`) |

A global Help Assistant (Ctrl+K) and a server-status banner are mounted on every page.

Roles: `SUPER_ADMIN`, `ADMIN`, `USER` (`ROLES` in `src/types/auth.ts`). The backend enforces every rule; the UI only hides what a role cannot use.

## Tech stack

- **Next.js 16** (App Router, static export for IIS) + **React 19** (React Compiler) + **TypeScript** (strict)
- **i18n**: `/en/`, `/it/`, `/es/`, `/fr/`, `/de/` URL prefixes. Shell, shared UI and extracted feature/error copy now have five-locale coverage; translations are machine-drafted and need native review. Final authored-copy audit remains open.
- **Tailwind CSS v4** design tokens: 39 colour palettes in light and dark mode, with WCAG contrast computed per palette
- React Router 7, Axios (one `HttpClient` with CSRF and status-code handling), ApexCharts, ExcelJS, Mermaid, qrcode
- Vitest and Testing Library for unit, integration, security, performance, reliability and chaos tests; Playwright for browser contrast checks

## Getting started

Requirements: Bun 1.4.5 or later (runtime, package manager and test runner), and a running backend from [`../Backend`](../Backend).

```bash
bun install
cp .env.example .env    # points at http://localhost:2108/api/v1/ (Backend/.env.example PORT,
                        # plain http unless USE_HTTPS=true); edit if you changed PORT
bun run dev             # http://localhost:5173/en/  (also /it/, /es/, /fr/, /de/)
```

Main settings in [`.env.example`](.env.example):

| Setting | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | API base URL, ending in `/api/v1/` |
| `NEXT_PUBLIC_APP_NAME` | Display name (navbar, sidebar, sign-in page, tab titles) |
| `NEXT_PUBLIC_LAYOUT_MODE`, `NEXT_PUBLIC_THEME` | Default layout (`sidebar` or top bar) and theme (`system`, `light`, `dark`) |
| `NEXT_PUBLIC_SESSION_TIMEOUT_MS`, `NEXT_PUBLIC_SESSION_WARNING_SECS` | Idle sign-out timing |
| `NEXT_PUBLIC_APP_VERSION`, `NEXT_PUBLIC_APP_STAGE` | Optional overrides; by default the version comes from `package.json` |
| `NEXT_PUBLIC_ENV` | `development` keeps the 440 / invalid-token pages from signing you out locally |
| `NEXT_PUBLIC_ALLOW_INSECURE_API` | Opt-in for a deliberate plain-HTTP production build (the build guard otherwise rejects `http://`) |

The API must list the UI's origin in its `CORS_ORIGINS`.

## Scripts

```bash
bun run dev            # dev server with hot reload
bun run build          # static export in out/ + CSP hashes into out/Web.config
bun run preview        # serve out/ locally on :5173
bun run typecheck      # strict TypeScript (see docs/ts-migration.md)
bun run lint           # ESLint
bun run test               # full Vitest run
bun run test:coverage  # with coverage
bun run test:e2e       # Playwright contrast checks across palettes
```

Category runs: `test:unit`, `test:integration`, `test:security`, `test:performance`, `test:reliability`, `test:chaos`. See CI for current full-suite results.

## Project layout

```
src/
  app/[lang]/              Next.js routes: one page.tsx per route; (authenticated)/ (super-admin)/ (admin)/ guard groups
  i18n/                    five route locales; internal English source, shell dictionaries, LocaleProvider
  lib/                     http/HttpClient, auth/, security/ (CSRF), navigation/ (locale-aware Link/useNavigate)
  features/                auth, dashboard, home, personalize,
                           other/ (reference pages), systemadmin/, support/
  features/<area>/<feature>/
    <feature>.api.ts       HTTP calls only
    <feature>.hook.ts      state and business logic
    <Feature>.view.tsx     presentation ("use client")
    components/            tabs, modals and shared pieces once a view grows
  components/              ui, forms, charts, layout, feedback, routing, shared
  contexts/ hooks/ constants/ utils/ types/
  assets/styles/           Tailwind @theme tokens and the animation system
test/                      Vitest suites by category
e2e/                       Playwright specs
```

Every feature keeps the same three layers: the API file, the hook and the view. The view never calls the API directly.

## Documentation

- [`Claude.md`](Claude.md): component map, design tokens, contrast rules, feature workflow, security guidelines and the animation system
- Developer documentation is in [`../Backend/dev-docs/`](../Backend/dev-docs/), also shown on the in-app **Dev Docs** page
- Root [`docs/features/`](../docs/features/): per-feature platform docs

## License

[Apache-2.0](LICENSE)
