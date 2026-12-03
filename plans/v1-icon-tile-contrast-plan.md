# V1 — semantic icon-tile contrast (WCAG 2.2 SC 1.4.11, rule I2 ≥ 3:1)

Design decision by `senior-uiux-designer` (2026-11-30, read-only). The ratios below are **hand-calculated**
(WCAG relative luminance, sRGB alpha compositing, about ±0.05). The executor must confirm them with
`e2e/button-contrast.spec.ts` and the E7 unit test.

## Root cause

- `success` / `warn` / `danger` are **never palette-shifted**. `applyFamily()` in
  `personalize.palettes.ts:683-687` only rewrites the orange/primary, purple/secondary, blue,
  turquoise and yellow families.
- The glyph is a fixed hex on a tint of its own hue over a palette-shifted surface. Header, accent,
  blue and purple pass because they use solved tokens (`--accent-icon`, `--secondary-foreground`,
  `--blue-foreground`). The semantic families have no such token.

| Tile | Problem |
|---|---|
| success, light | `#32cb70` is L 0.4455, only **2.12:1 on pure white**. On a /10 tint it falls to 1.8–1.96. The shade itself is the problem. |
| warn, light | `#ffd600` is **1.41:1 on white**. Same shade problem. |
| danger, dark | `#d82822` on a dark tinted tile is borderline. In the-divine (card ≈ `#281b14`, /15 fill ≈ `#421d16`) it gives **2.985:1**. not-enough is similar. |

## Fix — tokens `--success-icon`, `--warn-icon`, `--danger-icon`

**Contract:** each token is ≥ 3:1 against its own `-400` tint at alpha ≤ 0.20 over the worst-case surface,
in every palette and both themes. That also guarantees ≥ 3:1 on the bare surface.

| Token | Light (static) | Dark default (solved upward at runtime) |
|---|---|---|
| `--success-icon` | success-700 `#1a703e` | success-400 `#32cb70` |
| `--warn-icon` | warn-700 `#8c7600` | warn-400 `#ffd600` |
| `--danger-icon` | danger-500 `#b82220` | danger-300 `#e27a82` |

**Light worst case.** The worst light surface is bounded by `generateLightElevation` (L ≥ 90%,
S ≤ 22%) at hsl(240,22%,90%) ≈ `#e0e0eb`.

| Token | /10 | /20 |
|---|---|---|
| success-700 | 4.41 | 4.17 |
| warn-700 | 3.35 | 3.29 |
| danger-500 | 4.23 | 3.66 |

danger-400 was rejected for light: it fails at /20 (2.83). **Static values are enough in light.**

**Dark case.** Dark surfaces vary per palette, so dark is solved at runtime.

| Surface | Results |
|---|---|
| Brand worst | success-400 4.84, danger-300 4.36 |
| the-divine card | danger-300 5.16 (was 2.99) |
| Theoretical worst, darkSurface level 4 `#04140f` | success-400 3.06, danger-300 3.04–3.08, warn-400 4.40 |

**Runtime solver** goes in `applyPaletteVars()`, next to `--accent-icon` (after :832), and uses
`surfaceForContrast` (:808):

```ts
const ICON_TILE_TARGET = 3.3;   // 3.0 + headroom (same as BTN_TARGET_BORDER)
const ICON_TILE_ALPHA = 0.20;   // deepest tint in use (warn /20)
const SEMANTIC_ICON = {
  success: { anchor: "#32cb70", light: "#1a703e", dark: "#32cb70" },
  warn:    { anchor: "#ffd600", light: "#8c7600", dark: "#ffd600" },
  danger:  { anchor: "#d82822", light: "#b82220", dark: "#e27a82" },
};
for (const [k, s] of Object.entries(SEMANTIC_ICON)) {
  const fill = mix(surfaceForContrast, s.anchor, ICON_TILE_ALPHA);
  const start = isDark ? s.dark : s.light;
  const icon = getContrastRatio(start, fill) >= ICON_TILE_TARGET ? start
    : isDark ? lightenToContrast(start, fill, ICON_TILE_TARGET) : darkenToContrast(start, fill, ICON_TILE_TARGET);
  root.style.setProperty(`--${k}-icon`, icon);
}
```

The solver starts from the static default and only moves away from the fill, so contrast never drops
below the static value. Extract it as a pure exported function, `computeSemanticIcons(colors, isDark, id)`,
so it can be unit-tested.

## Executor steps

- **E1** `src/assets/styles/index.css`:
  - Add the light values in `:root` (after about :233) and the dark values in the dark block (after
    about :401).
  - Add a comment: "≥ 3:1 on own /10–/20 tint, worst light surface".
