# Architecture — Technical Documentation

> **Scope:** The **Architecture page** — Support → **Architecture** (`/support/architecture`), **SUPER_ADMIN only**. An interactive map of the whole system (actors, frontend, Express edge, every API module, shared services, the runtime band, Oracle pools and table groups, external systems) with step-through request flows and a JSON export for AI agents.
> **Source (FE):** `Frontend/src/features/support/architecture/` — `Architecture.view.tsx`, `architecture.hook.ts`, `architecture.api.ts` — a thin feature over the shared engine in `Frontend/src/components/shared/systemMap/` (`index.ts` — the barrel the features import from — `SystemMapView.tsx`, `useSystemMap.ts`, `systemMapLayout.ts`, `systemMapTones.ts`, `SystemMapCanvas.tsx`, `FlowPanel.tsx`, `NodeDetails.tsx`, `systemMap.types.ts`, `systemMap.css`), which Support → Runtime also uses. Route is the Next.js App Router segment `Frontend/src/app/[lang]/(super-admin)/support/architecture/page.tsx`; nav item (SUPER_ADMIN block only) in `Frontend/src/components/layout/config/nav.config.tsx`.
> **Source (BE):** `Backend/src/routes/architecture.route.ts`, `src/controllers/ArchitectureController.ts`, `src/services/ArchitectureService.ts`, `src/constants/architectureModel.ts` (the hand-authored map, its `LAYOUT` and `META`), `src/utils/systemMap.ts` (shared validator/assembler), `src/constants/messages/architecture.messages.ts`, `ARCHITECTURE_ERRORS` in `src/constants/errors/index.ts`, `ARCHITECTURE_MAP_FETCHED` in `src/constants/responses/index.ts`.
> **Source review 2026-10-29; targeted update 2026-12-03.** The original review covered the model, shared builder, route, controller, service and frontend map engine. The model currently carries `MAP_VERIFIED_AT = "2026-11-03"`; the targeted update reviewed test scopes and counts, not the whole model. Backend test evidence and limits are in §6 and §8.
>
> **Related docs:**
> - `Support/runtime-documentation.md` — the sibling map of how the server runs (same engine, same route, same gate).
> - `Support/dev-docs-viewer-documentation.md` — the Support page this one is modelled on (server-served, never bundled, `private, no-store`).
> - `Others/auth-documentation.md` — `AuthMiddleware.authenticate` and the role predicates.
>
> **Rendering note:** ` ```mermaid ` blocks render in GitHub/GitLab/Obsidian/VS Code — **and in the Dev Docs viewer**, via `MermaidBlock`. For PDF via Chrome print, pre-render with `mermaid-cli`.

---

## 1. Overview

The Architecture page draws the system as 50 nodes and 97 edges in eight layers, plus 12 request flows (anatomy of an API request, login & session refresh, integrity tamper sweep, data purge with mandatory backup, scheduled DB backup, metrics/alerts/logs, opening the Architecture page, admin provisioning, restore from a signed archive, health probes, version history and Dev Docs, restart detection & boot emails). Counts were confirmed for this checkout on 2026-12-03; the page header shows the live numbers. Selecting a flow highlights its path and numbers each step on the diagram; the steps can be walked with Prev/Next/Play or the arrow keys. Selecting a node shows its files, endpoints, connections and the flows it appears in. **Download JSON** exports `{ meta, layers, edgeKinds, nodes, edges, flows }` for AI agents and tooling.

The map is **hand-authored**, not inferred at runtime: `src/constants/architectureModel.ts` is the source of truth. `buildSystemMap` checks structural consistency, both at first service use and when tests build the shipped models (§6); it does not verify their descriptions, file paths or endpoint parity.

It is SUPER_ADMIN-only — narrower than Dev Docs, which also admits ADMIN — because it lists every endpoint, table, signing step and permission predicate in one place.

## 2. Flow & Architecture

```mermaid
sequenceDiagram
    autonumber
    participant SA as Super Admin
    participant V as Architecture.view.tsx
    participant H as useArchitecture()
    participant API as GET /api/v1/architecture
    participant S as ArchitectureService
    participant M as architectureModel.ts + systemMap.ts

    SA->>V: Open Support → Architecture
    V->>H: mount (route segment, ProtectedRoute SUPER_ADMIN)
    H->>API: architectureApi.getMap() via HttpClient
    API->>API: authenticate + requireSuperAdmin (router.use)
    API->>S: getMap()
    S->>M: buildSystemMap(architectureModel) — first call only, then held in memory
    M-->>S: validated map
    S-->>API: { meta, layers, edgeKinds, nodes, edges, flows, layout }
    API-->>H: 200, Cache-Control: private, no-store
    H-->>V: map + derived indexes + layout geometry
    SA->>V: pick a flow / step / node
    V->>H: URL params ?flow=&step= or ?node=
