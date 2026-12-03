# V2: semantic TEXT contrast (WCAG 2.2 SC 1.4.3)

**Execution status (2026-12-02):** Implemented and validated locally. Common semantic foregrounds and
grade-specific pill foregrounds are solved per palette/theme. Focused unit tests passed 173/173, the
browser palette/theme matrix passed 80/80, and build, typecheck, changed-file ESLint, and diff checks passed.

Normal text must reach ≥ 4.5:1. Large text must reach ≥ 3:1. "Large" means ≥ 18.66px bold, and
`font-aumovio-bold` is weight 700.

This design comes from `senior-uiux-designer` (2026-11-30). It was read-only, and its ratios are
hand-calculated: WCAG luminance with sRGB compositing, accurate to about ±0.05. The unit test (E10) is
the authority. If the test disagrees with a number here, the test wins: adjust the shade and record why.

**Sequencing:** the executor waits until the B1 units have merged. V2 touches files that B1 also changes:
forms, Callout, LiveDemoPanel, StatCard, HelpFormula and ClientErrorResponses.

## 1. Root cause

`success`, `warn` and `danger` are fixed hex scales. They are never palette-shifted, and there is no
solved TEXT token for them. Each call site picks a raw shade (300–700), usually the `-400` anchor, and puts
it on a tint of its own hue.

- **Light:** the tint darkens the background while the shade stays mid-tone, so contrast is too low.
- **Dark:** `danger-400/500/600` are too dark for dark surfaces.
- Many pills have no `dark:` variant, so one shade has to serve both themes. No single shade can.

| Family | Light | Dark |
|---|---|---|
| success-400 `#32cb70` | fails (2.12 on white) | passes on brand surfaces |
| warn-400 `#ffd600` | fails (1.41 on white) | passes |
| danger-400 `#d82822` | fails on tinted surfaces (3.04 on its /15 tint over the worst light surface) | fails (2.73 bare on `#2a2d44`, 3.38 on the brand card) |

Shared form errors (`text-danger-400` in Input, Select and the other form controls) fail on tinted light
palettes (4.02) and in dark mode (3.38). That covers every form. `dark:text-danger-300` on a danger tint
also fails: 4.21 at /20.

Reference luminance bounds:

| Surface | Relative luminance |
|---|---|
| white | 1.0 |
| worst light surface `#e0e0eb` | 0.7517 |
| brand dark worst `#2a2d44` | 0.0279 |
| brand dark card `#1a1d2c` | 0.0128 |
| the-divine dark worst `#533726` | 0.0471 |
| code panel `#0d1117` | 0.0055 |

## 2. Tokens: `--success-foreground`, `--warn-foreground`, `--danger-foreground`

**Name check:**
- None of these names exist yet.
- Do not merge them with `--status-*-text`, which belongs to a separate system (Alert/Badge/Banner,
  palette hue-shifted).
- Do not merge them with `--*-icon` (that is V1, 3:1).

**Contract.** Each token is ≥ 4.6:1 (4.5 plus headroom, the same as `BTN_TARGET_TEXT`) against both:
- the family's worst tint at alpha 0.20, composited over `computeSurfaceForContrast`; and
- the bare surface.

The worst-tint anchor depends on the theme:
- **Light** uses `-600`, the darkest fill in use.
- **Dark** uses `-300`, the brightest fill in use.

Between them these two anchors cover every `/5`–`/20` fill and the solid `-100` backgrounds.

| Token | Light (static) | Dark (static, solved upward at runtime) |
|---|---|---|
| `--success-foreground` | success-800 `#12512d` | success-300 `#56d38a` |
| `--warn-foreground` | warn-800 `#665600` | warn-300 `#ffdd33` |
| `--danger-foreground` | danger-700 `#781615` | danger-200 `#eaabb6` |

**Light worst case** (vs the -600 /20 fill over `#e0e0eb`):

| Token | Worst fill | Bare `#e0e0eb` | White |
|---|---|---|---|
| success-800 | 5.80 | 7.16 | 9.38 |
| warn-800 | 4.74 (least headroom) | 5.54 | 7.25 |
| danger-700 | 5.95 | 8.33 | 10.9 |

- Rejected alternatives:
  - success-700: 4.18 on the worst fill.
  - danger-600: 4.55, below the 4.6 target.
  - warn-700: 3.42 on the bare surface.
- The static values are enough in light mode, so the solver is a no-op there.

