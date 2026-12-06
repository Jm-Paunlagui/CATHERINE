# Implementation plan — Apple-style motion, spacing, corners (Frontend)

Author: senior-react-engineer-planner, 2026-12-07. Saved verbatim-in-substance by the orchestrator. Binding owner decisions: see `plans/apple-motion-adaptation-2026-12.md` → "Owner decisions". All `src/…` paths are relative to `Frontend/`.

## 1. Objective

Every easing critically damped (no overshoot). Exits ≈70% of entrance and use accelerate. One global reduced-motion block covers every animation class. Decorative loops ≤5 s. Core components use semantic radius tokens (micro 6 / control 10 / control-lg 12 / surface 16 / overlay 24) and semantic spacing tokens; concentric pairs correct. Buttons press only (0.98). Modal / Dropdown / Popover / Select animate out. Drawer and Toggle actually animate (P12). Toasts use token transition. Small controls get 44 px hit areas on coarse pointers. P6–P12 fixed. **No colour value changes.**

New finding **P12** (prove in WU-0): Tailwind v4.2 `translate-x-full` / `active:scale-[0.98]` set the separate CSS properties `translate` / `scale`; every custom transition class in `index.css` (~2095–2214) lists only `transform` → Drawer slide, Toggle thumb, Button press probably jump instead of animating.

## 2. Architecture decisions

| Decision | Choice | Rejected |
|---|---|---|
| Motion token home | Stay in `:root` (`index.css` ~161–385); used as `duration-(--duration-fast)`, `ease-(--ease-smooth)` | `@theme` (cannot hold `@supports` fallback) |
| `--ease-smooth` | `:root{--ease-smooth:cubic-bezier(0.32,0.72,0,1)}` + `@supports (transition-timing-function: linear(0, 1)){:root{--ease-smooth: linear(0, 0.020 2%, 0.102 5%, 0.213 8%, 0.331 11%, 0.479 15%, 0.633 20%, 0.749 25%, 0.832 30%, 0.899 36%, 0.945 43%, 0.971 50%, 0.988 60%, 0.996 70%, 0.998 80%, 1 90%, 1)}}` (critically damped, never >1) | underdamped spring |
| Legacy easing names | Keep; `--ease-spring`, `-spring-soft`, `-spring-hard`, `--ease-bounce`, `-bounce-out`, `--ease-overshoot` = `var(--ease-smooth)`; `--ease-snap` unchanged | renaming call sites |
| Durations | Unchanged 80/150/250/350/500/700; add `--duration-exit-fast:100ms`, `--duration-exit:175ms`, `--duration-exit-moderate:250ms` | new scale |
| Radius tokens (`@theme`) | `--radius-micro:6px; --radius-control:10px; --radius-control-lg:12px; --radius-surface:16px; --radius-overlay:24px; --radius-pill:9999px` (micro = control − 4 px inset; control-lg = surface − 4 px inset) | spec 4/8/12/12/16 (owner overrode) |
| Concentric rule | inner = max(floor, outer − inset); floor **micro** for highlight layers (menu highlight, tab indicator, embedded buttons), **control** for real controls / inner panels | micro everywhere |
| Pairs | Tabs pill: track `rounded-surface p-1`, item `rounded-control-lg`. Dropdown/Select list `rounded-surface p-1`, items `rounded-control-lg`. Input reveal toggle + SearchInput clear `rounded-micro`. ButtonGroup + boxed Tabs outer `rounded-control`, segments clipped. Modal footer buttons `rounded-control`. Card inner panels `rounded-control` | — |
| Spacing tokens (`@theme`) | `--spacing-hairline:1px`; `--spacing-inset-{xs,sm,md,lg,xl}:4/8/16/24/32px`; `--spacing-stack-{xs,sm,md,lg,xl}:4/8/16/24/32px`; `--spacing-inline-{xs,sm,md,lg}:4/8/12/16px`; `--spacing-touch:44px`. Never `--spacing:` or numeric keys | overriding numeric scale |
| Where spacing tokens apply | Only rule-encoding spots: label→field `mb-stack-sm`, help/error `mt-stack-xs`, Button `gap-inline-sm`, menu inset `p-inset-xs`, `min-h-touch`. Other numeric padding stays (`modal.extra.test.tsx:70` asserts `px-6 py-5`) | tokenise all |
| Feature-file radius (~174 raw uses outside core) | **Core now** (ui, forms, layout, feedback, pre-set-styles, HelpAssistantPanel). Feature/shared/views = **WU-12, owner-gated**, file by file with role rule. Interim: feature cards 12 px next to core Card 16 px | blind codemod; remapping `--radius-lg/xl/2xl` |
| Overlay exit | New hook `usePresence(open, exitMs)` keeps element mounted ~250 ms | `@starting-style` (always-mounted overlays keep child state, Firefox 129+, not testable in jsdom) |
| Hook | `src/hooks/usePresence.ts`: `export interface UsePresenceResult { mounted: boolean; exiting: boolean; onAnimationEnd: (e: AnimationEvent<HTMLElement>) => void }`; `export function usePresence(open: boolean, exitMs: number): UsePresenceResult` | per-component |
| During exit | Root gets `inert`, `pointer-events-none`, `data-state="closed"`, exit class. **No `aria-hidden`**. Escape listener, scroll lock, focus return stay keyed on `open` (release immediately) | release at unmount |
| P11 | Delete `#root` blur in Modal + HelpAssistantPanel and `html[data-transparency="off"] #root` rule (~`index.css:2499`); add `backdrop-blur-sm` to both overlays (portalled to body) | `id="app-root"` on AppShell (repaints whole app, breaks fixed FAB) |
| P6 | `.skeleton` into `@layer components` with `border-radius: var(--radius-micro)`; Skeleton base drops `rounded` | remove radius |
| Hit areas | `@utility hit-area { @media (pointer: coarse){ &::after{ content:""; position:absolute; left:50%; top:50%; width:max(100%,var(--spacing-touch)); height:max(100%,var(--spacing-touch)); translate:-50% -50%; } } }`; caller must be positioned | visible 44 px icons |
| Button touch | `pointer-coarse:min-h-touch` on sm/md (Button is `ripple-host` overflow:hidden → `::after` clipped; never `hit-area` on Button) | rework ripple |
| Button motion | `BTN_MOTION = "enabled:active:scale-[0.98]"`; `.transition-button` = scale fast smooth, colours fast, shadow/opacity normal | — |
| Toasts | `cssTransition({ enter: "animate-toast-in-right", exit: "animate-toast-out", collapseDuration: 250 })` in `ToastContainerChunk.tsx` (react-toastify 11.0.5) | config in toast.utils.ts |
| Reduced motion | One unlayered block at very end of `index.css`. Movement → fast fade **by swapping animation-name, never `animation:none`** on lifecycle classes (toastify + usePresence wait for `animationend`). Loops off except loaders. Shake colour-only. Hover/press transforms off | per-component `motion-reduce:` |
| Shared constants (`pre-set-styles.ts`) | `OVERLAY_EXIT_MS = 250`, `POPOVER_EXIT_MS = 175`, `PAGE_GUTTER = "px-4 sm:px-6 lg:px-8"`, `ANIMATE_DIALOG_IN`, `ANIMATE_DIALOG_OUT`, `ANIM_DELAY_250`, `ANIMATE_PING_LOADER` | — |

