# Dashboard & Home — Technical Documentation

> **Scope:** the two landing surfaces of the CATHERINE template — the public **Home** page (a long-form, section-based introduction to the template with a live security demo) and the authenticated **Dashboard** (a role-aware landing that renders a greeting and the feature shortcuts the signed-in role has in its navigation).
> **Source:** `Frontend/` (Next.js 16 App Router, static export, React 19, strict TypeScript). Core is `Frontend/src/features/dashboard/` (`Dashboard.view.tsx`, `dashboard.hook.ts`, `i18n/`) and `Frontend/src/features/home/` (`Home.page.tsx`, `home.content.ts`, `SecurityDemo.view.tsx`, `securityDemo.hook.ts`, `securityDemo.api.ts`, `components/`, `i18n/`). Routes are `Frontend/src/app/[lang]/home/page.tsx` and `Frontend/src/app/[lang]/(authenticated)/dashboard/page.tsx`.
> **Generated:** 2026-09-04; rewritten against the code 2026-12-04 after the Next.js migration. **Authority:** the code.
> **Rendering:** the ```mermaid fences below render in GitHub, GitLab, Obsidian and VS Code preview. A plain Markdown→PDF path (Chrome "print to PDF") will print them as code — pre-render with `bunx @mermaid-js/mermaid-cli` if you need a PDF.

---

## 1. Overview

Every page is served under a locale prefix (`/en`, `/it`, `/es`, `/fr`, `/de`); the paths below are written without it. **Home** (`/home`) is public. A visit to `/` runs a small client page (`app/(root)/page.tsx`) that picks the best locale from `navigator.languages` and replaces the URL with `/<locale>/home/`. **Dashboard** (`/dashboard`) is the authenticated landing page that every role is sent to after login (`features/auth/roleRedirect.ts`), and the `(authenticated)` route-group layout guards it for all three roles (`ALL_ROLES`).

Home is a static, narrative page. `Home.page.tsx` is a Server Component: it reads the localised text (`getHomeText`) and the structural content (`getHomeContent` in `home.content.ts`) and composes a `DocShell` (article body plus an "On this page" scroll-spy rail) from sibling section components. The one stateful part is the **live security demo**, a client island (`SecurityDemo.view.tsx`) that fires representative malicious requests at the running backend and shows whether each was blocked.

Dashboard is a thin, role-aware surface. `useDashboard()` resolves the current user through `AuthService.isAuth()` and exposes `{ user, loading }`. `Dashboard.view.tsx` renders a greeting and builds its shortcut cards from the same navigation configuration as the sidebar (`NAV_GROUPS` in `components/layout/config/nav.config.tsx`), so the two cannot drift apart.

---

## 2. Flow & Architecture

### 2.1 The two surfaces relative to auth

```mermaid
flowchart TD
    Root(["/"]) -->|"hard replace to /locale/home/"| Home["/home — public"]
    Home --> HV["Home.page.tsx (Server Component, DocShell)"]
    HV --> Sections["section components (props only)"]
    HV --> Demo["SecurityDemo.view.tsx — client island"]

    Login(["successful login"]) -->|"getLandingPath(role)"| Dash["/dashboard — authenticated"]
    Guard{"(authenticated)/layout.tsx<br/>ProtectedRoute role = ALL_ROLES"} --> Dash
    Dash --> DV["Dashboard.view.tsx"]
    DV --> HK["useDashboard → AuthService.isAuth()"]
    DV --> Cards["buildShortcuts(role) from NAV_GROUPS"]
```

### 2.2 Dashboard render

```mermaid
sequenceDiagram
    autonumber
    actor U as "Authenticated user"
    participant PR as "ProtectedRoute"
    participant V as "Dashboard.view.tsx"
    participant H as "useDashboard"
    participant A as "AuthService.isAuth()"

    U->>PR: open /dashboard
    PR->>A: isAuth()
    A-->>PR: user or false
    PR-->>V: allowed (else redirect /unauthorized)
    V->>H: useDashboard()
    H->>A: isAuth() (served from the 5-minute cache)
    A-->>H: user (role, firstName, lastName)
    H-->>V: { user, loading }
    alt loading
        V-->>U: Skeleton greeting + card grid
    else resolved
        V->>V: shortcuts = buildShortcuts(user.role)
        V-->>U: greeting + shortcut grid (or empty state)
    end
```

### 2.3 Live security demo probe

```mermaid
flowchart TD
    Pick(["user selects a DEMO_SCENARIOS entry + Run"]) --> Prod{"NODE_ENV === production?"}
    Prod -- "yes (production build)" --> Sim["simulate a 403/405 blocked result<br/>(no real request fired)"]
    Prod -- "no (dev)" --> Fire["fireProbe(scenario)<br/>standalone axios, no CSRF/auth, validateStatus:()=>true"]
    Fire --> Server["real backend middleware chain"]
    Server --> Result["{ blocked, status, responseTime, headers, body }"]
    Sim --> Store["results[scenario.id]"]
    Result --> Store
    Store --> Show(["panel shows blocked/pass + status + headers"])