**Dark:**

| Background | success | warn | danger |
|---|---|---|---|
| Brand worst `#2a2d44`, -300/20 fill | 4.71 | 5.99 | 5.25 |
| the-divine worst, static value | 4.00 (fails) | 4.91 (passes) | 4.28 (fails) |
| the-divine worst, solver value | ≈ `#7edda5`, 4.61 | static kept | ≈ `#edb6bf`, 4.68 |

**Dark needs the runtime solver.**

**Solver.** Add it in `personalize.palettes.ts` after `computeSemanticIcons`, and call it from
`applyPaletteVars` after the icon loop:

```ts
export const SEMANTIC_TEXT_TARGET = 4.6; // 4.5 + headroom (= BTN_TARGET_TEXT)
export const SEMANTIC_TEXT_ALPHA = 0.2;  // deepest text-bearing tint in use
export const SEMANTIC_TEXT_ANCHORS = {
    success: { fillLight: "#228e4e", fillDark: "#56d38a", light: "#12512d", dark: "#56d38a" },
    warn:    { fillLight: "#b39600", fillDark: "#ffdd33", light: "#665600", dark: "#ffdd33" },
    danger:  { fillLight: "#981c1a", fillDark: "#e27a82", light: "#781615", dark: "#eaabb6" },
} as const;
export function computeSemanticForegrounds(colors: PaletteColors, isDark: boolean, paletteId: string | null = null): Record<SemanticIconFamily, string> {
    const surface = computeSurfaceForContrast(colors, isDark, paletteId);
    const out = {} as Record<SemanticIconFamily, string>;
    for (const fam of Object.keys(SEMANTIC_TEXT_ANCHORS) as SemanticIconFamily[]) {
        const s = SEMANTIC_TEXT_ANCHORS[fam];
        const fill = mix(surface, isDark ? s.fillDark : s.fillLight, SEMANTIC_TEXT_ALPHA);
        const start = isDark ? s.dark : s.light;
        out[fam] = getContrastRatio(start, fill) >= SEMANTIC_TEXT_TARGET ? start
            : isDark ? lightenToContrast(start, fill, SEMANTIC_TEXT_TARGET) : darkenToContrast(start, fill, SEMANTIC_TEXT_TARGET);
    }
    return out;
}
// applyPaletteVars: for (fam) root.style.setProperty(`--${fam}-foreground`, fg[fam]);
// clearPaletteVars: add "--success-foreground", "--warn-foreground", "--danger-foreground"
```

The fill is always the harder background: darker than the surface in light mode, brighter in dark. So
passing against the fill also guarantees the bare surface. The tests assert both.

## 3. Executor steps

- **E1 `src/assets/styles/index.css`:**
  - Add the light statics in `:root` and the dark statics in the dark block, next to `--*-icon`.
  - Comment: "≥ 4.6:1 TEXT on own -600/20 (light) / -300/20 (dark) tint, worst surface".
- **E2 `personalize.palettes.ts`:** add the solver, the `applyPaletteVars` call and the
  `clearPaletteVars` entries.
- **E3 shared map.** Extend `ICON_TILE_TONE` in `pre-set-styles.ts` with a `text` key on every entry, so one
  map gives fill, glyph and text per family:

  | Family | `text` value |
  |---|---|
  | orange | `text-(--accent-foreground)` |
  | purple | `text-(--secondary-foreground)` |
  | blue / turquoise / yellow | `text-(--{fam}-foreground)` |
  | success / warn / danger | `text-(--{fam}-foreground)` |
  | grey | `text-grey-600 dark:text-grey-300` |

  Do not add a second map.
- **E4 constants in `pre-set-styles.ts`.** Replace the whole light+dark pair with one token at each of:
  - `WARNING_COLOR_TEXT`
  - `STATUS_TEXT_COLORS`
  - `HEALTH_STATUS_COLORS`
  - `ALERT_ERROR`, `ALERT_SUCCESS`, `ALERT_WARNING`
  - `INPUT_ERROR` (also set `placeholder:text-(--danger-foreground)`, with no `/70` opacity)
  - `ERROR_MESSAGE`, `SUCCESS_MESSAGE`, `WARNING_MESSAGE`
  - `DANGER_RADIO` (use `peer-checked:text-(--danger-foreground)`)

  Do not touch the button constants (`DANGER_BUTTON`, `WARNING_BUTTON`, `BTN_*`). They go to the button
  owner (risk 3).