## 3. File-by-file

### `src/assets/styles/index.css` (WU-1, 2, 3, 6, 10)
- `@theme`: after `--font-sans` add radius + spacing tokens. No colour lines change.
- `:root` easing block (~345–370): add `--ease-smooth` fallback, point six legacy names at it, add three exit durations; add the `@supports linear()` block right after `:root` closes (~385).
- Keyframes: `scale-spring` → `0%{opacity:0;transform:scale(.96)} 100%{opacity:1;transform:none}`; `bounce-in` → `0%{opacity:0;transform:scale(.9)} 100%{opacity:1;transform:none}`; `scale-out` ends `scale(.96)`; `toast-out` only `translateX(110%)` + opacity (drop height/padding/margin collapse — toastify collapses). Add `dialog-in` (opacity 0 + scale(.96) → none), `dialog-out` (reverse), `shake-color` (same `rgb(239 68 68)` colour + border-color, no transform), `attention-still` (`from,to{opacity:1}`).
- Classes: `.animate-scale-out` `var(--duration-exit)`; `.animate-bounce-in` `var(--duration-moderate) var(--ease-smooth)`; `.animate-fade-in-{up,down,left,right}` `0.6s` → `var(--duration-moderate)`; add `.animate-dialog-in{animation:dialog-in var(--duration-moderate) var(--ease-smooth) both}`, `.animate-dialog-out{animation:dialog-out var(--duration-exit-moderate) var(--ease-accelerate) both}`; `.animate-toast-out` `var(--duration-exit-moderate)`; `.ripple` `0.6s` → `var(--duration-moderate)`.
- Loop caps (iteration count in shorthand): float ×1, float-sm ×2, float-lg ×1, bounce-slow ×2, heartbeat ×3, pulse-scale ×3, ping ×5, gradient + `.after\:animate-gradient::after` ×1, `.fab-hint::after` ×2, `.ai-ring-active::before/::after` iteration 2. Add `.animate-ping-loader{animation:ping 1s var(--ease-standard) infinite}`. Infinite stays: spin, spin-slow, spin-reverse, `.spinner`, pulse, shimmer/`.skeleton`, `.loader-dots`, `.loader-bars`, `.ai-ring`/`.ai-typing`, progress-indeterminate, svc-next-check.
- Add `.delay-250{animation-delay:250ms}`.
- Transition lists (~2095–2214): wherever `transform` appears also list `translate`, `scale`, `rotate` with same duration/easing (`.transition-smooth`, `-spring`, `-bounce`, `-snap`, `-lazy`, `-transform-spring`, `-scale-spring`, `.hover-*`, `.scale-hover`, `.card-tilt`). Rewrite `.transition-button`. Add `.transition-overlay{transition-property:translate,transform,opacity;transition-duration:var(--duration-moderate);transition-timing-function:var(--ease-smooth)}` + `.transition-overlay[data-state="closed"]{transition-duration:var(--duration-exit-moderate);transition-timing-function:var(--ease-accelerate)}`.
- Hover: delete `.hover-press:hover`; `.hover-press:active` → `scale(.98)`; `.hover-lift-lg:hover` → `translateY(-3px)`; `.scale-hover` stays.
- Skeleton → `@layer components`, radius `var(--radius-micro)`.
- Add `@utility hit-area`; `:root{--toastify-toast-bd-radius:var(--radius-surface)}`.
- Delete `html[data-transparency="off"] #root`.
- Reduced motion (WU-3): delete blocks at ~1531 (row-enter), ~1883 (fab), ~1979 (ai-ring); delete inner `@media` ~1914 inside `@layer base` but keep the rule. Append ONE unlayered block at file end:
  1. one-shot entrances (fade-in, slide-*, scale-in, scale-in-center, scale-spring, enter-*, bounce-in, fade-in-*, page-enter, toast-in-*, dialog-in, `[data-row-enter]`) → `animation-name:fade-in; animation-duration:var(--duration-fast); animation-delay:0ms`.
  2. exits (fade-out, scale-out, page-exit, toast-out, dialog-out) → `animation-name:fade-out; animation-duration:var(--duration-exit-fast)`.
  3. loops (float*, bounce-slow, heartbeat, pulse-scale, ping, gradient + `::after`, shimmer, `.skeleton`, `.fab-hint::after`) → `animation:none`; `.ripple` → `display:none`; `.ai-ring` pseudo → `animation-play-state:paused`.
  4. `.animate-shake` → `animation-name:shake-color`; `.animate-shake-h`, `.animate-wobble`, `.animate-headshake` → `animation-name:attention-still`.
  5. `.hover-lift*:hover/:active`, `.hover-press:active`, `.scale-hover:hover/:active`, `.card-tilt` → `transform:none`; `[class*="hover:scale-"]:hover`, `[class*="active:scale-"]:active` → `scale:none`; `[class*="hover:rotate-"]:hover` → `rotate:none`. No `translate` reset (breaks `-translate-x-1/2`).
  6. transition classes (smooth, spring, bounce, snap, lazy, transform-spring, scale-spring, button, overlay, hover-*, scale-hover) + `.fab-icon-box`, `.fab-label` → `transition-property: opacity, color, background-color, border-color, box-shadow`.
  7. `html[data-server-locked] :where([data-server-inert]){transition:none}` (moved).