```

The production simulation is a deliberate safeguard: a production build returns a *simulated* blocked response (marked `simulated: true`) instead of firing real malicious HTTP, so the demo cannot trip `SecurityFilterMiddleware` into blocking the visitor's own (or a shared proxy) IP (`securityDemo.hook.ts` `useSecurityDemo`, the `isProduction` branch).

---

## 3. Home page

### 3.1 Composition

`Home.page.tsx` renders a dismissible promo `Banner`, a `HeroSection`, and a `DocShell` whose `sections` drive the scroll-spy rail. The body is a sequence of section components separated by gradient dividers:

| # | Section component | Content source (from `getHomeContent`) |
| - | ----------------- | -------------------------------------- |
| 1 | `IntroductionSection` | — |
| 2 | `CybersecuritySection` | `threatStats` |
| 3 | `SecurityDemoSection` | `attackDemos` (and the `SecurityDemo.view.tsx` island) |
| 4 | `ArchitectureSection` | `middlewareSteps`, `defenseLayers` |
| 5 | `TechStackSection` | — |
| 6 | `BenchmarksSection` | — |
| 7 | `RoadmapSection` | `roadmapItems` |
| 8 | `FaqSection` | `faqItems` |
| 9 | `SourcesSection` | — |
| — | `WhereToGoNext` | `nextLinks` |

Visible copy comes from the five locale modules in `features/home/i18n/`.

### 3.2 Static content

`getHomeContent(text)` returns the structural data: the `sections` registry, the hero `announcement`, `threatStats` (each with a source URL), `attackDemos`, `defenseLayers`, `middlewareSteps`, `roadmapItems`, `faqItems`, and `nextLinks`. It makes no network calls.

### 3.3 The security demo pair

- **`securityDemo.api.ts`** — a **standalone** axios instance, loaded lazily, deliberately without the app's CSRF and auth interceptors and with `withCredentials: false`, so probes go out unauthenticated. `validateStatus: () => true` means it does not throw on an HTTP status; the panel inspects `4xx`/`5xx` responses directly.
- **`securityDemo.hook.ts`** — `useSecurityDemo()` owns the selected scenario, per-scenario results, and the loading flag, and exposes `runProbe`. `DEMO_SCENARIOS` is a catalogue organised by category (Baseline, Headers, Injection, XSS, Traversal, Scanner, Method, Auth, CSRF, Payload, RCE, Recon), each entry naming the CWE it exercises and the expected `"pass"` or `"block"` outcome.

---

## 4. Dashboard page

### 4.1 The hook

`useDashboard()` (`dashboard.hook.ts`) resolves the current user via `AuthService.isAuth()` inside an effect with a `cancelled` guard and returns `{ user, loading }`. It has no API layer of its own.

### 4.2 The view

`Dashboard.view.tsx` derives the role and full name from `user`. While loading it shows a `Skeleton` greeting and card grid. Resolved, it renders:

- a **greeting** with the localised role label and product line,
- a **Quick Access** grid of cards, or an explicit empty state,
- a **Sign out** button that navigates to `/user/logout`.

`buildShortcuts(role)` walks `NAV_GROUPS[role]`, removes duplicate `href`s, and appends a **Change Password** card (`/auth/change-password`) for any signed-in role.

| Role | Navigation groups behind the cards |
| ---- | ---------------------------------- |
| `USER` | Reference (without Version History), Support |
| `ADMIN` | Reference, Support (with Dev Docs) |
| `SUPER_ADMIN` | Reference, System, Support (with Dev Docs, Architecture, Runtime) |

### 4.3 Routing & role landing

- `/` → client redirect to `/<locale>/home/`.
- `/home` → public.
- `/dashboard` → inside the `(authenticated)` route group.
- The post-login destination for **every** role is `/dashboard` (`ROLE_LANDING_PATHS`); an unknown role falls back to the `USER` path, which is also `/dashboard`.

Roles are strings: `ROLES` in `types/auth.ts` is `{ SADMIN: "SUPER_ADMIN", ADMIN: "ADMIN", USER: "USER" }`, and the guard compares strings (`role.includes(user.role)`).

---

## 5. Security & correctness notes

### 5.1 Public vs authenticated boundary

Home is intentionally public and reads no protected data. Dashboard is behind `ProtectedRoute`; an unauthenticated visit redirects to `/unauthorized`. The shortcut list is a UI convenience only: each destination enforces access again, and the API is the real control.

### 5.2 The demo cannot self-harm in production

The demo is simulated in production builds so that it never fires real hostile traffic that would get the visitor's IP blocked; it fires real probes only in development. The probe client carries no credentials and no CSRF token by design.

### 5.3 No placeholder data

Dashboard renders only verified user data and real navigation destinations; a role with no cards gets an explicit empty message.