- **E5 `src/features/systemadmin/metrics/metricsStyles.ts`:**
  - Every `get*Style` keeps its graded `bg-X-NNN/15|/20`. The text part becomes the family token, e.g.
    `"bg-warn-600/20 text-(--warn-foreground)"`.
  - Re-key `_BADGE_MAP` by the `bg-` class.
  - `iconCls` maps the family to `text-(--{fam}-icon)`.
  - Use literal strings only (Tailwind JIT).
- **E6 same swap rule at every TEXT site in the inventory (§4):**
  - `text-{fam}-*` / `dark:text-{fam}-*` → `text-(--{fam}-foreground)`.
  - `hover:text-danger-*` on text → `hover:text-(--danger-foreground)`.
  - Opacity text variants become the plain token.
  - Mark decorative arrows `aria-hidden`.
  - Copy the status-code maps in AuditLogTable, ArchiveReaderTab, SystemLogsTab, AlertHistoryTab and
    FrontendVitalsTab exactly as in E5.
- **E7 exception: always-dark panels** (code previews, `bg-[#0d1117]`). These keep literal dark-theme shades.
  The tokens would flip to dark ink in light mode there.
  - `LiveDemoPanel.tsx:102-105` → `text-danger-300` (6.6:1).
  - Keep `:99`, `:101`, `:106` and `:138` as they are.
- **E8 `StatCard.tsx:21,23`:** use `ICON_TILE_TONE.purple` / `.blue` (icon + badge) plus the existing
  `border-*-400/20`. These are glyphs under 1.4.11, and they were raw palette-shifted colours that no check
  covered.
- **E9 Frontend CLAUDE.md §2:**
  - Document common and grade-specific semantic foreground tokens.
  - Add the rule: semantic text uses `text-(--{fam}-foreground)`; grade-preserving pills use
    `text-(--{fam}-foreground-{shade})`. Avoid raw semantic text shades and icon tokens for text.
    Always-dark panels use literal dark shades.
  - Point the section at `ICON_TILE_TONE.*.text` for tile labels.
- **E10 tests:**
  - New `test/unit/lib/semantic-text-contrast.test.ts`, covering PALETTES × {light, dark} × alpha
    {0.05, 0.10, 0.15, 0.20} × fill anchors {300, 400, 500, 600}. Assert:
    - fg vs composite ≥ 4.6 and fg vs bare surface ≥ 4.6.
    - The solver never lowers contrast compared with its static start.
    - Brand-palette solver output equals the `index.css` statics.
    - A sampled custom-palette sweep passes: `generateCustomColors` over 12 hues × 3 lightness values.
  - New `e2e/semantic-text-contrast.spec.ts`, reusing `button-harness` with `?mode=text`. Per family it
    renders:
    - a pill at /15 and at /20
    - the `ALERT_*` and `*_MESSAGE` constants
    - an `Input` error `<p>`
    - a `getLatencyStyle` pill imported from production
  - The spec measures text against a sampled composited background pixel (≥ 4.6), using padding rather
    than glyph-covered pixels for the sample.
- **E11 guard test:** grep `src/**/*.tsx` for `text-(success|warn|danger)-\d{3}` outside an allow-list (V1
  glyph sites, always-dark panels) and fail on any new raw usage.

## 4. Inventory (TEXT only)

Line numbers are from `f9c707d`. Locate each site by content, not by line number.

**A. `pre-set-styles.ts`:**
- `:70` `WARNING_COLOR_TEXT`
- `:250-252` `STATUS_TEXT_COLORS`
- `:292-294` `HEALTH_STATUS_COLORS`
- `:301-303` `ALERT_*`. Measured: danger on danger-100 3.54; success-400 on success-100 1.56; dark danger
  2.53.
- `:318` `INPUT_ERROR` (the placeholder counts as text)
- `:319-321` `*_MESSAGE`
- `:337` `DANGER_RADIO`

**B. Forms (`text-danger-400`):**
- Checkbox:79, FileInput:114, FloatingLabel:51,53
- Input:57,94, NumberInput:96, PhoneInput:79
- Radio:92, Select:245, Textarea:57,81,83
- Timepicker:165, Datepicker:127,208

**C. Layout:**
- Navbar:319,437 (`text-danger-500 dark:text-danger-400`; 2.7 in dark)
- Sidebar:83-85, 92-94, 101-103 (`GROUP_COLOR_MAP`), Sidebar:198
- SidebarHeader:166
- Dropdown:81