### `src/assets/styles/pre-set-styles.ts` (WU-1, 2, 4, 5, 7)
- Header comment: replace `cubic-bezier` lines with token names.
- New exports listed in §2 (JSDoc: exit ms must equal CSS tokens).
- `staggerDelay` steps `["delay-0","delay-50","delay-100","delay-150","delay-200","delay-250","delay-300"]`; `ANIM_DELAY_400…1000` `@deprecated`.
- WU-4: `DELAY_1` → `"transition-all duration-(--duration-normal) ease-(--ease-decelerate) delay-75"`; `DELAY_3` → `"transition-all duration-(--duration-moderate) ease-(--ease-decelerate) delay-150"`; `TEXT_FIELD` `duration-300` → `duration-(--duration-normal) ease-(--ease-standard)`.
- WU-5: `TEXT_FIELD` → `rounded-control`; `DEFAULT_BUTTON_TRANSITION` → `"border border-transparent rounded-control enabled:active:scale-[0.98] hover:shadow-lg transition-button"`; `ICON_TILE` → `rounded-control`; `STATUS_*` → `rounded-micro`; `ALERT_*`, `CARD_*`, `ERROR/SUCCESS/WARNING/INFO_MESSAGE` → `rounded-surface`; `DANGER_RADIO` → `rounded-control`.
- WU-7: `BTN_MOTION = "enabled:active:scale-[0.98]"`; `BTN_LINK` drop `enabled:hover:translate-y-0 enabled:hover:scale-100`.
- Fix JSDoc of `ANIMATE_SCALE_SPRING`, `ANIMATE_BOUNCE_IN`, `TRANSITION_BOUNCE`, `HOVER_PRESS`, `ANIMATE_FADE_IN_*`. Keep every export name.

