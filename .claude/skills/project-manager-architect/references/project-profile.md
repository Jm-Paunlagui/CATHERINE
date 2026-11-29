# Project Profile — CATHERINE

**This is the swappable layer.** Everything else in the fleet is portable discipline; this file is the only place that knows which project the fleet is pointed at.

To move the fleet to a different project, replace this file. Do not edit the skills.

---

## 1. Authority order — read this before trusting any fact

When a fact about this codebase matters, trust sources in this order:

1. **The code**, read now.
2. **The surface's `CLAUDE.md`**, which is close to the code and updated with it.
3. **This profile**, which is a navigation map, not a specification.
4. **The skill file**, which carries discipline and should not be asserting project facts at all.

Lower sources are hints for *where to look*. They are never evidence for a defect report.

**This is not theoretical — both verified in this repo:**

- `Backend/src/constants/responses/index.js` emits **five** keys on success: `status, code, message, requestId, data`; `sendError` adds `title`. `Backend/CLAUDE.md` once documented four keys; as of the 2026-11-05 doctor run it documents five (success) and six (error) and matches the code. The lesson stands — the doc *was* stale for a while, and anything typed, asserted, or reviewed against the four-key shape is wrong.
- `Backend/server.ts` sits at the **surface root**, not `Backend/src/server.ts`. Grepping the intuitive path finds nothing and reads as a missing boot invariant that is actually present.

An agent that reports a defect on the strength of this file, without opening the code, is producing a false positive.

---

## 2. Identity

| | |
| - | - |
| **Project** | CATHERINE — generic full-stack template: Express + Oracle backend with a React web client |
| **Repo root** | `D:\Resp\CATHERINE` (this checkout). A second clone exists at `D:\LocalWeb\CATHERINE` (same HEAD `05ffeb9` at doctor time) — **do not read across clones**; resolve every relative path against the checkout you are running in. |
| **Surfaces** | `Backend`, `Frontend` — two surfaces, one git repo (`git rev-parse --show-toplevel` → repo root from both) |
| **Version** | `1.0.0-dev.47` in both `package.json` files at doctor time — read it from the manifests, lockstep is the intent |
| **VCS** | Git, single repo at the root. Check the current branch with `git branch --show-current`; do not trust a recorded name. `Backend/.git/` and `Frontend/.git/` are **stray, ref-less leftovers** whose `config` points at the downstream eMeal repos — git ignores them, but never read remotes or branches from them. |
| **Fleet config** | `.claude/` at the repo root, with identical copies in `Backend/.claude/` and `Frontend/.claude/` (and one at the workspace root `D:\Resp\.claude`). All four are the same repo, so identical profiles are correct here. Canonical copy for discipline: the repo-root `.claude/`. |

**Relationship to downstream apps.** CATHERINE is the generic template; product apps are built from it and periodically re-synced back into it (see `plans/template-reimport-handover.md`). Conventions are near-identical across those repos, which makes assuming parity tempting and dangerous: **verify against CATHERINE's own files**, never against remembered facts from another app. Roles are `SUPER_ADMIN`, `ADMIN`, `USER` only; pools are `appDb` and `appDbBulk`.

---

## 3. Surfaces and stacks

### `Backend`