```

The page appears on its own map as the flow **"Open the Architecture page"**.

## 3. Frontend implementation

| File | Role |
| --- | --- |
| `features/support/architecture/architecture.api.ts` | `getMap()` → `GET architecture` through `HttpClient`. |
| `features/support/architecture/architecture.hook.ts` | `useArchitecture()` = `useSystemMap({ cacheKey, fetchMap, downloadName, forbiddenMessage, loadErrorMessage })`. |
| `features/support/architecture/Architecture.view.tsx` | `<SystemMapView hook={hook} title="Architecture" … />`. |
| `components/shared/systemMap/useSystemMap.ts` | Fetch via `useRequest` (5-min stale), derived indexes, URL-held selection, search, layer toggles, autoplay, camera requests, JSON download. |
| `components/shared/systemMap/systemMapLayout.ts` | Pure geometry and highlight rules: `computeLayout`, `edgeGeometry`, `pointAt`, `computeHighlight`, `stepBadges`, `searchNodes`, `agentJson`, `validateMap`, `bboxOf`, `buildAdjacency`. No React, no DOM. |
| `components/shared/systemMap/systemMapTones.ts` | Palette- and theme-aware layer / edge-kind tones (`tonesById`); the API's hex colours are never painted. |
| `components/shared/systemMap/SystemMapView.tsx` | Header, counts, Download JSON, diagram + Flows/Details rail (`Tabs`), keyboard shortcuts. |
| `components/shared/systemMap/SystemMapCanvas.tsx` | The SVG: pan/zoom, nodes, edges, step badges, edge tooltips, legend, layer toggles. |
| `components/shared/systemMap/{FlowPanel,NodeDetails}.tsx` | The two rail tabs. A flow's optional `ref` shows as a badge. |
| `components/shared/systemMap/systemMap.css` | SVG state styling; every surface/text colour is a theme variable, so light and dark both work. |

- **Selection lives in the URL** (`?flow=<id>&step=<n>` or `?node=<id>`), like Dev Docs' `?doc=`, so a link to "step 7 of the data purge" can be shared. `step` is 1-based and clamped to the flow's length.
- **The camera lives in refs.** Pan and zoom write the viewport `<g>` transform directly, so dragging never re-renders the diagram (about 150 nodes and edges, several hundred SVG elements). The hook only *requests* moves through a `focus` value (`{ ids, mode: "fit" | "ensure" | "all", key }`).
- **Hover is ignored until 250 ms (`HOVER_LOCK_MS`) after an animated camera move (fit/ensure/all) ends; drag and wheel do not lock it**, so a node sliding under a still cursor cannot steal the highlight from the one just clicked.
- **Edge midpoints are computed from the bezier**, not `getPointAtLength`, so badge placement is unit-testable in jsdom.
- **A click on empty canvas clears a node focus but not a flow** — panning around a flow must not drop it. `Esc` or **Clear** leaves a flow.
- Keyboard: `←` / `→` step, `Space` play/pause, `Esc` clear. Autoplay advances every 1.6 s (`PLAY_INTERVAL_MS`); the animated current-step edge stops under `prefers-reduced-motion`.

## 4. Backend implementation

| File | Role |
| --- | --- |
| `src/routes/architecture.route.ts` | `router.use(authenticate)`, `router.use(requireSuperAdmin)`, `GET /` (this map) and `GET /runtime` (Support → Runtime). No cache middleware, no extra limiter. |
| `src/controllers/ArchitectureController.ts` | One handler per map name (fixed per route, never from the request); projects the seven keys explicitly; `Cache-Control: private, no-store, max-age=0`; logs `MAP_SERVED`. |
| `src/services/ArchitectureService.ts` | `getMap(name)` builds each map once per process and holds it; a failed build is logged (`MAP_BUILD_FAILED`) and **not** cached, and does not affect the other map. |
| `src/constants/architectureModel.ts` | Hand-authored nodes, edges, flows, diagram `LAYOUT` and `META`. Bump `MAP_VERIFIED_AT` when re-checking it against the code — the page shows it as "Verified <date>". |
| `src/utils/systemMap.ts` | `buildSystemMap(model)` — the shared validator/assembler. Throws on an unknown node, a duplicate, a flow step with no edge, or an unplaced node. |

Both data files sit under `src/` deliberately: they are required modules, so the compiled `.exe` bundles them and can serve the map without a build step or generated artefact (`src/generated/` is gitignored and would be missing from a fresh clone).

## 5. How frontend and backend connect (the contract)

### `GET /api/v1/architecture`

- **Auth:** access-token cookie; `SUPER_ADMIN` only. Every other role → `403`; no session → `401`.
- **200 body:** `sendSuccess("Architecture map fetched successfully.", { meta, layers, edgeKinds, nodes, edges, flows, layout })`.
  - `nodes[]`: `{ id, layer, label, subtitle, description, files?, endpoints? }`
  - `edges[]`: `{ id: "<source>-><target>", source, target, kind, label }`
  - `flows[]`: `{ id, name, category, summary, nodes[], edges[], steps[] }`; each step `{ step, from, to, edge, reverse, action, detail }`. `reverse: true` means the step travels its edge backwards (a response).
  - `layout`: diagram placement for the UI only. The downloaded JSON omits it.
- **500:** `"This system map is unavailable on this server."` — the model failed validation. The validator's detail goes to the server log only.

## 6. Technicalities

**Completeness.** The template's map covers the modules mounted in `Backend/src/routes/index.ts` (health, csrf, client, auth, admin-management, audit-logs, metrics, changelog, dev-docs, architecture, integrity, data-purge), the two pools `appDb` / `appDbBulk`, and the table groups `T_USERS_DEV` / `T_ADMINS_DEV` / refresh-token ledger, audit and alert tables, and backup governance tables. The changelog is the encrypted file `data/changelog.enc`, not a database table. No automated completeness check exists in this repo; whether every `src/**/*.ts` file is on a node was **not** re-verified for this document.

**Keeping the map honest.** `buildSystemMap` rejects structural inconsistencies, including unknown nodes, flow steps without edges and unplaced nodes. `Backend/test/server/unit/services/architectureService.test.ts` builds **both shipped models** through the real builder and checks caching; `Backend/test/server/unit/utils/systemMap.test.ts` tests shaping and rejection cases with fixtures. The service also validates on first use (a broken model yields a 500, §5).

Neither the builder nor these tests check that node file paths exist, that listed endpoints match route declarations, or that the map is complete. Keep routes and file metadata current when they change; the model is curated rather than an exhaustive file inventory.

**Test coverage by category** (both maps share it):

| Scope | Evidence |
| --- | --- |
| Builder and service | `test/server/unit/utils/systemMap.test.ts` (fixtures); `test/server/unit/services/architectureService.test.ts` (real models, caching, invalidation, failure and retry). |
| HTTP | `test/server/integration/support/architectureDevDocs.test.ts` serves both real maps, checks response keys and no-store headers, and samples auth and failure cases. |
| UI, load and chaos | No dedicated system-map suite identified in the targeted filename search; not established by the backend suites. |

**Bad payloads never draw half a map.** `validateMap` (`systemMapLayout.ts`) checks a payload before anything is drawn; an empty body, a missing layout, or an edge/step pointing at something that does not exist becomes one "map data is incomplete" alert instead of a blank page or a geometry crash. `validateMap` never throws: it returns a list of problems, and a null step, a null flow, a null layer, a layout column without a node list, a flow without `nodes` or `steps`, and node `files` / `endpoints` that are not lists of text are each reported as a problem rather than raised. The server side is just as strict: `buildSystemMap` (`src/utils/systemMap.ts`) walks every flow's steps with an indexed loop, so a sparse hole (a `,,` typo), an `undefined` step or a `steps` value that is not an array is rejected with the validator's "model is invalid" error instead of being served as a null step or crashing with a raw `TypeError`.

Structural tests cannot establish that a description, missing edge or flow accurately reflects the code path. Re-check the model against the code before bumping `MAP_VERIFIED_AT`.

**Adding a node** also means placing it in `LAYOUT` in `architectureModel.ts` (a column or the runtime band) — the builder refuses an unplaced node.

**Scope choices.** Project services are folded into their API module node; only cross-cutting services are separate (`META.caveats`). Related tables are grouped into one node. A project built on this template adds its own API module nodes, table groups and flows.

**Edge kinds.** `http`, `sse`, `call`, `sql`, `device`, `ipc`, `schedule`, `smtp`, `fs` (`edgeKinds` in the model). `device` is declared but no template edge uses it.

## 7. Security

- **The route is the control.** `requireSuperAdmin` on the router (`router.use`, so a later route cannot skip it). The nav entry existing only in the SUPER_ADMIN block, and the `ProtectedRoute` guard, are conveniences.
- **No static copy.** The map is never bundled into the frontend or `public/` — a static asset has no auth check.
- **No caching outside the session.** `private, no-store`; no cache middleware (a shared entry is the easiest way to leak a role-gated body).
- **CWE-209.** A failed build returns a generic message; the validator's detail (node ids, file names) is logged server-side only.
- **Audit.** Each read logs `System map "architecture" served — admin EMP_ID: …, nodes: …, flows: ….` (`MAP_SERVED`, called with `req.user?.userId`; the "EMP_ID" label is legacy wording in the message template) — never the contents.

## 8. Verification Q&A

> **Evidence convention.** Backend suites cover the specific cases noted below; UI claims remain source observations, not results from those suites. The 2026-12-03 update did not exhaustively verify the models or all frontend tests.

**Q: Can an ADMIN or USER read the map?**
No — 403 from the server.
**Evidence (API):** `architectureDevDocs.test.ts` checks unauthenticated and ADMIN on Architecture and USER on Runtime; the shared router gate is in `architecture.route.ts`.
**Evidence (UI):** source only — `useSystemMap.ts` shows `forbiddenMessage` ("The architecture map is available to Super Admins only.") on a 403.

**Q: Does a refused caller still receive part of the map in the error body?**
No.
**Evidence (API):** source only — the route-level gate runs before the controller, so `ArchitectureService.getMap` is never called for a refused caller.
**Evidence (UI):** source only — the view renders an alert on refusal.

**Q: Who sees the Architecture nav item?**
SUPER_ADMIN only; ADMIN sees Dev Docs but not Architecture.
**Evidence (API):** none — UI-only; the nav item is client configuration (the server-side gate is covered above).
**Evidence (UI):** source only — `nav.config.tsx` lists "Architecture" (`/support/architecture`) in the SUPER_ADMIN-only group and `DEV_DOCS_ITEM` for ADMIN + SUPER_ADMIN; `src/app/[lang]/(super-admin)/layout.tsx` wraps the route in `ProtectedRoute role={[ROLES.SADMIN]}`.

**Q: Is the response cacheable by a browser or proxy?**
No — `private, no-store`.
**Evidence (API):** `architectureDevDocs.test.ts` asserts the cache-control and pragma headers for both maps.
**Evidence (UI):** none — backend-only.

**Q: What happens if the model fails validation?**
500 with a generic message that names no node, edge or path; the next request builds again; the Runtime map is unaffected.
**Evidence (API):** `architectureService.test.ts` checks a mocked builder failure, generic error and successful retry for Architecture; `architectureDevDocs.test.ts` checks an HTTP 500 with a stubbed service. Independent caches are apparent in `ArchitectureService.ts`.
**Evidence (UI):** source only — the view shows its generic load-failure alert for non-403 errors.

**Q: What stops the map drifting from the code?**
Structural validation detects the inconsistencies listed in §6, but not semantic drift, stale paths or endpoint parity.
**Evidence (API):** `systemMap.ts`, fixture tests in `systemMap.test.ts` and real-model builds in `architectureService.test.ts`.
**Evidence (UI):** none — backend-only.

**Q: Can a flow step be linked to directly?**
Yes — `?flow=<id>&step=<n>`; an out-of-range step is clamped.
**Evidence (API):** none — UI-only; selection is held in the browser URL.
**Evidence (UI):** source only — URL-held selection in `useSystemMap.ts`.

**Q: How does the diagram show a step that is a response rather than a request?**
The step's `reverse` flag: the edge animates backwards and the step list shows `⇠`.
**Evidence (API):** `systemMap.test.ts` checks reverse lookup on a fixture; `buildSystemMap` sets `reverse = true` when only the opposite edge exists.
**Evidence (UI):** source only — `FlowPanel.tsx` / `SystemMapCanvas.tsx`.

**Q: Does the downloaded JSON include the diagram layout?**
No — it carries `meta, layers, edgeKinds, nodes, edges, flows` only.
**Evidence (API):** none — UI-only; the API serves `layout` because the page needs it, and the page strips it from the download.
**Evidence (UI):** source only — `agentJson(map)` in `systemMapLayout.ts`, used by the Download JSON handler in `useSystemMap.ts`.

**Q: Is everything in the codebase actually on a map?**
Not guaranteed. No completeness check exists in this repo; a new source file, feature folder or table can be left off the map without anything failing.
**Evidence:** the reviewed structural tests do not check completeness.

**Q: What does the page do with a payload it cannot draw?**
Shows one alert; never a blank page, never a crash.
**Evidence (API):** none — UI-only; the API validates its own models (see the build check above).
**Evidence (UI):** source only — `useSystemMap.ts` runs `validateMap(data)` and, when problems are found, shows `${loadErrorMessage} The map data is incomplete.`

**Q: What happens when the map is malformed in a way that used to crash the page (a null step, a null flow or layer, a column with no node list, a flow with no nodes or steps)?**
One "Could not load the … map" alert ending "The map data is incomplete."; never a crash and never half a diagram. `validateMap` reports each defect instead of throwing, and the server's builder refuses to serve the same defects in the first place.
**Evidence (API):** `systemMap.test.ts` exercises malformed backend steps and non-array steps.
**Evidence (UI):** source only — `validateMap` in `systemMapLayout.ts`.

**Q: Can a map string inject script?**
No — every field renders as text.
**Evidence (API):** none — UI-only; the API serves plain data.
**Evidence (UI):** source only — the components render map strings as React text children (no `dangerouslySetInnerHTML` was found in `Frontend/src/components/shared/systemMap/` on 2026-10-29).

**Q: Does it hold up under faults and load?**
By design: a failed build is not cached and only that map fails; a successful build is held for the life of the process. Not load-, chaos- or concurrency-tested.
**Evidence (API):** `architectureService.test.ts` covers caching and retry after a mocked failure, not load or concurrency.
**Evidence (UI):** no load or chaos evidence reviewed.

---

_End of document. Targeted update 2026-12-03._
