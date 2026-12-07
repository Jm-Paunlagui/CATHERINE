# Apple-style motion, spacing and corners for Aumovio (2026-12)

Goal (owner, 2026-12-07): adapt Apple HIG animation/transition, spacing discipline and rounded-corner system into the Aumovio Design System. **Colors unchanged** (palettes, tokens, contrast variables untouched).

Rules: subagents only change their own Status cells + append one `## Log` line. Prove-before-change for any defect claim. Nothing committed unless owner asks.

## Gate progress

| Step | What | Status | Notes |
|---|---|---|---|
| 0 | Baseline measured | ✅ | See Baseline |
| 1 | Design spec (senior-uiux-designer + apple-design skill) | ✅ | Spec delivered; 11 findings, 13 owner decisions. Key claims re-checked by orchestrator |
| 2 | Owner decisions on spec | ✅ | See Owner decisions |
| 3 | Implementation plan (senior-react-engineer-planner) | ✅ | `plans/apple-motion-implementation-plan.md` — WU-0…WU-12; radii micro 6 / control 10 / control-lg 12 / surface 16 / overlay 24; WU-12 (feature-file radius, ~174 sites) owner-gated |
| 4 | Implementation, test-first (senior-react-engineer) | 🔄 | ✅ Batch C verified 2026-12-07 (184 files / 2458 tests; 73.89/64.07/71.3/76.35; motion e2e 9 pass, no `.fail`; contrast 1950 pass per agent; build keeps `linear()`; test:built 94 pass per agent). Batch D next. ✅ Batch B verified 2026-12-07 (contrast e2e 1950 pass; all 15 P8 sites were `<Button` children; tsc/lint clean; 180 files / 2441 tests; 73.73/63.86/71.22/76.17). Batch C started. ✅ Batch A verified (tsc clean; lint 0 errors after `.claude` added to both eslint globalIgnores; 176 files / 2400 tests; coverage 73.73/63.81/71.22/76.17; motion e2e 8 pass incl. 3 expected-fail; no `duration-<n>`; build keeps `linear()` in `@supports`). Batch A = WU-0…WU-4 (proofs, tokens, animation CSS, reduced motion, hardcoded durations); Batch B = WU-5…WU-8; Batch C = WU-9…WU-11; Batch D = WU-12 + inline loop caps (approved) |
| 5 | QA (senior-react-qa-engineer) + owner browser check | ⏳ | After Batch D |
| 6 | Docs: Frontend/Claude.md §12 animation, tokens | ⏳ | |

## Baseline (orchestrator, 2026-12-07)

- Motion tokens `src/assets/styles/index.css:347-370`: 10 easings — standard, decelerate, accelerate, snap, plus overshoot family spring (1.56), spring-soft (1.4), spring-hard (2.0), bounce (-0.55/1.55), bounce-out (1.4), overshoot (1.8). Overshoot/bounce referenced 35× in index.css. Durations 80/150/250/350/500/700 ms.
- 36 hardcoded Tailwind `duration-*` classes in src (150×12, 200×10, 300×9, 500×5).
- Reduced motion: several `@media (prefers-reduced-motion: reduce)` blocks (index.css 1531, 1883, 1914, 1979, …) — coverage not yet audited.
- Radius: **no radius tokens**; raw classes — `rounded-full` 187, `rounded-lg` 134, `rounded-xl` 113, `rounded-2xl` 33, `rounded-md` 12, arbitrary 1.
- Spacing: Tailwind scale; mostly 4px grid (2, 3, 4, 1, 6 most used); off-grid half steps 1.5 (63), 0.5 (34), 2.5 (8), 3.5 (2); odd 5 (38), 7 (1).

## Spec findings (step 1)

| ID | Finding | Evidence | Orchestrator check |
|---|---|---|---|
| P1 | Most animations ignore Reduce Motion (only 4 blocks: table rows, help button, server lock, AI ring) | `index.css` 1531/1883/1914/1979 | ✅ 4 blocks |
| P2 | Drawer uses `TRANSITION_BOUNCE` (`--ease-bounce`, ~10% overshoot both ends) → edge gap on open | `Drawer.tsx:132` | ✅ class used; gap size needs browser |
| P3 | `--ease-spring` (~10% overshoot) is the default for 32 animations; 4 easing tokens unused | `index.css` | from spec |
| P4 | Modal / Dropdown / Popover unmount instantly — no exit motion | `Modal.tsx:178` `if (!open) return null` | ✅ |
| P5 | Toasts use react-toastify default Bounce; `ANIMATE_TOAST_*` unused; Claude.md §12.7 wrong | `ToastContainerChunk.tsx` no `transition` | ✅ |
| P6 | `.skeleton { border-radius: 6px }` is unlayered → beats `rounded-full` / `rounded-lg` | `index.css` ~2278, only `@layer` is base @1908 | ✅ cascade; browser repro pending |
| P7 | Radius inconsistencies: Select md `rounded-xl` vs Button/Input `rounded-lg`; Tabs `rounded` + `rounded-lg` on one element; `ALERT_*`/`CARD_*` constants 8 vs components 12 | `Select.tsx:23`, `Tabs.tsx:92`, `pre-set-styles.ts:301-313` | ✅ Select |
| P8 | Icon inside Button gets `gap-2` + `mr-1.5` → 14 px instead of 8 | ~20 sites | from spec |
| P9 | Toggle sm thumb off-centre (4 px vs 0 px) | `Toggle.tsx:14` | from spec |
| P10 | Touch targets < 44 px (Modal close 28, Drawer close ~36, buttons 26–38) | `Modal.tsx:182` | from spec |
| P12 | Custom transition classes list only `transform`; Tailwind v4 `translate-x-full` / `active:scale-[0.98]` use separate `translate` / `scale` properties → Drawer slide, Toggle thumb, Button press probably jump | `index.css` ~2095–2214 | ✅ no `translate`/`scale` in any transition list; browser proof in WU-0 |
| P11 | Modal/Help backdrop blur targets `#root`, which does not exist in the Next.js app → no blur | `Modal.tsx:168`, `HelpAssistantPanel.tsx:83` | ✅ no `id="root"` in src |