### `src/hooks/usePresence.ts` (new, WU-9)
`const [prevOpen,setPrevOpen]=useState(open); const [exiting,setExiting]=useState(false); if (prevOpen!==open){ setPrevOpen(open); setExiting(!open); } useEffect(()=>{ if(!exiting) return; const t=setTimeout(()=>setExiting(false), exitMs+50); return ()=>clearTimeout(t); },[exiting,exitMs]);` `onAnimationEnd`: if `exiting && e.target===e.currentTarget` → `setExiting(false)`. Return `{ mounted: open||exiting, exiting, onAnimationEnd }`. Imports `react` only. If compiler lint flags set-state-in-render: fallback = `key` the overlay on an open counter; do not move state into an effect.

### `src/components/ui/Modal.tsx` (WU-6, 8, 9)
`usePresence(open, OVERLAY_EXIT_MS)`; `if (!presence.mounted) return null` replaces line ~178. Overlay: `bg-black/50 backdrop-blur-sm`, `exiting ? ANIMATE_FADE_OUT : ANIMATE_FADE_IN`, `inert={presence.exiting}`, `data-state`, `pointer-events-none` while exiting, `onClick` no-op while exiting. Panel: `exiting ? ANIMATE_DIALOG_OUT : ANIMATE_DIALOG_IN`, `onAnimationEnd`, radius `size==="full" ? "rounded-none" : "rounded-overlay"` (remove `rounded-none` from `SIZES.full`). Delete `#root` lines (~168–169, 174) + "Blur strategy" doc. Close button (~182): `relative hit-area rounded-control`. Keep both `open`-keyed effects, focus logic, `data-lock-exempt`.

### `src/components/ui/Dropdown.tsx`, `Popover.tsx` (WU-6, 10)
`usePresence(open, POPOVER_EXIT_MS)`; `exiting ? ANIMATE_SCALE_OUT : ANIMATE_SCALE_IN`, `inert`, `pointer-events-none`, `onAnimationEnd`. Dropdown panel `rounded-surface p-1` (replaces `rounded-xl py-2` + redundant `TRANSITION_SNAP`), items `rounded-control-lg px-3`, shortcut kbd keeps `rounded`, divider `my-1`. Popover panel `rounded-surface`.

### `src/components/forms/Select.tsx` (WU-5, 7, 10)
`SZ`: sm `rounded-control` item `px-2`; md `rounded-control` item `px-2` (P7); lg `rounded-control-lg` item `px-3`. List `rounded-surface p-1`, items `rounded-control-lg`, group header `px-2`. Label `mb-1.5` → `mb-stack-sm`; error `mt-2` → `mt-stack-xs`. Presence for portal and absolute paths; `ANIMATE_SCALE_IN/OUT` + `inert` while exiting. Chevron `TRANSITION_COLORS` → `TRANSITION_SMOOTH`.

### `src/components/ui/Drawer.tsx` (WU-6, 8, 10)
`TRANSITION_BOUNCE` → `transition-overlay`; `data-state={open?"open":"closed"}`, `inert={!open}`. Exposed-edge radius: left `rounded-r-overlay`, right `rounded-l-overlay`, top `rounded-b-overlay`, bottom `rounded-t-overlay`, full none. Close button `relative hit-area rounded-control`.

