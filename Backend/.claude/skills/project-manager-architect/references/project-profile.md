# Project Profile — CATHERINE

**This is the swappable layer.** Everything else in the fleet is portable discipline; this file is the only place that knows which project the fleet is pointed at.

To move the fleet to a different project, replace this file. Do not edit the skills.

_Last doctor run: 2026-12-09 (Windows worktree on `chore/mira-4.1.0`: Mira version and manifest version re-read; other facts carried over from the 2026-12-07 run on HEAD `0285934`)._

---

## 1. Authority order — read this before trusting any fact

When a fact about this codebase matters, trust sources in this order:

1. **The code**, read now.
2. **The surface's `CLAUDE.md`**, which is close to the code and updated with it.
3. **This profile**, which is a navigation map, not a specification.
4. **The skill file**, which carries discipline and should not be asserting project facts at all.

Lower sources are hints for *where to look*. They are never evidence for a defect report.

**This is not theoretical — both verified in this repo:**

- `Backend/src/constants/responses/index.ts` emits **five** keys on success (`sendSuccess`: `status, code, message, requestId, data`); `sendError` adds `title` (from `getStatusTitle`). `Backend/CLAUDE.md` once documented four keys. Anything typed, asserted, or reviewed against the four-key shape is wrong.
- `Backend/server.ts` sits at the **surface root**, not `Backend/src/server.ts`. Grepping the intuitive path finds nothing and reads as a missing boot invariant that is actually present.
- Skills once named `app.js`, `.jsx` / `.hook.js` / `.api.js` files, a "13-step" chain and the in-house `oracle-mongo-wrapper`. These were corrected on 2026-12-07: the skills now point at this profile for the app assembly file, use the real `.ts` / `.tsx` feature suffixes, and name Mira (`@paunlagui/mira`). Both surfaces are TypeScript and the Oracle layer is the `@paunlagui/mira` package; if wording drifts back, trust the files, not the skill text.

An agent that reports a defect on the strength of this file, without opening the code, is producing a false positive.

---

## 2. Identity

| | |
| - | - |
| **Project** | CATHERINE — generic full-stack template: Express + Oracle backend with a Next.js (static export) web client |
| **Repo root** | `/Users/carolnicole/WebAndCloudDevelopment/CATHERINE` (macOS). Resolve every relative path against the checkout you are running in; never assume an old Windows path (`D:\…`) still exists. |
| **Surfaces** | `Backend`, `Frontend` — two surfaces, one git repo at the root |
| **Version** | `1.0.0-dev.64` in both `package.json` files at doctor time — read it from the manifests; lockstep is the intent |
| **VCS** | Git, single repo at the root. Check the branch with `git branch --show-current`; do not trust a recorded name. Agent worktrees may exist under `.claude/worktrees/` (`git worktree list`) — they are separate checkouts on their own branches; never read facts from them for the main checkout. |
| **Fleet config** | `.claude/` at the repo root, with copies in `Backend/.claude/` and `Frontend/.claude/`. All three point at the same repo, so identical profiles are correct here. Canonical copy for discipline: the repo-root `.claude/`. |

**Relationship to downstream apps.** CATHERINE is the generic template; product apps are built from it and periodically re-synced back into it (see `plans/template-reimport-handover.md`). Conventions are near-identical across those repos, which makes assuming parity tempting and dangerous: **verify against CATHERINE's own files**, never against remembered facts from another app. Roles are `SUPER_ADMIN`, `ADMIN`, `USER` only; pools are `appDb` and `appDbBulk`.

---

## 3. Surfaces and stacks

### `Backend`