Spec summary: keep token names, re-point `--ease-spring` → critically damped `--ease-smooth` (`linear()` spring + cubic-bezier fallback); `--ease-bouncy` (~4.6%) only for success/first-appearance delight; exits ≈70% of entrance, accelerate; UI ≤400 ms; one global Reduce Motion block substituting fades; 8-pt grid with 4-pt half step + semantic `--spacing-inset/stack/inline-*` and `--spacing-touch` 44 px; radius aliases `micro 4 / control 8 / control-lg 12 / surface 12 / overlay 16 / pill` (same pixels as today), concentric rule inner = max(micro, outer − inset); no squircles (Chromium-only `corner-shape`). Migration tiers 0 (invisible) → 3 (behaviour: overlay exit motion, tab indicator, hit areas).

## Owner decisions

- Colors stay exactly as they are.
- **Motion (2026-12-07): fully smooth, no bounce anywhere.** `--ease-spring`, `--ease-bounce` and all overshoot tokens → critically damped `--ease-smooth`; bounce-in / scale-spring keyframes lose overshoot too (stronger than spec's "delight only").
- **Corners: softer Apple-26 set** — controls 10 px, surfaces 16 px, overlays 24 px (planner fixes micro / control-lg values and concentric pairs). Visible change everywhere.
- **Buttons: press-in 0.98 only, no hover lift/scale**; clickable cards keep small lift.
- **Included:** overlay exit animations (~250 ms mounted after close), 44 px invisible hit areas on coarse pointers, unified page gutters 16/24/32, decorative loops stop after ~5 s (spinners exempt).
- **WU-12 approved (2026-12-07):** migrate ~174 feature/shared/views radius sites file by file with the role rule (owner: "do the recommendations too"). Also in scope now: 5 s cap for inline decorative loops in `views/errors/ClientErrorResponses.tsx`, `views/errors/art/space.tsx`, `views/coming-soon/ComingSoon.tsx` (`cs-*`), `layout/LoadingScreen.tsx` (follows the owner's "stop decorative loops" choice; loaders exempt).
- **Defaults taken from spec (not asked):** `linear()` springs with cubic-bezier fallback; no squircles; comfortable density only (tokens allow compact later); label→field 8 px; toasts use token transition; one global Reduce Motion block; fix P6 skeleton radius, P7 mismatches, P8 double icon gap, P9 toggle centre, P11 `#root` blur.

## Log

- 2026-12-07 — Track opened. apple-design copied to Backend/ and Frontend/ fleet copies. Step 1 started.
- 2026-12-07 — Step 1 spec delivered (senior-uiux-designer + apple-design): motion/spacing/radius token map, 13 owner decisions. Orchestrator verified P1, P2, P4, P5, P6 (cascade), P7 (Select), P11.
- 2026-12-07 — Owner: fully smooth (no bounce), Apple-26 radii, press-in buttons, all 4 extras. Step 3 planning started.
- 2026-12-07 — Step 3 plan delivered (senior-react-engineer planner): 13 work units WU-0…WU-12, test-first. New finding P12 (needs browser proof in WU-0): custom transition classes list only `transform`, but Tailwind v4 `translate-*`/`scale-*` set the separate `translate`/`scale` properties, so Drawer slide, Toggle thumb and Button hover/press snap instead of animating. P2 bounce gap probably never shows for the same reason.
- 2026-12-07 — Plan saved to plans/apple-motion-implementation-plan.md; orchestrator confirmed P12 in code. Batch A (WU-0…WU-4) started.
- 2026-12-07 — Owner approved WU-12 and the inline decorative-loop cap; queued as Batch D after C.
- 2026-12-07 — Batch A (WU-0…WU-4) implemented by senior-react-engineer: e2e/motion.spec.ts proofs (8/8 defects proven failing before; P6, P12a–c, reduced motion now green; P9, P10, overlay exit stay `.fail`), tokens, animation CSS, global reduced-motion block, hard-coded durations tokenised. Gates reported to orchestrator; nothing committed.
- 2026-12-07 — Batch A verified by orchestrator. WU-0 proved all 8 defects in a real browser (P6, P9, P10, P12a–c, overlay exit, reduced motion). Deviations accepted: only skeleton radius moved to `@layer components` (keeps shimmer); Next 16 CSS lives in `out/_next/static/chunks/`; pre-existing broken `e2e/fixtures/focus-harness.tsx` (missing LocaleProvider) fixed — focus-contrast 1950 tests green. Orchestrator fixed lint by ignoring `.claude` in Frontend and Backend eslint configs (apple-design `pull-hig.mjs`). Batch B (WU-5…WU-8) started.
- 2026-12-07 — Paused at owner request ("save progress, push, continue later"). Batch B agent stopped mid-WU-7 (was removing `test.fail()` from P9). State at pause: tsc clean, lint 0 errors, 180 files / 2441 tests pass, motion e2e 8 pass. **Resume:** re-run Batch B from WU-7 — first diff Button/Toggle/pre-set-styles/P8 sites/PAGE_GUTTER to see what landed, then finish WU-7 and WU-8, then Batch C, then Batch D. Coverage not re-measured at pause.
- 2026-12-07 — Resumed. Diff showed WU-5…WU-8 already landed before pause (Button sizes/gap/coarse min-h, `BTN_MOTION` press-only, Toggle `inset`, 15 P8 `mr-1.5` gone, PAGE_GUTTER in 13 files, `hit-area` in Modal/Drawer/Alert/Input/SearchInput/Datepicker/Pagination/Gallery/ProfileModal/HelpAssistantPanel, zero raw radius classes left in ui/forms/layout/feedback/pre-set-styles). Only gap: Datepicker label `mb-1.5` → `mb-stack-sm` (fixed). P9 + P10 `.fail` removed; only overlay-exit stays `.fail`. Gates: tsc clean, lint 0 errors, 180 files / 2441 tests, coverage 73.73/63.86/71.22/76.17, motion e2e 8 pass. Contrast e2e re-run pending. Next: Batch C (WU-9…WU-11).
- 2026-12-07 — Batch B verified (advisor checks: P8 baseline = plan's 15 sites, all inside `<Button`; commit 1b7f741 out-of-src files = Claude.md, audit-suppressions, bun.lock, eslint.config, package.json [react-virtual dep from earlier]). Batch C (WU-9…WU-11) launched.
- 2026-12-07 — Batch C (WU-9…WU-11) implemented by senior-react-engineer: usePresence + Modal/Dropdown/Popover/Select exit, Drawer transition-overlay/inert/data-state, toasts via cssTransition, P11 #root blur removed (backdrop-blur-sm on overlays), jsdom AnimationEvent polyfill (test/helpers/polyfills.ts), motion e2e 9 pass with no expected-fail left (+ reduced-motion modal exit), Claude.md updated (radius/spacing tokens, §12.14 reduced-motion contract, §12.15 overlay presence). Gates: tsc clean, lint 0 errors, vitest 184 files / 2458 tests, coverage 73.89/64.06/71.3/76.35, build OK + `linear(` in out/_next/static/chunks/1lzc3335katek.css, test:built 94 pass, contrast e2e 1950 pass. Nothing committed.
- 2026-12-07 — Orchestrator verified Batch C (scope scan clean: src/test/e2e + vitest.config polyfill + Claude.md; Drawer `aria-hidden` → `inert`; tsc/lint/tests/coverage/motion e2e re-run). Committed with the Datepicker label fix. Batch D (WU-12 + inline loop caps) next.
- 2026-12-07 — Batch D implemented by senior-react-engineer: WU-12 (137 feature/shared/views radius sites on the role rule, 8 art sites kept) + inline decorative loop cap (184 loops finite with `forwards`, 8 loader/progress/typing loops exempt), radiusTokens scan widened, new decorativeLoopCap.test.ts, Claude.md §2/§12.5 updated. Gates: tsc, lint 0 errors, vitest 185 files / 2461 tests, coverage 73.9/64.07/71.33/76.36, motion e2e 9 pass, build OK, test:built 94 pass. Nothing committed.
- 2026-12-07 — QA fixes by senior-react-engineer: err-twinkle/err-laser keyframes (in ClientErrorResponses.tsx, not index.css) now rest on natural pose (0%/100% omitted, dip at 50%); Jumbotron CTAs HOVER_LIFT → HOVER_PRESS; Datepicker day hover:scale-105 / selected scale-105 removed, enabled:active:scale-[0.98] added; Drawer returns focus to opener on close (no trap); tests: rest-pose in decorativeLoopCap, new hoverOnButtons + drawer.focus; Claude.md §12.5 rest-pose rule. Nothing committed.
- 2026-12-07 transparency toggle bug (reported on Edge): built CSS kept only -webkit-backdrop-filter, standard property dropped, so overlay blur(8px) never switched off after Modal moved to backdrop-blur. Proved live on dev :5173 (attr off, blur stayed). Fix: standard-only rule in index.css + test/built/transparency-rule.test.ts; live probe 1 blurred -> 0.
- 2026-12-07 owner decision: Spinner dots keep stock animate-bounce (intentional bounce loader; loaders exempt from no-bounce and loop cap). No change.