### `src/components/ui/ToastContainerChunk.tsx` (WU-10)
Module-level `const AUMOVIO_TOAST = cssTransition({ enter: ANIMATE_TOAST_IN_RIGHT, exit: ANIMATE_TOAST_OUT, collapseDuration: 250 })`; `transition={AUMOVIO_TOAST}`.

### `src/components/shared/HelpAssistant/HelpAssistantPanel.tsx` (WU-6, 8, 9)
Delete `#root` lines (~83–84, 93); overlay `backdrop-blur-sm`; panel `rounded-t-overlay sm:rounded-overlay`; close `relative hit-area rounded-control`. Update `#root` comments here, `HelpAssistant.tsx:142`, `useHelpAssistant.ts:253`. No exit animation.

### `src/components/ui/Button.tsx` (WU-5, 7)
`SIZES`: xs `px-3 py-1 text-xs rounded-micro`; sm `px-3 py-2 text-xs rounded-control pointer-coarse:min-h-touch`; md `px-4 py-2 text-sm rounded-control pointer-coarse:min-h-touch`; lg `px-5 py-3 text-base rounded-control-lg`; xl `px-8 py-4 text-base rounded-control-lg`. `BASE` `gap-2` → `gap-inline-sm`. Ripple untouched.

### `src/components/forms/Toggle.tsx` (WU-7, P9)
`SIZES` gain `inset`: sm `mx-0.5`, md `mx-1`, lg `mx-1`; thumb uses `sz.inset`.

### `src/components/ui/Tabs.tsx` (WU-5, P7)
Remove `rounded` from shared focus line (~92). pill: nav `rounded-surface`, items `rounded-control-lg`; boxed nav `rounded-control`; vertical items `rounded-control`; underline items `rounded-t-micro`.

### Other core files (WU-5/6)
Default mapping: `rounded-md`→`rounded-micro`; `rounded-lg`→`rounded-control`; `rounded-xl`→`rounded-surface` (containers) or `rounded-control`/`-control-lg` (form fields); `rounded-2xl`→`rounded-overlay` (dialogs) else `rounded-surface`. Plain `rounded` and `rounded-full` stay.
- WU-5: `forms/Input.tsx` (sm/md control, lg control-lg; `TOGGLE_CLS` `rounded-micro hit-area`; label `mb-stack-sm`); `Textarea`, `NumberInput`, `PhoneInput` → control; `FloatingLabel` → control-lg; `SearchInput` (input + ai-ring wrapper control, suggestions surface, clear `relative hit-area rounded-micro`); `Timepicker` (trigger sm/md control, lg control-lg, panel surface, label `mb-stack-sm`); `Checkbox` card variant surface; `Radio` segmented control, card surface, group label `mb-stack-sm`; `FileInput` (`file:rounded-control`, dropzone surface, list items control, labels `mb-stack-sm`); `Range` label row `mb-stack-sm`; `ui/ButtonGroup` control; `ui/Card` surface; `ui/Skeleton` (`base = SKELETON_SURFACE`; text micro; card surface; image control; circle full).
- WU-6: Accordion, Alert (+ dismiss `relative hit-area`), Avatar, Badge, Breadcrumb, Carousel, ChatBubble, Clipboard, ColorPicker, Datepicker (panel surface; nav/day cells control; nav `relative hit-area`), Gallery, Jumbotron, ListGroup, Pagination (buttons control, list surface), SearchBar, SpeedDial, Table, ThemeToggle, Tooltip (micro), VersionBadge, `typography/Blockquote`, `layout/*`, `feedback/*`.
- Allowlist (unchanged): `ui/DeviceMockup.tsx`, `ui/typography/Image.tsx`, `ui/QRCode.tsx`.

### `src/components/ui/Spinner.tsx` (WU-2)
Line ~61 `animate-ping` → `ANIMATE_PING_LOADER`.