- **E2** `personalize.palettes.ts`:
  - Add the solver above.
  - Add the 3 vars to `clearPaletteVars()` (about :1096-1118).
- **E3** Switch the glyph classes only; backgrounds and borders stay.
  - `StatCard.tsx:22` and `AttackDemoCard.tsx:38`: `text-danger-400` → `text-(--danger-icon)`.
  - `Dashboard.view.tsx:49-51`: switch the `GROUP_COLOR` success/danger/warn glyphs, and update the
    comment at :38-42.
  - `logsmanagement/components/OverviewPageTab.tsx:83,101,110`:
    - Add `iconCls(style)` to `metrics/metricsStyles.ts`. It maps `text-{success,warn,danger}-400`
      → `text-(--{x}-icon)`, using literal class strings so Tailwind's JIT picks them up.
    - Use it in those three places.
  - `metrics/components/AlertsTab.tsx:141-142`:
    - The "OK" is **text**, so it needs 4.5:1 and a 3:1 token cannot carry it.
    - Replace it with `<FontAwesomeIcon icon={faCheck} className="text-(--success-icon)" aria-hidden />`.
    - "All clear" stays as the accessible label.
  - `e2e/fixtures/button-harness.tsx:42-44`: point the icon classes at the tokens.
- **E4** (recommended):
  - Export one `ICON_TILE_TONE` map (badge + icon class per family) from
    `assets/styles/pre-set-styles.ts`, next to `ICON_TILE` at about :205.
  - Dashboard, StatCard, AttackDemoCard and the harness import it.
  - Today the spec measures a test-local copy of the colour map, not production.
- **E5** Phase-2 sweep of standalone semantic glyphs on bare surfaces (success-400 is 2.12:1 on white):
  - `ExcelStepDropzone.tsx:183,206,216`
  - `VerifyStatusBadge.tsx:112`
  - `LiveDemoPanel.tsx:156`
  - `DatabaseConnection.view.tsx:213`
  - `GettingStarted.view.tsx:58`
  - `AdminManagement.view.tsx:262`
  - `RevokeAdminModal.tsx:83,163`
  - `BackupPanel.tsx:288`
  - `PurgeReportPanel.tsx:90`
  - `PurgeStepperModal.tsx:249,279`
  - `RestorePanel.tsx:136,251`
  - `DeleteLoggingTab.tsx:107,159`
  - `EmailFailureModal.tsx:127`
- **E6** Frontend CLAUDE.md §2:
  - Add 3 token rows to the contrast-safe token table.
  - Add a rule: "Semantic icons → `text-(--success-icon|--warn-icon|--danger-icon)`, never raw
    `text-*-400`; icon tokens are 3:1 only — never for text."
  - **Fix a doc error:** blue and purple **are** palette-shifted (`applyFamily` at :684-685). Only
    success, danger and warn are fixed.
- **E7** Unit test over `PALETTES` × {light, dark} × alpha {0.10, 0.15, 0.20}: the solved icon is ≥ 3.0
  against `mix(computeSurfaceForContrast(...), anchor, alpha)`.

## No-regression

- No body-text colour changes. The AlertsTab "OK" becomes an icon by design.
- Header, accent, blue and purple tiles and all `--btn-*` tokens are untouched.
- The fills and borders of the semantic tiles are unchanged, so I1 and I3 are unchanged.
- Contrast only goes up. I2 and the spec are not weakened.

## Risks / open

1. The hand-calculated numbers must be confirmed by the spec and E7.
2. warn-700 has the least headroom (3.29 at /20). The solver also runs in light mode, so a future
   surface below L 90 is still caught.
3. warn-700 `#8c7600` reads olive/mustard. **Needs owner sign-off on the look.**
4. Routed as separate unit **V2**:
   - Semantic **text** in pills and alerts fails SC 1.4.3 (4.5:1) in light mode, at about 1.3–2:1.
   - Examples: `ALERT_SUCCESS` / `ALERT_WARNING` at pre-set-styles.ts:283-284, `SUCCESS_MESSAGE` at
     :301, and `text-warn-400` on `bg-warn-400/20` across metricsStyles.ts, AuditLogTable,
     ArchiveReaderTab, FrontendVitalsTab, AlertHistoryTab and SystemLogsTab.
   - Fix with `--{success,warn,danger}-foreground` tokens at 4.5:1.
   - Also route: `StatCard.tsx:21,23` use raw palette-shifted `text-purple-400` / `text-blue-400`
     (never checked) → move to the solved tokens.