| | |
| - | - |
| Stack | **TypeScript** (`typescript ~6.0`, `tsconfig` `module: preserve`), run directly by **Bun** (`start` = `bun server.ts`). Source uses ES `import` syntax even though `package.json` declares `"type": "commonjs"`. Express **^5.2.1**, class-based OOP. |
| Database | `oracledb` **^7.0.1** through the `@paunlagui/mira` package (**^4.1.0**; what 4.1 changed for CATHERINE is in `Backend/CLAUDE.md` → "OracleDB Wrapper Library") — see `Backend/src/config/adapters/oracle.ts` and `Backend/src/config/mira.ts`. The old in-house `oracle-mongo-wrapper` folder no longer exists in this repo. |
| Entry point | `Backend/server.ts` — **surface root, not `src/`** |
| App assembly | `Backend/src/app.ts` — the middleware chain, numbered in comments |
| Authority doc | `Backend/CLAUDE.md` |
| Source layout | `src/{app.ts, assets, config, constants, controllers, generated, middleware, models, routes, services, types, utils}` |
| Tests | Vitest + Supertest under `Backend/test/{server, unit, encryption}`. Main server suites sit under `test/server/{unit, integration, security, performance, reliability, chaos}` — check which tree a suite belongs in before adding to it. |
| Test command | `bun run test` (= `bun --bun vitest run`). **Never `bun test`** — that is Bun's own runner, not Vitest. Coverage: `bun run test:coverage`. Category scripts `test:unit`, `test:integration`, `test:security`, `test:performance`, `test:reliability`, `test:resilience`, `test:chaos`, `test:purge`, `test:metrics`, `test:money`. Also `bun run typecheck`, `bun run lint`. |
| Build | `bun run build` → `bun scripts/build.ts` (Bun compile, default target `bun-windows-x64` → `dist/catherine-backend.exe`, stages native addons). `build:host` = `--target=host` and needs a `certs/` folder. A compiled artefact that cannot find native addons is a build-step failure, not a code defect. |
| Validation | `express-validator` ^7 is a direct dependency |
| Security | `helmet`, `csrf-csrf`, `argon2`, `jsonwebtoken`. Suppressions live in `Backend/audit-suppressions.md`. |

#### Oracle and Mira: project rules

The portable Mira API reference is the `mira` skill (`.claude/skills/mira/`, synced from the Mira repo; never edit the copy, see below). These are CATHERINE's own choices on top of it:

- **One Mira instance per process:** `Backend/src/config/mira.ts` (`getMira()`, created on first use from the `Backend/src/config/database.ts` registry, `defaultPool: "appDb"`). Never call `createMira()` anywhere else, and never use raw `oracledb` outside `src/config/mira.ts` and `src/config/adapters/oracle.ts`.
- **Handles:** `createDb(name)` from `Backend/src/config/db.ts` (CATHERINE's wrapper; it re-exports Mira and routes every call through the adapter's request watchdog). Pool names are hardcoded registry names (`appDb`, `appDbBulk`), never request-derived.
- **Untyped collections:** models use `new OracleCollection(TABLE, db)` with a row interface on `toArray<T>()` / `findOne<T>()`. Keep that style; do not introduce `defineTable` typed tables without a deliberate decision.
- **Schema changes are SQL scripts** in `Backend/sql/*.sql` (`01_schema.sql` … `04_platform_tables.sql`, see `Backend/sql/README.md`), not Mira's `createMigrator` / `npx mira migrate`. Apply the SQL before deploying code that reads new columns.
- **Request input in filters:** a filter object whose shape comes from the client (`req.query`, `req.body`) goes through `sanitizeFilter(...)` before it reaches Mira, with code-built operators and scoping spread after it. `sanitizeFilter` limits values (plain scalars only) but not keys, so keys still need an allow-list. Code that builds the filter itself from named, allow-listed fields already meets the rule: e.g. `IntegrityController.parseFilters` keeps only pattern-matched keys with string values, and `IntegrityModel` maps only the table's declared filter keys to columns. At the 2026-12-08 check no `src/` code calls `sanitizeFilter`, and a grep found no `req.query` / `req.body` passed straight into a Mira call (a grep, not a proof: verify before relying on it).
- **Syncing the skill:** `cd Backend && bun run skill:mira -- --from <Mira repo>/.claude/skills/mira` copies it into all three fleet trees; `bun run skill:mira -- --check` reports drift (exit 1) and warns when the skill's `VERSION` differs from the installed Mira. Once a published Mira ships the skill, `--from` can be left out.

### `Frontend`