### Hardcoded durations (WU-4) — 36 total
Map 150→`duration-(--duration-fast)`, 200→fast, 300→`duration-(--duration-normal)`, 500→`duration-(--duration-moderate)`; adjacent `ease-in-out`/`ease-out` → `ease-(--ease-standard)`. Files: pre-set-styles 3, ErrorFallback 1, Timepicker 1, AppShell 2 (57, 71), Footer 1, Navbar 2, Sidebar 1 (+ease), StatusFilterPills 1, Breadcrumb 3, Carousel 3 (+ease), Clipboard 1, Datepicker 8, SearchBar 1, VersionBadge 1, ChangePassword.view 2, Login.page 1, Login.view 1, DateJourneyPanel 3. `views/coming-soon/ComingSoon.tsx:271` `"width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)"` → `` `width var(--duration-moderate) var(--ease-smooth)` ``; lines 439/445/451/462 `ANIM_DELAY_400`/`500` → `ANIM_DELAY_250`/`ANIM_DELAY_300`.

### P8 — drop `mr-1.5` on icons inside `<Button>` (WU-7), 15 sites / 12 files (confirm parent is `<Button`)
`datapurge/components/BackupPanel.tsx:84`; `PurgeScopeSelector.tsx:82,115`; `RestorePanel.tsx:80`; `logsmanagement/LogsManagement.view.tsx:128`; `components/SystemLogsTab.tsx:176`; `FrontendVitalsTab.tsx:124`; `adminmanagement/components/RevokeAdminModal.tsx:205,209`; `logsmanagement/components/AuditLogsPageTab.tsx:131`; `RequestLogsModal.tsx:357`; `integrity/components/IntegrityTablePanel.tsx:79`; `support/changelog/Changelog.view.tsx:48`; `components/ReleaseControl.tsx:78,84`.

### `PAGE_GUTTER` (WU-7)
`p-6` → `` `${PAGE_GUTTER} py-6` `` in DataPurge.view:62, AdminManagement.view:308, LogsManagement.view:117, IntegrityCenter.view:28. `p-4 md:p-6` → `${PAGE_GUTTER} py-4 md:py-6` in Changelog.view:42, ChangelogFallback:9, DevDocs.view:101, `shared/systemMap/SystemMapView.tsx:84`. DocShell.tsx:140 literal → constant. `px-4` → constant in Help.page.tsx, Footer.tsx:16; `px-6` → constant in Home.page.tsx.

### Tests
New: `test/unit/styles/{designTokens,motionCss,reducedMotionCss,noHardcodedMotion,radiusTokens,spacingTokens}.test.ts`, `test/unit/hooks/usePresence.test.tsx`, `test/unit/components/{modal.exit,overlays.exit,toggle,hitArea,toastTransition}.test.tsx`, `e2e/fixtures/motion-harness.{html,tsx}`, `e2e/motion.spec.ts`. Modified: `modal.extra.test.tsx` (20–41), `modal.focus.test.tsx:119`, `select.test.tsx:104`, `button.test.tsx` (additions), `helpAssistantRouteGating.test.tsx:129` (assert no element has `blur-sm`).

## 4. Work units (strict order, nothing parallel)