| | |
| - | - |
| Stack | Node.js, Express **v5.2**, CommonJS, class-based OOP |
| Database | OracleDB **6.10** through the in-house `oracle-mongo-wrapper` — confirmed at `Backend/src/config/adapters/oracle.js` and used across `Backend/src/models/` |
| Entry point | `Backend/server.ts` — **surface root, not `src/`** |
| App assembly | `Backend/src/app.js` — the middleware chain, numbered in comments |
| Authority doc | `Backend/CLAUDE.md` |
| Source layout | `src/{app.js, config, constants, controllers, middleware, models, routes, services, utils}` |
| Tests | Vitest + Supertest under `Backend/test/{server, unit, encryption, oracle-mongo-wrapper}`. Main server suites sit under `test/server/{unit,integration,security,performance,reliability}` — check which tree a suite belongs in before adding to it. |
| Test command | `bun run test` (`vitest run`); category scripts `test:unit`, `test:integration`, `test:security`, `test:performance`, `test:reliability`, `test:resilience`, `test:chaos`, `test:purge`, `test:metrics`, `test:money` |
| Build | `scripts/build-devdocs-freshness.js`, then PKG via `@yao-pkg/pkg` into `dist`, target `node24-win-x64`, then `scripts/postbuild-copy-natives.js`. Native Oracle binaries are copied post-build; a compiled artefact that cannot find them is a build-step failure, not a code defect. |
| Validation | `express-validator` is a direct dependency here |
| Security | `helmet`, `csrf-csrf`, `argon2`, `jsonwebtoken`. Suppressions live in `Backend/audit-suppressions.md`. |

### `Frontend`

| | |
| - | - |
| Stack | **Next.js 16 App Router, static export** (`out/`, IIS), React **19.2**, **TypeScript strict**, Tailwind CSS **v4.2** (PostCSS) — since PR #22 (branch `frontend-nextjs-ts`) |
| Routing | Next.js file routing under `src/app/[lang]/` (locales `en-US`, `en-PH`, `de`). App code navigates through `@/lib/navigation` (React-Router-compatible shim), never `next/navigation` directly. Static export: no Server Actions, route handlers, or middleware. |
| Authority doc | `Frontend/CLAUDE.md` (§0 covers Next.js, routing, i18n) |
| Entry point | `src/app/[lang]/layout.tsx` → `src/app/providers/AppProviders.tsx` → `src/components/layout/AppShell.tsx` |
| Source layout | `src/{app, assets, components, config, constants, contexts, features, hooks, i18n, lib, types, utils, views}` |
| Feature architecture | Three layers per feature: `<feature>.api.ts`, `<feature>.hook.ts`, `<Feature>.view.tsx` (`"use client"`) — confirmed in `src/features/auth` |
| Features | `src/features/{auth, dashboard, home, other, personalize, support, systemadmin}` |
| Component tiers | `src/components/{ui, shared, charts, feedback, forms, layout, routing}` |
| Charts | ApexCharts through `react-apexcharts` |
| Tests | Vitest + Testing Library + MSW under `Frontend/test/{unit, integration, security, performance, reliability, chaos, helpers}`. E2E: Playwright under `Frontend/e2e/`, config `Frontend/playwright.config.ts`. Type check: `bun run typecheck`. Legacy untyped files carry `// @ts-nocheck — TS-MIGRATION` (tracker `Frontend/docs/ts-migration.md`). API types contract: `src/types/api.ts`. |
| Test command | `bun run test` (`vitest run`); `bun run test:e2e` (`playwright test`) — not part of `bun run test` |
| Security | `jose`, `js-cookie`. Suppressions live in `Frontend/audit-suppressions.md`. |

**React Compiler is enabled.** `Frontend/next.config.ts` sets `reactCompiler: true`. Memoisation is largely automatic — do **not** reflexively add `useMemo` or `useCallback`, and do not report their absence as a performance defect. Reach for manual memoisation only with a profile showing it is needed. This is a real divergence from ordinary React advice.

### Not present in this repo

No C#/.NET, no MongoDB deployment (the wrapper is Oracle), no Kubernetes manifests, no Python, Go, or Rust, no ML/DL/LLM pipeline.

---

## 4. Where the facts live

Skills must not restate these. Read them from the authority when they matter.