| | |
| - | - |
| Stack | **Next.js 16.4.6 App Router, static export** (`output: "export"` → `out/`, served by IIS), React **^19.2**, **TypeScript strict** (`typescript ^5.9`), Tailwind CSS **^4.2** (PostCSS) |
| Routing | Next.js file routing under `src/app/[lang]/` — locales from `src/i18n/config.ts` (`LOCALES = ["en","it","es","fr","de"]` at doctor time). App code navigates through `@/lib/navigation`, never `next/navigation` directly. Static export: no Server Actions, no runtime route handlers, no middleware. |
| Authority doc | `Frontend/Claude.md` — **the real filename is mixed-case**. macOS (case-insensitive) also resolves `Frontend/CLAUDE.md`; a case-sensitive filesystem will not. |
| Entry point | `src/app/[lang]/layout.tsx` → `src/app/providers/AppProviders.tsx` → `src/components/layout/AppShell.tsx` |
| Source layout | `src/{app, assets, components, config, constants, contexts, features, hooks, i18n, lib, types, utils, views}` |
| Feature architecture | Three layers per feature: `<feature>.api.ts`, `<feature>.hook.ts`, `<Feature>.view.tsx` (`"use client"`), plus a server `<Feature>.page.tsx` shell — see `Frontend/Claude.md` §0 and §3 |
| Components | `src/components/{ui, shared, charts, feedback, forms, layout, routing}`. Large tables use `@tanstack/react-virtual` inside `src/components/ui/Table.tsx` (`virtualizeThreshold`). |
| Charts | ApexCharts through `react-apexcharts` |
| Tests | Vitest + Testing Library + MSW under `Frontend/test/{unit, integration, security, performance, reliability, chaos, built, helpers}`. `test/built` runs against the built `out/` (`bun run test:built`, after a build). E2E: Playwright under `Frontend/e2e/`, config `Frontend/playwright.config.ts`. API types contract: `src/types/api.ts`. The TS migration is finished (no `@ts-nocheck` left; `docs/ts-migration.md` is history). |
| Test command | `bun run test` (= `bun --bun vitest run`); `bun run test:coverage`; `bun run typecheck` (`next typegen && tsc --noEmit`); `bun run lint`; `bun run test:e2e` is not part of `bun run test`. Production build: `NEXT_PUBLIC_API_BASE_URL=… bun run build` (runs `build/verify-export.ts`). |
| Security | `jose`, `js-cookie`. Suppressions live in `Frontend/audit-suppressions.md`. |

**React Compiler is enabled.** `Frontend/next.config.ts` sets `reactCompiler: true`. Memoisation is largely automatic — do **not** reflexively add `useMemo` or `useCallback`, and do not report their absence as a performance defect. Reach for manual memoisation only with a measurement showing it is needed. This is a real divergence from ordinary React advice.

### Not present in this repo

No C#/.NET, no MongoDB deployment (Mira is an Oracle layer with a Mongo-style API), no Docker/Kubernetes manifests, no Python, Go, or Rust, no ML/DL/LLM pipeline.

---

## 4. Where the facts live

Skills must not restate these. Read them from the authority when they matter.

| Fact | Authority |
| ---- | --------- |
| Middleware chain and ordering rationale | `Backend/src/app.ts` — numbered comments, the code |
| Response envelope | `Backend/src/constants/responses/index.ts` — **the code, not the doc** |
| HTTP status titles (backend ↔ frontend parity) | `Backend/src/constants/responses/index.ts` `HTTP_STATUS_TITLES` ↔ `Frontend/src/constants/httpStatus.ts`; parity enforced by `Frontend/test/unit/constants/httpStatus.test.ts` |
| Error shape and handling | `Backend/src/constants/errors/`, `Backend/src/middleware/errorHandling/` |
| Log message templates | `Backend/src/constants/messages/` |
| Security limits (rate limits, lockout, body limits) | `Backend/src/constants/{rateLimits,authRateLimits,loginLockout,bodyLimits}.ts` |
| Backend conventions overall | `Backend/CLAUDE.md`; summarised in `memory/catherine-backend-conventions.md` |
| Oracle adapter, pooling, Mira | `Backend/src/config/adapters/oracle.ts`, `Backend/src/config/mira.ts`; Mira's own API: the `mira` skill, then `Backend/node_modules/@paunlagui/mira/README.md` |
| Schema and migrations | `Backend/sql/` |
| Frontend conventions, design tokens, component tiers | `Frontend/Claude.md`; summarised in `memory/catherine-frontend-conventions.md` |
| Stack versions across both surfaces | the two `package.json` files; `memory/catherine-stack-versions.md` is a summary |
| Monorepo layout | `memory/catherine-template-overview.md` |
| Dependency suppressions | `Backend/audit-suppressions.md`, `Frontend/audit-suppressions.md` |
| Template re-sync status and open items | `plans/template-reimport-handover.md`, `plans/template-hardening.md` |
| Runtime-hardening pass (2026-12) status | `plans/runtime-hardening-2026-12.md` |