**D. Shared/UI:**
- Callout:23-25, Link:19 (danger variant)
- ErrorFallback:27 (LARGE), 56
- EmailFailureModal:76
- ExcelStepDropzone:174, 191, 199, 200, 207, 217, 256, 259, 262
- StepUploadComplete:44-46, 75 (check whether each is an icon or text)
- VerifyStatusSummary:29, 32
- NodeDetails:18, 22, 24

**E. Home:**
- CybersecuritySection:57
- DefenseLayerCard:30 (check whether text)
- LiveDemoPanel:159 (verdict; light success 2.0, dark danger 2.6)
- LiveDemoPanel:102-105: E7 exception

**F. Reference pages:**
- GettingStarted:301, 487
- HelpFormula:27, 28, 154, 155, 206, 207

**G. System admin:**
- AdminManagement:317, RevokeAdminModal:84, 92, BackupPanel:291
- PurgeStepperModal:179, 251, 252, 286, RestorePanel:127, 258
- ArchiveReaderTab:31-34, 39-42, 97, 154, 214
- AuditLogTable:28-31, 42-45, 56-60, 64-68, 155
- AuditStatsRow:28, 38, 43
- DeleteLoggingTab:110, 115, 116, 118 (decorative arrow → `aria-hidden`)
- DependenciesTab:119
- FrontendVitalsTab:23-25, 99-101, 132, 144
- OverviewPageTab:154, 155, 165, plus 81, 99, 108, 127, 131. The second group is `valueCls`/`textCls`,
  LARGE text at 19px bold. It still fails even 3:1 in light mode: success 1.6, warn 1.4.
- RequestLogsModal:66, SystemLogsTab:41-47, TrafficChartsSection:140
- AlertHistoryTab:41-43, 126, AlertsTab:48
- HealthTab:30, 60, 64, 68, 88
- NotificationStatusPanel:64, 114, RedMetricsTab:38
- SystemTab:34, 62, 78 (LARGE), 91, 95, 106, 110 (LARGE), 126, 149, 156 (LARGE)
- `metricsStyles.ts:67-206`: every `get*Style`

**H. `views/errors/ClientErrorResponses.tsx`:**
- `:1065, 1085, 1673, 2346, 2479, 3342, 3353, 4117, 4123`: illustration chips. If they are decorative and
  `aria-hidden`, they are exempt as incidental text. The accessibility owner must confirm.
- `:2957`, `:3275` `accentClass`: code hero, likely LARGE.
- `:3009`: blink text.
- `:3515`: LARGE success-500 countdown, 2.90 in light mode. Fails even 3:1.

## 5. No-regression

- At every switched site, the new foreground moves away from its background:
  - Light: each token is darker than every shade used today.
  - Dark: each token is equal or lighter.
- Contrast never drops. Example: the light danger-600 pill goes from 4.97 to 6.50.
- The only way to regress is a token on an always-dark surface in light mode. E7 excludes those.
- Unchanged:
  - fills, borders
  - `--btn-*` and the `BTN_*` / legacy button constants
  - `--accent-*`, `--*-icon`
  - `--secondary|blue|turquoise|yellow-foreground`
  - `--status-*`

## 6. Risks / sign-offs

1. **Owner (visual):** Resolved — light warn `#665600` and dark danger `#eaabb6` are approved solver
   starting anchors. The solver may adjust them to satisfy the full palette/theme matrix.
2. **Owner (UX):** Resolved — preserve graded pill text using separate grade-specific foreground tokens;
   common semantic text uses the shared family foreground.
3. **Button owner** (separate unit):
   - Legacy `DANGER_BUTTON` / `WARNING_BUTTON` are about 1.3 and 3.54.
   - `BTN_DANGER` dark `text-danger-300` on danger-400/15 is about 4.37. Check whether
     `button-contrast.spec` covers this case.
4. **QA:** `--status-*-text` (Alert, Badge, Banner, ServiceStatusPanel, systemMapTones) is solved against
   `levels[0]` and its own background, not against the worst surface. It needs its own audit.
5. **Accessibility owner:** the illustration chips in §4 H. Either way, `:3515` fails.
6. warn-800 at 4.74 has the least headroom in light mode. The solver still catches surfaces below the bound.
7. `lightenToContrast` caps at L95 in steps of 2. E10 must assert the sampled custom palettes.
