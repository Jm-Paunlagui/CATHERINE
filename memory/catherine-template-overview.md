---
name: catherine-template-overview
description: What the CATHERINE template is, its monorepo layout, and where the real docs live
metadata:
  type: project
---

CATHERINE is a full-stack **boilerplate/template** monorepo. Two halves:

- `Backend/` — Bun + Express v5 (TypeScript), class-based OOP, OracleDB. Package name `catherine-backend`. Origin repo: `github.com/Jm-Paunlagui/NodeExpress-Template`.
- `Frontend/` — Next.js 16 static export + React 19 + Tailwind v4, the **Aumovio Design System v3.1**. Package name `catherine-frontend`.

Key orientation facts (not obvious from a casual look):

- **`ReadMe.md` at root** holds the project showcase; `GETTING_STARTED.md` holds setup. The deep technical documentation lives in two large CLAUDE.md files (plus `docs/features/`):
  - `Backend/CLAUDE.md` — architecture rules + full server testing guide.
  - `Frontend/Claude.md` (note the casing `Claude.md`) — Aumovio component map, design tokens, feature workflow, animation system.
- Template is **additive boilerplate**. Nothing app-specific is shipped.
- Agent and skill tooling lives in `.claude/` (root, `Backend/`, `Frontend/`).
- License: root `LICENSE`; both `package.json` files say Apache-2.0. Mira (`@paunlagui/mira`) is Apache-2.0, by John Moises Paunlagui.

See [[catherine-stack-versions]], [[catherine-backend-conventions]], [[catherine-frontend-conventions]].