| Fact | Authority |
| ---- | --------- |
| Middleware chain and ordering rationale | `Backend/src/app.js` — numbered comments, the code |
| Response envelope | `Backend/src/constants/responses/index.js` — **the code, not the doc** |
| Error shape and handling | `Backend/src/constants/errors/`, the error-handler middleware |
| Log message templates | `Backend/src/constants/messages/` |
| Backend conventions overall | `Backend/CLAUDE.md`; summarised in `memory/catherine-backend-conventions.md` |
| Oracle adapter, pooling, Thick mode | `Backend/src/config/adapters/oracle.js` |
| Schema and migrations | `Backend/sql/` |
| Frontend conventions, design tokens, component tiers | `Frontend/Claude.md`; summarised in `memory/catherine-frontend-conventions.md` |
| Stack versions across both surfaces | `memory/catherine-stack-versions.md` |
| Monorepo layout | `memory/catherine-template-overview.md` |
| Dependency suppressions | `Backend/audit-suppressions.md`, `Frontend/audit-suppressions.md` |
| Template re-sync status and open items | `plans/template-reimport-handover.md`, `plans/template-hardening.md` |

The `memory/` directory has its own index at `memory/MEMORY.md`. Those files are **summaries of the two CLAUDE.md files**, so they sit *below* them in authority — useful for orientation, never for adjudicating a defect.

---

## 5. Navigation shortcuts

Facts agents need in order to *find* things. Verify before reporting on any of them.

- Backend boot order: `server.ts` imports `./src/config/bootEnv` first (libuv thread pool size, `.env`, `TZ`) and `./src/config/bootSecrets` second (`validateSecrets`), before any other module evaluates.
- The middleware chain in `Backend/src/app.js` is numbered in comments — 13 numbered steps plus `3a`, `3b`, `4a`, `5a` at profiling time. **Read the numbers from the file**; do not assume a count.
- **Frontend test categories** (`test:integration`, `test:security`, `test:performance`, `test:reliability`, `test:chaos`) each have a matching directory under `Frontend/test/`. When adding a category, create the directory the existing script already expects rather than inventing a new path.
- The root `ReadMe.md` is not a technical authority. The two CLAUDE.md files are.

---

## 6. Fleet applicability

| Applies here | Agents |
| ------------ | ------ |
| **Yes** | `senior-nextjs-engineer` (+ planner), `senior-nextjs-qa-engineer` (App Router surface of the Frontend), `senior-nodejs-engineer` (+ planner), `senior-oracle-engineer` (+ planner), `senior-nodejs-qa-engineer`, `senior-react-engineer` (+ planner), `senior-react-qa-engineer`, `senior-uiux-designer`, `senior-test-engineer`, `code-reviewer-cwe-cve`, `senior-cybersecurity-engineer`, `senior-performance-engineer`, `senior-anti-pattern-auditor`, `senior-code-documentation-engineer`, `senior-chaos-resilience-engineer`, `project-manager-architect` |
| **Conditionally** | `senior-accountant-mba` — the template ships a generic money capability (`Backend/src/utils/money.js`, `Backend/src/services/FxRateService.js`, `Frontend/src/components/shared/money.js`) but no product finance logic. Route it for money-arithmetic review; do not dispatch it to audit business finance flows that do not exist. |
| **Not here** | C# and its QA agent, MongoDB, Docker/Kubernetes, data-analytics, ML, DL, LLM, AI, Python, Go, Rust (+ their planners) |

"Not here" means **no target exists in this repo**, not that the agent is broken. Do not dispatch an inapplicable agent to "check anyway" — it has nothing to read and will invent findings.

**Next.js vs React agents.** App Router concerns (routes, layouts, static export, metadata, `@/lib/navigation`, CSP export step) → `senior-nextjs-engineer`. Component, hook and view code inside features and component tiers → `senior-react-engineer`.

---

## 7. Porting the fleet to a new project

1. Copy `.claude/` into the new repo.
2. Replace this file using `project-profile.template.md` in the same directory.
3. Fill sections 2-6 from the new project. Where a `CLAUDE.md` exists, point at it rather than copying it.
4. Update section 6 so the orchestrator does not dispatch agents with no target.
5. Leave every skill untouched. If you find yourself editing a skill to fit the project, the fact belongs in this file instead — that is a design defect in the skill.

Portable with no changes: the AI group (ML, DL, LLM, AI), the language agents (Python, Go, Rust), performance, chaos, accountant, docker-kubernetes, and every shared reference.