The `memory/` directory has its own index at `memory/MEMORY.md`. Those files are **summaries of the two CLAUDE.md files**, so they sit *below* them in authority — useful for orientation, never for adjudicating a defect. They may still describe JavaScript-era paths; check against the code.

---

## 5. Navigation shortcuts

Facts agents need in order to *find* things. Verify before reporting on any of them.

- Backend boot order: `server.ts` imports `./src/config/bootEnv` first and `./src/config/bootSecrets` second, before any other module evaluates (comment at the top of the file says these must stay the first two imports).
- The middleware chain in `Backend/src/app.ts` is numbered in comments — steps 1–13 plus `2a`, `3a`, `3b`, `4a`, `5a` at doctor time. **Read the numbers from the file**; do not assume a count. Skills that say "13-step" mean the numbered backbone, not the total.
- **Frontend test categories** (`test:integration`, `test:security`, `test:performance`, `test:reliability`, `test:chaos`) each have a matching directory under `Frontend/test/`. When adding a category, create the directory the existing script already expects rather than inventing a new path.
- The root `ReadMe.md` is not a technical authority. The two CLAUDE.md files are.

---

## 6. Fleet applicability

| Applies here | Agents |
| ------------ | ------ |
| **Yes** | `senior-nextjs-engineer` (+ planner), `senior-nextjs-qa-engineer` (App Router surface of the Frontend), `senior-nodejs-engineer` (+ planner), `senior-oracle-engineer` (+ planner), `senior-nodejs-qa-engineer`, `senior-react-engineer` (+ planner), `senior-react-qa-engineer`, `senior-uiux-designer`, `senior-test-engineer`, `code-reviewer-cwe-cve`, `senior-cybersecurity-engineer`, `senior-performance-engineer`, `senior-anti-pattern-auditor`, `senior-code-documentation-engineer`, `senior-chaos-resilience-engineer`, `project-manager-architect` |
| **Conditionally** | `senior-accountant-mba` — the template ships a generic money capability (`Backend/src/utils/money.ts`, `Backend/src/services/FxRateService.ts`, `Frontend/src/components/shared/money.ts`) but no product finance logic. Route it for money-arithmetic review; do not dispatch it to audit business finance flows that do not exist. |
| **Not here** | C# and its QA agent, MongoDB, Docker/Kubernetes, data-analytics, ML, DL, LLM, AI, Python, Go, Rust (+ their planners) |

"Not here" means **no target exists in this repo**, not that the agent is broken. Do not dispatch an inapplicable agent to "check anyway" — it has nothing to read and will invent findings.

**Near-miss: MongoDB.** Mira exposes a Mongo-style query API over Oracle. That is Oracle work — route it to `senior-oracle-engineer`, never `senior-mongodb-engineer`.

**Next.js vs React agents.** App Router concerns (routes, layouts, static export, metadata, `@/lib/navigation`, CSP export step) → `senior-nextjs-engineer`. Component, hook and view code inside features and component tiers → `senior-react-engineer`.

**Secondary skill: `apple-design`** (`.claude/skills/apple-design`, upstream pinned in its `UPSTREAM.md`). Secondary to `senior-uiux-designer`, which invokes its own skill first. Use `apple-design` for Apple Human Interface Guidelines checks — accessibility, typography, layout, dark mode, visual consistency — on screens, screenshots or component code. Where it conflicts with the Aumovio Design System (`Frontend/Claude.md`, tokens in `src/assets/styles/index.css`), **the design system wins**; report the conflict instead of applying HIG styling. Installed in all three fleet copies.

---

## 7. Porting the fleet to a new project

1. Copy `.claude/` into the new repo.
2. Replace this file using `project-profile.template.md` in the same directory.
3. Fill sections 2-6 from the new project. Where a `CLAUDE.md` exists, point at it rather than copying it.
4. Update section 6 so the orchestrator does not dispatch agents with no target.
5. Leave every skill untouched. If you find yourself editing a skill to fit the project, the fact belongs in this file instead — that is a design defect in the skill.

Portable with no changes: the AI group (ML, DL, LLM, AI), the language agents (Python, Go, Rust), performance, chaos, accountant, docker-kubernetes, and every shared reference.