0. **WU-0 Proofs.** Harness `e2e/fixtures/motion-harness.{html,tsx}` (like `button-harness`) mounting real Drawer, Toggle sm/md/lg, Button sm/md/xl, Skeleton circle, Modal, Dropdown, Select, Popover. `e2e/motion.spec.ts`, each check `test.fail()`: P12a Drawer `transitionProperty` includes `translate` and `getAnimations().length>0` after open; P12b Toggle thumb running transition; P12c Button `:active` scale animated; P6 circle skeleton computed radius ≥50%; P9 sm thumb equal gaps; P10 touch emulation `elementFromPoint` 20 px from Modal close centre hits the button; overlay exit: dialog still in DOM with `inert` after close, gone within 400 ms; reduced motion `emulateMedia({reducedMotion:"reduce"})` → `animationName === "fade-in"`. App unchanged → suite green with expected failures.
1. **WU-1 Tokens** (+ `designTokens.test.ts`).
2. **WU-2 Animation CSS** (+ `motionCss.test.ts`; unmark P6, P12a–c).
3. **WU-3 Reduced motion** (+ `reducedMotionCss.test.ts`; unmark reduced-motion e2e).
4. **WU-4 Hardcoded motion** (+ `noHardcodedMotion.test.ts`).
5. **WU-5 Radius A** (pre-set-styles P7, forms/*, Button, ButtonGroup, Card, Tabs, Skeleton; `radiusTokens.test.ts` scoped).
6. **WU-6 Radius B** (rest of ui/layout/feedback, overlay radii; widen test).
7. **WU-7 Buttons + spacing** (BTN_MOTION, Button sizes/gap/coarse min-h, Toggle P9, label/error spacing, P8, PAGE_GUTTER; `toggle`, `button`, `spacingTokens` tests; unmark P9).
8. **WU-8 Hit areas** (Modal/Drawer/HelpAssistant close, Alert dismiss, Input toggle, SearchInput clear, Datepicker nav, Pagination, Gallery lightbox close, ProfileModal close — verify each is `<button>`; `hitArea.test.tsx`; unmark P10).
9. **WU-9 Presence + Modal + P11** (`usePresence` + test, Modal exit, P11; rewrite `modal.extra` 20–41, `modal.focus:119`, add `modal.exit`; unmark Modal exit).
10. **WU-10 Other overlays + toasts** (Dropdown, Popover, Select presence; Drawer `transition-overlay`/`inert`/`data-state`; toast `cssTransition`; `select.test:104`; `overlays.exit`, `toastTransition`; no `.fail` left).
11. **WU-11 Docs** (Frontend/Claude.md §2 radius + spacing tokens, §11.1 drop `mr-1.5`, §12.1–12.15 per motion changes incl. new "Reduced-motion contract" and "Overlay presence", §9 add `usePresence`).
12. **WU-12 (owner-gated)** feature/shared/views radius (~174 sites) + `systemMapView.i18n.test.tsx:103`, `serviceUnavailable.recovery.test.tsx:136`.

## 5. Risks
- Lifecycle relies on `animationend`: never `animation:none` / `animation-name:none` on toast, dialog, scale-out, page-exit, shake classes under reduced motion.
- P12 fix makes previously-dead motion visible (Card image `hover:scale-105`, Rating/ColorPicker `hover:scale-110`, Logo `hover:rotate-6`, Breadcrumb `translate-y-1`, Select chevron). Intended.
- WU-1 alone removes all overshoot (35 rules) before keyframe fixes.
- Cascade: `hit-area` must be `@utility`; `.skeleton` in `@layer components`; reduced-motion block unlayered and last; existing unlayered `.animate-*`, `.delay-*`, `.transition-opacity/shadow` keep overriding Tailwind same-name classes. Never pair `duration-(--x)` utility with `TRANSITION_*` constants on one element.
- jsdom ignores `inert`: overlay `onClick` must check `exiting`; "removed after close" tests must `await waitFor`.
- 5 conditionally mounted modals get no exit (parent unmounts): `SidebarHeader.tsx:197,200`, `Navbar.tsx:510,513`, `AppShell.tsx:84`. Don't change callers.
- Button `overflow:hidden` → no `hit-area` on Button.
- `hit-area` callers must be positioned; must fit inside overflow-hidden padding (Modal `px-6`, Drawer `px-5` OK).
- Drawer `inert` when closed (a11y fix); re-run `serverLockDom*` tests.
- Interim radius inconsistency until WU-12.
- Verify Lightning CSS keeps `linear()` inside `@supports` after `bun run build` (`grep -l "linear(" out/_next/static/css/*.css`).

## 6. Verification (from `Frontend/`)
Every WU: `bun run typecheck && bun run lint && bun run test` green. Per-WU checks as listed in §4 (style tests parse `index.css`; e2e `bunx playwright test e2e/motion.spec.ts`; WU-5/6 also `bunx playwright test e2e/button-contrast.spec.ts e2e/focus-contrast.spec.ts`; WU-10 also `bun run build` + `linear(` grep). WU-11: `grep -n "cubic-bezier\|ease-bounce\|mr-1.5" Claude.md` only alias rows.

Manual owner check (step 5): `bun run dev` → http://localhost:5173/en/: Modal open/close + Escape; Drawer slide; Select + Dropdown close; a toast; Toggle sm; macOS Reduce motion on; Chrome touch emulation for hit areas.

## 7. Out of scope
WU-12 until owner approves; exit animation for HelpAssistantPanel, Gallery lightbox, 5 conditionally mounted modals; inline decorative loops in `views/errors/ClientErrorResponses.tsx`, `views/errors/art/space.tsx`, `views/coming-soon/ComingSoon.tsx` (`cs-*`), `layout/LoadingScreen.tsx` (5 s cap follow-up); `systemMap.css` timings; Navbar/Breadcrumb gutter alignment; Button xs touch size; Rating/ColorPicker hover scale; squircles; compact density; any colour; Drawer focus trap; toast position/theme.
