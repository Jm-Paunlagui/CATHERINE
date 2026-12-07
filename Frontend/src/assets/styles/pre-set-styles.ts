/**
 * pre-set-styles.ts
 * ─────────────────
 * Centralised Tailwind class constants following the Aumovio brand guide.
 *
 * COLOR HIERARCHY
 * ───────────────
 * Primary   → orange-400  (#FF4208)   60 %
 * Secondary → purple-400  (#4827AF)   30 %
 * Accents   → blue / turquoise / yellow / grey  10 %
 * Validation → danger / warn / success
 *
 * All colour tokens map to the @theme tokens in index.css so they
 * are available as standard Tailwind utilities (e.g. bg-orange-400).
 *
 * ANIMATION SYSTEM
 * ────────────────
 * All animation/transition constants map directly to the keyframes,
 * utility classes, and CSS custom properties defined in index.css.
 *
 * Easing token reference (CSS vars, use in inline styles or raw CSS):
 *   --ease-standard    colour / opacity changes
 *   --ease-decelerate  entering the screen (ease-out)
 *   --ease-accelerate  leaving the screen (ease-in)
 *   --ease-smooth      critically damped spring (linear() with a cubic-bezier
 *                      fallback); never overshoots. Default for movement.
 *   --ease-snap        instant snap ← dropdowns
 *   Legacy names --ease-spring, --ease-spring-soft, --ease-spring-hard,
 *   --ease-bounce, --ease-bounce-out and --ease-overshoot are aliases of
 *   --ease-smooth (no overshoot anywhere).
 *
 * Duration token reference (CSS vars):
 *   --duration-instant   80ms     micro feedback (ripple)
 *   --duration-fast     150ms     tooltip, snap interactions
 *   --duration-normal   250ms     most UI transitions
 *   --duration-moderate 350ms     modals, drawers, slides
 *   --duration-slow     500ms     page transitions, hero
 *   --duration-lazy     700ms     ambient, decorative motion
 *   --duration-exit-fast      100ms   exits of fast entrances
 *   --duration-exit           175ms   exits of normal entrances (popovers)
 *   --duration-exit-moderate  250ms   exits of moderate entrances (modals)
 */

// ============================================================================
// OVERLAY TIMING / PAGE LAYOUT
// ============================================================================

/** Time (ms) a Modal / Drawer / Sheet stays mounted while it animates out. Must equal `--duration-exit-moderate` in index.css. */
export const OVERLAY_EXIT_MS = 250;

/** Time (ms) a Dropdown / Popover / Select list stays mounted while it animates out. Must equal `--duration-exit` in index.css. */
export const POPOVER_EXIT_MS = 175;

/** Horizontal page gutter shared by every page-level container: 16 / 24 / 32 px at base / sm / lg. */
export const PAGE_GUTTER = "px-4 sm:px-6 lg:px-8";

// ============================================================================
// BACKGROUNDS
// ============================================================================
export const BASE_COLOR_BG = "bg-(--bg-surface) bg-gradient-to-br from-[var(--bg-surface)] to-[var(--bg-surface-2)]";
export const MAIN_FOREGROUND_COLOR_BG = "bg-orange-400";
export const MAIN_STRONG_COLOR_BG = "bg-orange-400 shadow-lg shadow-orange-400/25";
export const MAIN_OVERLAY_COLOR_BG = "bg-[var(--surface-3)]/95 backdrop-blur-sm";
export const MAIN_PULSE_COLOR_BG = "bg-orange-400/15 animate-pulse";
export const GRADIENT_COLOR_BG = "bg-gradient-to-br from-orange-300 via-orange-400 to-purple-400 dark:from-orange-500 dark:via-orange-500 dark:to-purple-500";

// ============================================================================
// TEXT
// ============================================================================
export const TITLE_COLOR_TEXT = "text-(--text-primary) font-aumovio-bold tracking-tight";
export const SUBTITLE_COLOR_TEXT = "text-(--text-primary) font-aumovio";
export const BASE_COLOR_TEXT = "text-(--text-primary) font-normal leading-relaxed";
export const BASE_COLOR_TEXT_LIGHT = "text-white font-normal leading-relaxed drop-shadow-sm";
export const MAIN_COLOR_TEXT = "text-black/80 dark:text-(--text-primary) font-aumovio";
export const MAIN_FOREGROUND_COLOR_TEXT = "text-(--nav-active-text) font-aumovio";
export const MAIN_STRONG_COLOR_TEXT = "text-(--accent-foreground) drop-shadow-sm";
export const MAIN_OVERLAY_COLOR_TEXT = "text-white drop-shadow-md";
// Palette-adaptive gradient clip-text (mirrors Heading.tsx). Both stops are the
// contrast-safe --gradient-text-* tokens (≥3:1 on the content surface in both
// modes), so headings never render the raw un-checked palette anchor.
export const GRADIENT_COLOR_TEXT = "bg-linear-to-r from-(--gradient-text-from) to-(--gradient-text-to) bg-clip-text text-transparent font-aumovio-bold tracking-wide";
export const SECONDARY_COLOR_TEXT = "text-white font-aumovio drop-shadow-sm";
export const ACCENT_COLOR_TEXT = "text-(--secondary-foreground) font-aumovio-bold";
export const OPTIONS_COLOR_TEXT = "text-white font-aumovio";
export const WARNING_COLOR_TEXT = "text-(--warn-foreground) font-aumovio-bold";

// ============================================================================
// BACKGROUNDS (interactive)
// ============================================================================
export const MAIN_COLOR = "bg-orange-400 shadow-lg shadow-orange-400/20";
export const SECONDARY_COLOR = "bg-orange-400/8 dark:bg-orange-400/15 border border-orange-400/20";
export const ACCENT_COLOR = "bg-purple-400/8 dark:bg-purple-400/15 border border-purple-400/25 dark:border-purple-400/35";

// ============================================================================
// BORDERS
// ============================================================================
export const STANDARD_BORDER = "border border-grey-500/40 shadow-sm";
export const SECONDARY_COLOR_BORDER = "border border-purple-400/20 shadow-sm";
export const SECONDARY_BORDER = "border border-orange-400/25 shadow-sm";
export const ACCENT_COLOR_BORDER = "border border-orange-400/25 shadow-sm";

// ============================================================================
// TRANSITIONS — legacy aliases (kept for backward compatibility)
// ============================================================================
export const DELAY_1 = "transition-all duration-(--duration-normal) ease-(--ease-decelerate) delay-75";
export const DELAY_3 = "transition-all duration-(--duration-moderate) ease-(--ease-decelerate) delay-150";

// ============================================================================
// ICON PLACEMENT
// ============================================================================
export const ICON_PLACE_SELF_CENTER = "pr-2 place-self-center drop-shadow-sm";
export const ICON_PLACE_SELF_CENTER_1 = "place-self-center drop-shadow-sm";

// ============================================================================
// FORM FIELDS
// ============================================================================
// Resting border shared by every control (fields, ghost buttons, tiles, date picker).
// Light is a soft grey-300 by owner decision; dark stays >=3:1.
export const FIELD_BORDER = "border-(--field-border)";
export const FIELD_BORDER_ERROR = "border-danger-400 dark:border-danger-300";

// Focus indicators for form controls (WCAG 1.4.11 / 2.4.7). Border = --field-focus-border
// (palette accent, solved per theme) + solid 1px ring so the change is >=3:1 vs the resting grey.
export const FIELD_FOCUS = "focus:outline-none focus:border-(--field-focus-border) focus:ring-1 focus:ring-(--field-focus-border) focus:shadow-md";
export const FIELD_FOCUS_ERROR = "focus:outline-none focus:border-(--field-error-focus-border) focus:ring-2 focus:ring-danger-400/30 focus:shadow-md";
export const FIELD_FOCUS_WITHIN = "focus-within:border-(--field-focus-border) focus-within:ring-1 focus-within:ring-(--field-focus-border)";
export const FIELD_FOCUS_WITHIN_ERROR = "focus-within:border-(--field-error-focus-border) focus-within:ring-2 focus-within:ring-danger-400/30";
export const FIELD_FOCUS_VISIBLE = "focus-visible:outline-none focus-visible:border-(--field-focus-border) focus-visible:ring-1 focus-visible:ring-(--field-focus-border)";
export const FIELD_OPEN = "border-(--field-focus-border) ring-1 ring-(--field-focus-border) shadow-md";
export const FIELD_OPEN_ERROR = "border-(--field-error-focus-border) ring-2 ring-danger-400/30 shadow-md";

export const TEXT_FIELD = `w-full p-2 font-aumovio-bold tracking-wider rounded-control shadow-sm
  bg-white/95 dark:bg-(--bg-surface-2) dark:text-(--text-primary) backdrop-blur-sm
  ${FIELD_FOCUS}
  transition-all duration-(--duration-normal) ease-(--ease-standard)`;

// ============================================================================
// DEFAULT BUTTON BASE
// ============================================================================
export const DEFAULT_BUTTON_TRANSITION = `border border-transparent rounded-control
  active:scale-[0.98]
  hover:shadow-lg transition-button`;

// ============================================================================
// BUTTON VARIANTS
// ============================================================================

/** Primary orange button */
export const MAIN_BUTTON = `font-aumovio-bold tracking-wide
  text-orange-400 bg-orange-400/10 dark:bg-orange-400/20 border border-orange-400/25 dark:border-orange-400/40
  hover:bg-orange-400 hover:text-(--on-accent-text) hover:border-transparent
  hover:shadow-xl hover:shadow-orange-400/30 dark:hover:shadow-orange-400/50
  ${DEFAULT_BUTTON_TRANSITION}`;

/** Secondary purple button */
export const ACCENT_BUTTON = `font-aumovio-bold tracking-wide
  text-purple-400 bg-purple-400/10 dark:bg-purple-400/20 border border-purple-400/20 dark:border-purple-400/35
  hover:bg-purple-400 hover:text-(--on-secondary-text) hover:border-transparent
  hover:shadow-xl hover:shadow-purple-400/30 dark:hover:shadow-purple-400/50
  ${DEFAULT_BUTTON_TRANSITION}`;

/** Danger / destructive button */
export const DANGER_BUTTON = `font-aumovio-bold tracking-wide
  text-(--danger-foreground) bg-danger-100 dark:bg-danger-400/15 border border-danger-400/20 dark:border-danger-400/35
  hover:bg-danger-400 hover:text-white hover:border-transparent
  hover:shadow-xl hover:shadow-danger-400/30 dark:hover:shadow-danger-400/50
  ${DEFAULT_BUTTON_TRANSITION}`;

/** Ghost / options button */
export const OPTIONS_BUTTON = `font-aumovio-bold tracking-wide
  text-black/80 dark:text-white/80 bg-orange-400/8 dark:bg-orange-400/15 border border-orange-400/20
  hover:bg-orange-400 hover:text-(--on-accent-text) hover:border-transparent
  hover:shadow-xl hover:shadow-orange-400/30
  ${DEFAULT_BUTTON_TRANSITION}`;

/** Warning button */
export const WARNING_BUTTON = `font-aumovio-bold tracking-wide
  text-(--warn-foreground) bg-warn-100/20 dark:bg-warn-400/15 border border-warn-400/30
  hover:bg-warn-400 hover:text-black hover:border-transparent
  hover:shadow-xl hover:shadow-warn-400/30 dark:hover:shadow-warn-400/50
  ${DEFAULT_BUTTON_TRANSITION}`;

export const DEFAULT_BUTTON = `font-aumovio-bold tracking-wide text-white drop-shadow-sm ${DEFAULT_BUTTON_TRANSITION}`;
export const CONTRAST = `font-aumovio-bold tracking-wide text-(--accent-foreground) drop-shadow-sm ${DEFAULT_BUTTON_TRANSITION}`;

// ============================================================================
// BUTTONS (WCAG 1.4.3 / 1.4.11 / 2.4.7) — token-driven, theme-directional
// ============================================================================
// Border / outline lightness follows the THEME, never the palette: light theme
// -> dark borders, dark theme -> light borders (>=3:1 vs the surface). Solid
// fills come from --btn-primary-bg / --btn-accent-bg (palette-solved >=4.5:1 vs
// their label); neutral/ghost tokens are theme-fixed greys. Hovers sit under
// `enabled:` so a disabled / busy button never reacts.

/** One keyboard focus ring for every button variant (colour = --btn-focus-ring). */
export const BTN_FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--btn-focus-ring) focus-visible:ring-offset-2 focus-visible:ring-offset-(color:--bg-surface)";
/** Disabled look for outline/tinted variants: faded + not-allowed cursor. */
export const BTN_DISABLED = "disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none";
/** Disabled look for SOLID fills (gradient). Tinted variants fade with opacity instead. */
export const BTN_DISABLED_SOLID = "disabled:cursor-not-allowed disabled:shadow-none disabled:bg-(--btn-disabled-bg) disabled:bg-none disabled:text-(--btn-disabled-fg) disabled:border-transparent";
/** Busy (loading) look: keeps full colour, only the cursor changes. */
export const BTN_BUSY = "cursor-progress";
export const BTN_MOTION = "enabled:active:scale-[0.98]";

// Brand variants are TINTED (like the role badge), never solid: tint fill + accent label + accent border.
export const BTN_PRIMARY = "bg-(--btn-primary-tint) text-(--btn-primary-fg) border-(--btn-primary-border) enabled:hover:bg-(--btn-primary-tint-hover) enabled:hover:shadow-md enabled:active:bg-(--btn-primary-tint-hover)";
export const BTN_ACCENT = "bg-(--btn-accent-tint) text-(--btn-accent-fg) border-(--btn-accent-border) enabled:hover:bg-(--btn-accent-tint-hover) enabled:hover:shadow-md enabled:active:bg-(--btn-accent-tint-hover)";
export const BTN_OUTLINE = "bg-transparent text-(--accent-foreground) border-(--accent-icon) enabled:hover:bg-(--btn-primary-bg) enabled:hover:text-(--btn-primary-on) enabled:hover:border-transparent enabled:hover:shadow-md";
export const BTN_NEUTRAL = "bg-transparent text-(--btn-neutral-fg) border-(--btn-neutral-border) enabled:hover:bg-(--btn-neutral-bg-hover) enabled:hover:border-(--btn-neutral-border-hover) enabled:active:bg-(--btn-neutral-bg-active)";
export const BTN_LINK = "bg-transparent border-transparent text-(--accent-foreground) underline underline-offset-2 enabled:hover:decoration-2";
export const BTN_DANGER = "bg-danger-100/60 text-danger-600 border-danger-400 enabled:hover:bg-danger-500 enabled:hover:text-white enabled:hover:border-transparent enabled:active:bg-danger-600 enabled:hover:shadow-md dark:bg-danger-400/15 dark:text-danger-300 dark:border-danger-300 dark:enabled:hover:bg-danger-300 dark:enabled:hover:text-grey-900";
export const BTN_SUCCESS = "bg-success-100/50 text-success-700 border-success-600 enabled:hover:bg-success-700 enabled:hover:text-white enabled:hover:border-transparent enabled:hover:shadow-md dark:bg-success-400/15 dark:text-success-300 dark:border-success-400 dark:enabled:hover:bg-success-400 dark:enabled:hover:text-grey-900";
export const BTN_WARNING = "bg-warn-100 text-grey-900 border-warn-700 enabled:hover:bg-warn-400 enabled:hover:border-transparent enabled:hover:shadow-md dark:bg-warn-400/15 dark:text-warn-300 dark:border-warn-400 dark:enabled:hover:bg-warn-400 dark:enabled:hover:text-grey-900";
/** Gradient stops are the contrast-solved button fills, so the label clears 4.5:1 at BOTH ends. */
export const BTN_GRADIENT = "bg-linear-to-r from-(--btn-primary-bg) to-(--btn-accent-bg) text-(--btn-primary-on) border-transparent enabled:hover:shadow-xl enabled:hover:brightness-(--btn-solid-hover-brightness)";

// ============================================================================
// ICON TILES (WCAG 1.4.11) — boundary follows the theme, not the palette
// ============================================================================
export const ICON_TILE = "w-9 h-9 rounded-control flex items-center justify-center shrink-0 border";
export const ICON_TILE_NEUTRAL = "bg-(--tile-bg) border-(--tile-border)";

/**
 * Icon-tile tone per family: `badge` = tint fill, `icon` = glyph colour. Palette-adaptive
 * families use the contrast-solved tokens; semantic families (never palette-shifted) use
 * --success-icon / --warn-icon / --danger-icon (>= 3:1 on their own /10-/20 tint, icons only
 * - never text). Literal class strings so Tailwind JIT detects them. Shared by Dashboard,
 * StatCard, AttackDemoCard and the e2e harness so the contrast spec measures production classes.
 */
export const ICON_TILE_TONE = {
    orange: { badge: "bg-orange-400/10 dark:bg-orange-400/15", icon: "text-(--accent-icon)", text: "text-(--accent-foreground)" },
    purple: { badge: "bg-purple-400/10 dark:bg-purple-400/15", icon: "text-(--secondary-foreground)", text: "text-(--secondary-foreground)" },
    blue: { badge: "bg-blue-400/10 dark:bg-blue-400/15", icon: "text-(--blue-foreground)", text: "text-(--blue-foreground)" },
    turquoise: { badge: "bg-turquoise-400/10 dark:bg-turquoise-400/15", icon: "text-(--turquoise-foreground)", text: "text-(--turquoise-foreground)" },
    yellow: { badge: "bg-yellow-400/10 dark:bg-yellow-400/15", icon: "text-(--yellow-foreground)", text: "text-(--yellow-foreground)" },
    success: { badge: "bg-success-400/10 dark:bg-success-400/15", icon: "text-(--success-icon)", text: "text-(--success-foreground)" },
    danger: { badge: "bg-danger-400/10 dark:bg-danger-400/15", icon: "text-(--danger-icon)", text: "text-(--danger-foreground)" },
    warn: { badge: "bg-warn-400/10 dark:bg-warn-400/15", icon: "text-(--warn-icon)", text: "text-(--warn-foreground)" },
    grey: { badge: "bg-grey-400/10 dark:bg-grey-400/15", icon: "text-grey-400", text: "text-grey-600 dark:text-grey-300" },
} as const;

// ============================================================================
// STATUS BADGES
// ============================================================================
export const STATUS_GREEN = "font-aumovio-bold tracking-wide text-[var(--status-success-text)] bg-[var(--status-success-bg)] border border-[var(--status-success-base)]/20 rounded-micro shadow-sm";
export const STATUS_RED = "font-aumovio-bold tracking-wide text-[var(--status-danger-text)] bg-[var(--status-danger-bg)] border border-[var(--status-danger-base)]/20 rounded-micro shadow-sm";
export const STATUS_WARNING = "font-aumovio-bold tracking-wide text-[var(--status-warning-text)] bg-[var(--status-warning-bg)] border border-[var(--status-warning-base)]/20 rounded-micro shadow-sm";
export const STATUS_BLUE = "font-aumovio-bold tracking-wide text-[var(--status-info-text)] bg-[var(--status-info-bg)] border border-[var(--status-info-base)]/20 rounded-micro shadow-sm";
export const STATUS_PURPLE = "font-aumovio-bold tracking-wide text-(--secondary-foreground) bg-purple-100/28 dark:bg-purple-400/15 border border-purple-400/35 dark:border-purple-400/25 rounded-micro shadow-sm";
export const STATUS_CYAN = "font-aumovio-bold tracking-wide text-(--turquoise-foreground) bg-turquoise-100/22 dark:bg-turquoise-400/15 border border-turquoise-400/25 dark:border-turquoise-400/20 rounded-micro shadow-sm";
export const STATUS_AMBER = "font-aumovio-bold tracking-wide text-(--yellow-foreground) bg-yellow-100 dark:bg-yellow-400/15 border border-yellow-400/30 dark:border-yellow-400/25 rounded-micro shadow-sm";

// ============================================================================
// HEALTH INDICATOR DOTS
// ============================================================================
export const STATUS_INDICATOR_ACTIVE = "w-2.5 h-2.5 bg-[var(--status-success-base)] rounded-full shrink-0 shadow-sm ring-2 ring-[var(--status-success-base)]/30 animate-pulse";
export const STATUS_INDICATOR_INACTIVE = "w-2.5 h-2.5 bg-[var(--status-neutral-base)] rounded-full shrink-0 shadow-sm";
export const STATUS_INDICATOR_WARNING = "w-2.5 h-2.5 bg-[var(--status-warning-base)] rounded-full shrink-0 shadow-sm ring-2 ring-[var(--status-warning-base)]/30";
export const STATUS_INDICATOR_ERROR = "w-2.5 h-2.5 bg-[var(--status-danger-base)] rounded-full shrink-0 shadow-sm ring-2 ring-[var(--status-danger-base)]/30 animate-pulse";

// ============================================================================
// STATUS TEXT / BG / BORDER MAPS  (keyed by colour name)
// ============================================================================
export const STATUS_TEXT_COLORS = {
    green: "text-(--success-foreground)                font-aumovio-bold",
    red: "text-(--danger-foreground)                  font-aumovio-bold",
    warning: "text-(--warn-foreground)                  font-aumovio-bold",
    blue: "text-(--blue-foreground)                  font-aumovio-bold",
    purple: "text-(--secondary-foreground)             font-aumovio-bold",
    cyan: "text-(--turquoise-foreground)             font-aumovio-bold",
    turquoise: "text-(--turquoise-foreground)             font-aumovio-bold",
    amber: "text-(--yellow-foreground)                font-aumovio-bold",
    grey: "text-grey-500 dark:text-grey-400           font-aumovio-bold",
    orange: "text-(--accent-foreground)                font-aumovio-bold",
};

export const STATUS_BG_COLORS = {
    green: "bg-success-100/20 dark:bg-success-400/15 shadow-sm",
    red: "bg-danger-100/20 dark:bg-danger-400/15 shadow-sm",
    warning: "bg-warn-100/20 dark:bg-warn-400/15 shadow-sm",
    blue: "bg-blue-100/25 dark:bg-blue-400/15 shadow-sm",
    purple: "bg-purple-100/28 dark:bg-purple-400/15 shadow-sm",
    cyan: "bg-turquoise-100/22 dark:bg-turquoise-400/15 shadow-sm",
    turquoise: "bg-turquoise-100 dark:bg-turquoise-400/15 shadow-sm",
    amber: "bg-yellow-100 dark:bg-yellow-400/15 shadow-sm",
    grey: "bg-grey-100 dark:bg-(--bg-surface-3) shadow-sm",
    orange: "bg-orange-100/20 dark:bg-orange-400/15 shadow-sm",
};

export const STATUS_BORDER_COLORS = {
    green: "border border-success-400/30",
    red: "border border-danger-400/30",
    warning: "border border-warn-400",
    blue: "border border-blue-400/30",
    purple: "border border-purple-400/35",
    cyan: "border border-turquoise-400/25",
    turquoise: "border border-turquoise-400/25",
    amber: "border border-yellow-400/30",
    grey: "border border-grey-500/30",
    orange: "border border-orange-400/30",
};

// ============================================================================
// SYSTEM HEALTH STATUS COLORS
// ============================================================================
export const HEALTH_STATUS_COLORS = {
    healthy: "text-(--success-foreground) drop-shadow-sm",
    warning: "text-(--warn-foreground) drop-shadow-sm",
    error: "text-(--danger-foreground) drop-shadow-sm",
    unknown: "text-grey-500 dark:text-grey-400      drop-shadow-sm",
};

// ============================================================================
// ALERT STYLES
// ============================================================================
export const ALERT_ERROR = "bg-danger-100 dark:bg-danger-400/15 border border-danger-400/30 text-(--danger-foreground) px-6 py-2 rounded-surface shadow-lg backdrop-blur-sm";
export const ALERT_SUCCESS = "bg-success-100 dark:bg-success-400/15 border border-success-400/30 text-(--success-foreground) px-6 py-2 rounded-surface shadow-lg backdrop-blur-sm";
export const ALERT_WARNING = "bg-warn-100/20 dark:bg-warn-400/15 border border-warn-400/30 text-(--warn-foreground) px-6 py-2 rounded-surface shadow-lg backdrop-blur-sm";
export const ALERT_INFO = "bg-purple-100/15 dark:bg-purple-400/10 border border-purple-400/25 text-(--secondary-foreground) px-6 py-2 rounded-surface shadow-lg backdrop-blur-sm";

// ============================================================================
// CARD STYLES
// ============================================================================
export const CARD_ERROR = "bg-danger-100 dark:bg-danger-400/15 p-6 rounded-surface shadow-xl border border-danger-400/20 dark:border-danger-400/30 backdrop-blur-sm";
export const CARD_SUCCESS = "bg-success-100 dark:bg-success-400/15 p-6 rounded-surface shadow-xl border border-success-400/20 dark:border-success-400/30 backdrop-blur-sm";
export const CARD_WARNING = "bg-warn-100/20 dark:bg-warn-400/15 p-6 rounded-surface shadow-xl border border-warn-400/20 dark:border-warn-400/30 backdrop-blur-sm";
export const CARD_INFO = "bg-purple-100/15 dark:bg-purple-400/10 p-6 rounded-surface shadow-xl border border-purple-400/20 dark:border-purple-400/30 backdrop-blur-sm";
export const CARD_PURPLE = "bg-purple-100/25 dark:bg-purple-400/15 p-6 rounded-surface shadow-xl border border-purple-400/25 dark:border-purple-400/35 backdrop-blur-sm";

// ============================================================================
// FORM VALIDATION
// ============================================================================
export const INPUT_ERROR = "outline-danger-400 placeholder:text-(--danger-foreground) text-(--danger-foreground) bg-danger-100/20 dark:bg-danger-400/10 border-danger-400/50";
export const ERROR_MESSAGE = "font-aumovio-bold text-(--danger-foreground)  bg-danger-100 dark:bg-danger-400/15 border border-danger-400/30  rounded-surface p-4 wrap-break-word shadow-sm";
export const SUCCESS_MESSAGE = "font-aumovio-bold text-(--success-foreground) bg-success-100 dark:bg-success-400/15 border border-success-400/30 rounded-surface shadow-sm";
export const WARNING_MESSAGE = "font-aumovio-bold text-(--warn-foreground)    bg-warn-100/20 dark:bg-warn-400/15 border border-warn-400/30    rounded-surface shadow-sm";
export const INFO_MESSAGE = "font-aumovio-bold text-(--secondary-foreground)  bg-purple-100/15 dark:bg-purple-400/10 border border-purple-400/25 rounded-surface shadow-sm";

// ============================================================================
// RADIO / CHECKBOX
// ============================================================================
export const PRIMARY_RADIO = `bg-white dark:bg-(--bg-surface-2) border border-purple-400/30 dark:border-purple-400/40 shadow-sm cursor-pointer focus:outline-none
  hover:bg-purple-100/10 dark:hover:bg-purple-400/15 hover:shadow-md
  peer-checked:ring-2 peer-checked:ring-purple-400/50
  peer-checked:text-purple-400 peer-checked:bg-purple-100/15 dark:peer-checked:bg-purple-400/20
  peer-checked:border-purple-400 peer-checked:shadow-lg
  ${DEFAULT_BUTTON_TRANSITION}`;

export const DANGER_RADIO = `bg-white dark:bg-(--bg-surface-2) border border-danger-400/30 dark:border-danger-400/40 rounded-control shadow-sm cursor-pointer focus:outline-none
  hover:bg-danger-100/70 dark:hover:bg-danger-400/15 hover:shadow-md
  peer-checked:ring-2 peer-checked:ring-danger-400/50
  peer-checked:text-(--danger-foreground) peer-checked:bg-danger-100 dark:peer-checked:bg-danger-400/20
  peer-checked:border-danger-400 peer-checked:shadow-lg
  ${DEFAULT_BUTTON_TRANSITION}`;

// ============================================================================
// ─────────────────────────────────────────────────────────────────────────────
//  ANIMATION SYSTEM
//  All constants below map directly to index.css keyframes + utility classes.
// ─────────────────────────────────────────────────────────────────────────────
// ============================================================================

// ============================================================================
// ENTER ANIMATIONS — one-shot, fill-mode: both
// ============================================================================

/** Simple opacity fade in. Duration: --duration-normal (250ms), ease: decelerate. */
export const ANIMATE_FADE_IN = "animate-fade-in";

/** Simple opacity fade out. Duration: --duration-normal (250ms), ease: accelerate. */
export const ANIMATE_FADE_OUT = "animate-fade-out";

/**
 * Slides up 16 px + fades in. Duration: --duration-moderate (350ms), ease: --ease-smooth.
 * Primary enter for drawers, panels, bottom-sheets.
 */
export const ANIMATE_SLIDE_UP = "animate-slide-up";

/**
 * Slides down 16 px + fades in. Duration: --duration-moderate (350ms), ease: --ease-smooth.
 * Use for dropdowns opening downward from a trigger.
 */
export const ANIMATE_SLIDE_DOWN = "animate-slide-down";

/** Slides in from the right edge (16 px). */
export const ANIMATE_SLIDE_LEFT = "animate-slide-left";

/** Slides in from the left edge (16 px). */
export const ANIMATE_SLIDE_RIGHT = "animate-slide-right";

/**
 * Scales from 0.95 → 1 + fades. Duration: --duration-normal (250ms), ease: --ease-smooth.
 * Best for modals, popovers, tooltips.
 */
export const ANIMATE_SCALE_IN = "animate-scale-in";

/**
 * Scales from 0.85 → 1 + fades. Duration: --duration-slow (500ms), ease: --ease-smooth.
 * Heavier version for hero sections and loading screens.
 */
export const ANIMATE_SCALE_IN_CENTER = "animate-scale-in-center";

/** Scales out to 0.96 + fades. Duration: --duration-exit (175ms), ease: accelerate. */
export const ANIMATE_SCALE_OUT = "animate-scale-out";

/**
 * Scales 0.96 → 1 + fades, critically damped (no overshoot). Duration: --duration-moderate,
 * ease: --ease-smooth. Use for FABs, badges, notification pings.
 */
export const ANIMATE_SCALE_SPRING = "animate-scale-spring";

/**
 * Combined: translateY(12px) scale(0.97) → natural position.
 * Preferred enter for cards and list items.
 */
export const ANIMATE_ENTER_UP = "animate-enter-up";

/** Combined: translateY(-12px) scale(0.97) → natural. For top-entering items. */
export const ANIMATE_ENTER_DOWN = "animate-enter-down";

/**
 * Scale 0.9 → 1 + fade, critically damped (no bounce). Duration: --duration-moderate
 * (350ms), ease: --ease-smooth. Success/error state first appearance.
 */
export const ANIMATE_BOUNCE_IN = "animate-bounce-in";

/** Dialog panel enter: fade + scale 0.96 → 1. Duration: --duration-moderate, ease: --ease-smooth. */
export const ANIMATE_DIALOG_IN = "animate-dialog-in";

/**
 * Dialog panel exit: fade + scale 1 → 0.96. Duration: --duration-exit-moderate (250ms),
 * ease: accelerate. Pair with OVERLAY_EXIT_MS.
 */
export const ANIMATE_DIALOG_OUT = "animate-dialog-out";

/**
 * Attribute (NOT a class) that plays the one-shot table-row enter animation:
 * fade + 0.5rem rise, --duration-normal, --ease-decelerate. Set via
 * `el.setAttribute(ROW_ENTER_ATTR, "")` from a ref callback so React re-renders
 * never strip or replay it. Disabled under prefers-reduced-motion (rows stay
 * visible — unlike ANIMATE_FADE_IN_UP, no static opacity: 0).
 */
export const ROW_ENTER_ATTR = "data-row-enter";

// ── Fade-in from a direction (opacity starts at 0 in CSS, --duration-moderate, --ease-smooth) ──

/** Fades + rises from 20 px below. Sets opacity: 0 in CSS — element is hidden until animation plays. */
export const ANIMATE_FADE_IN_UP = "animate-fade-in-up";

/** Fades + drops from 20 px above. */
export const ANIMATE_FADE_IN_DOWN = "animate-fade-in-down";

/** Fades + slides from 20 px to the right. */
export const ANIMATE_FADE_IN_LEFT = "animate-fade-in-left";

/** Fades + slides from 20 px to the left. */
export const ANIMATE_FADE_IN_RIGHT = "animate-fade-in-right";

// ── Page-level transitions ────────────────────────────────────────────────────

/** Route enter: Y(10px) scale(0.99) → 0. Duration: --duration-moderate. */
export const ANIMATE_PAGE_ENTER = "animate-page-enter";

/** Route exit: 0 → Y(-10px) scale(0.99). Duration: --duration-normal. */
export const ANIMATE_PAGE_EXIT = "animate-page-exit";

// ============================================================================
// LOOP ANIMATIONS — infinite, use for ambient / idle states
// ============================================================================

/** Float up/down 8 px continuously. Period: 3 s. Standard floating element. */
export const ANIMATE_FLOAT = "animate-float";

/** Subtle float, 4 px. Period: 2.5 s. For small icons and badges. */
export const ANIMATE_FLOAT_SM = "animate-float-sm";

/** Large float, 14 px. Period: 4 s. For hero illustration elements. */
export const ANIMATE_FLOAT_LG = "animate-float-lg";

/** Gentle bounce-like bob. Use for buttons awaiting interaction. */
export const ANIMATE_BOUNCE_SLOW = "animate-bounce-slow";

/** Double-beat heartbeat scale. Use for like buttons, health indicators. */
export const ANIMATE_HEARTBEAT = "animate-heartbeat";

/** Opacity 1 → 0.5 → 1. Standard skeleton/loading pulse. */
export const ANIMATE_PULSE = "animate-pulse";

/** Scale 1 → 1.05 → 1. Subtle "breathing" for CTAs. */
export const ANIMATE_PULSE_SCALE = "animate-pulse-scale";

/** Scale 2 + opacity 0. Use as a ring behind a dot indicator. Decorative: stops after 5 iterations. */
export const ANIMATE_PING = "animate-ping";

/** Same keyframes as ANIMATE_PING but loops forever. Only for a ring that signals active loading (Spinner). */
export const ANIMATE_PING_LOADER = "animate-ping-loader";

/** 360° spin, 0.75 s linear. Standard loading spinner. */
export const ANIMATE_SPIN = "animate-spin";

/** 360° spin, 2 s linear. Slow ambient rotation for decorative elements. */
export const ANIMATE_SPIN_SLOW = "animate-spin-slow";

/** Counter-clockwise spin. Use as an inner ring against ANIMATE_SPIN. */
export const ANIMATE_SPIN_REVERSE = "animate-spin-reverse";

/**
 * Moving shimmer gradient. Apply to elements with a gradient background.
 * Used internally by the `.skeleton` class in index.css.
 */
export const ANIMATE_SHIMMER = "animate-shimmer";

/**
 * Animates background-position on a 300% wide gradient.
 * Combine with a gradient bg: "animate-gradient bg-gradient-to-r from-orange-400 via-purple-400 to-blue-400"
 */
export const ANIMATE_GRADIENT = "animate-gradient";

// ============================================================================
// ATTENTION SEEKERS — one-shot triggers on error/validation state
// ============================================================================

/**
 * Rapid horizontal shake with colour shift to danger-red.
 * Duration: 250ms. Attach on invalid form submit.
 * @example className={`${ANIMATE_SHAKE} ${showError ? '' : 'invisible'}`}
 */
export const ANIMATE_SHAKE = "animate-shake";

/** Horizontal-only shake, 5 px amplitude. No colour shift. 500ms. */
export const ANIMATE_SHAKE_H = "animate-shake-h";

/** ±5° rotation wobble over 600ms. Playful draw-attention. */
export const ANIMATE_WOBBLE = "animate-wobble";

/** Combined translateX + rotateY "head shake". 500ms. */
export const ANIMATE_HEADSHAKE = "animate-headshake";

// ============================================================================
// TOAST / NOTIFICATION ANIMATIONS
// ============================================================================

/** Slide in from right edge (110%). Duration: --duration-moderate, ease: --ease-smooth. */
export const ANIMATE_TOAST_IN_RIGHT = "animate-toast-in-right";

/** Slide in from left edge. */
export const ANIMATE_TOAST_IN_LEFT = "animate-toast-in-left";

/** Slide up from 80 px below. */
export const ANIMATE_TOAST_IN_UP = "animate-toast-in-up";

/** Slide out to right, collapses height/padding. Duration: --duration-moderate, ease: accelerate. */
export const ANIMATE_TOAST_OUT = "animate-toast-out";

// ============================================================================
// TRANSITION PRESETS — named classes from index.css
// ============================================================================

/**
 * Standard smooth: transform 250ms + opacity 250ms + shadow 350ms + bg/color 150ms.
 * Standard-material easing (0.4,0,0.2,1). Use for nav links, colour swaps.
 */
export const TRANSITION_SMOOTH = "transition-smooth";

/**
 * Spring: transform 350ms + shadow 350ms (spring easing).
 * Use for buttons, toggles, interactive cards.
 */
export const TRANSITION_SPRING = "transition-spring";

/**
 * Bounce (legacy name): transform/translate/scale/rotate 350ms + opacity 250ms. --ease-bounce now
 * aliases --ease-smooth, so there is no overshoot.
 */
export const TRANSITION_BOUNCE = "transition-bounce";

/**
 * Overlay: translate/transform/opacity for always-mounted sliding panels (Drawer). Enter moderate + smooth;
 * with `data-state="closed"` the exit uses exit-moderate + accelerate. Pair with a `data-state` attribute.
 */
export const TRANSITION_OVERLAY = "transition-overlay";

/**
 * Snap: transform 150ms + opacity 150ms (snap easing).
 * Use for dropdowns, tooltips, tiny state toggles that need to feel instant.
 */
export const TRANSITION_SNAP = "transition-snap";

/**
 * Lazy: all 700ms standard easing.
 * Use for background decorations, hero sections, ambient motion.
 */
export const TRANSITION_LAZY = "transition-lazy";

// ── Individual property shortcuts ─────────────────────────────────────────────

/** color + background-color + border-color, 150ms standard. */
export const TRANSITION_COLORS = "transition-colors-fast";

/**
 * Button: fast transform/translate/scale/rotate (150ms --ease-smooth), shadow + opacity at 250ms,
 * fast bg/color/border (150ms standard). Press feedback is crisp; colour swaps stay instant.
 * Use on every interactive button element.
 */
export const TRANSITION_BUTTON = "transition-button";

/** transform only, 350ms spring easing with will-change. */
export const TRANSITION_TRANSFORM_SPRING = "transition-transform-spring";

/** box-shadow only, 350ms standard. */
export const TRANSITION_SHADOW = "transition-shadow";

/** opacity only, 250ms standard. */
export const TRANSITION_OPACITY = "transition-opacity";

/** transform scale only, 350ms spring. Alias for transform-spring. */
export const TRANSITION_SCALE_SPRING = "transition-scale-spring";

// ============================================================================
// HOVER PATTERNS — compound classes that combine transform + shadow
// ============================================================================

/**
 * Lift -3 px on hover + drop shadow. Active: returns to -1 px.
 * Duration: 350ms spring + 350ms shadow.
 * Use for cards, thumbnails, non-button interactive surfaces.
 */
export const HOVER_LIFT = "hover-lift";

/** Lift -2 px + shadow-md. Lighter version for compact list items. */
export const HOVER_LIFT_SM = "hover-lift-sm";

/** Lift -6 px + shadow-xl. Dramatic lift for featured/hero cards. */
export const HOVER_LIFT_LG = "hover-lift-lg";

/**
 * Press-in only: scale 0.98 on active, no hover growth. 150ms snap easing.
 * Use for icon buttons, inline interactive elements.
 */
export const HOVER_PRESS = "hover-press";

/**
 * Scale 1.05 on hover, scale 0.97 on active. 250ms spring.
 * Good for avatar, logo, small interactive graphics.
 */
export const HOVER_SCALE = "scale-hover";

/** Box-shadow glow-orange on hover. Use for primary CTA buttons. */
export const HOVER_GLOW_ORANGE = "hover-glow-orange";

/** Box-shadow glow-purple on hover. Use for accent/secondary buttons. */
export const HOVER_GLOW_PURPLE = "hover-glow-purple";

/** Box-shadow glow-blue on hover. Use for info/link items. */
export const HOVER_GLOW_BLUE = "hover-glow-blue";

/** Box-shadow glow-success on hover. Use for positive action items. */
export const HOVER_GLOW_SUCCESS = "hover-glow-success";

// ============================================================================
// ANIMATION DELAY HELPERS — append to any animate-* class
// ============================================================================

export const ANIM_DELAY_0 = "delay-0";
export const ANIM_DELAY_50 = "delay-50";
export const ANIM_DELAY_75 = "delay-75";
export const ANIM_DELAY_100 = "delay-100";
export const ANIM_DELAY_150 = "delay-150";
export const ANIM_DELAY_200 = "delay-200";
export const ANIM_DELAY_250 = "delay-250";
export const ANIM_DELAY_300 = "delay-300";
/** @deprecated Delays above 300 ms make UI feel slow. Use staggerDelay or a smaller step. */
export const ANIM_DELAY_400 = "delay-400";
/** @deprecated Delays above 300 ms make UI feel slow. Use staggerDelay or a smaller step. */
export const ANIM_DELAY_500 = "delay-500";
/** @deprecated Delays above 300 ms make UI feel slow. Use staggerDelay or a smaller step. */
export const ANIM_DELAY_600 = "delay-600";
/** @deprecated Delays above 300 ms make UI feel slow. Use staggerDelay or a smaller step. */
export const ANIM_DELAY_700 = "delay-700";
/** @deprecated Delays above 300 ms make UI feel slow. Use staggerDelay or a smaller step. */
export const ANIM_DELAY_1000 = "delay-1000";

// ============================================================================
// STAGGER UTILITIES — pre-built index → delay maps
// ============================================================================

/**
 * Returns the correct delay class for a list item at `index`.
 * 50 ms steps, caps at index 6 (300 ms) so late items never wait long. Use for staggered list/grid entrance.
 *
 * @example
 * items.map((item, i) => (
 *   <li key={item.id} className={`${ANIMATE_FADE_IN_UP} ${staggerDelay(i)}`}>
 *     {item.name}
 *   </li>
 * ))
 */
export const staggerDelay = (index: number): string => {
    const delays = ["delay-0", "delay-50", "delay-100", "delay-150", "delay-200", "delay-250", "delay-300"];
    return delays[Math.min(index, delays.length - 1)] ?? "delay-0";
};

/**
 * Returns a dense stagger for tighter sequences (50ms steps, caps at 7).
 * Better for compact menus and nav items.
 *
 * @example
 * navItems.map((item, i) => (
 *   <a key={item.id} className={`${ANIMATE_FADE_IN_UP} ${staggerDelayDense(i)}`}>
 *     {item.label}
 *   </a>
 * ))
 */
export const staggerDelayDense = (index: number): string => {
    const delays = ["delay-0", "delay-50", "delay-75", "delay-100", "delay-150", "delay-200", "delay-300"];
    return delays[Math.min(index, delays.length - 1)] ?? "delay-0";
};

// ============================================================================
// COMPOSED ANIMATION COMBOS — shorthand for the most common patterns
// ============================================================================

/**
 * Standard card enter: fade in up + enter-up spring.
 * Apply directly to a Card component className.
 */
export const CARD_ENTER = `${ANIMATE_FADE_IN_UP} ${HOVER_LIFT}`;

/**
 * Interactive button with spring transition + orange glow.
 * Compose with variant-specific colour classes.
 */
export const BUTTON_SPRING = `${TRANSITION_SPRING} ${HOVER_GLOW_ORANGE}`;

/**
 * Modal overlay backdrop.
 * Pair with ANIMATE_SCALE_IN on the modal panel itself.
 */
export const MODAL_BACKDROP = `${ANIMATE_FADE_IN} fixed inset-0 bg-black/50 backdrop-blur-sm`;

/**
 * Skeleton placeholder — the pre-built shimmer surface from index.css.
 * Uses the .skeleton class directly (gradient + shimmer animation built in).
 */
export const SKELETON_SURFACE = "skeleton";

/**
 * Ripple host container. Add to any element that should emit a click ripple.
 * Pair with the ripple JS logic that appends .ripple elements on click.
 */
export const RIPPLE_HOST = "ripple-host";

/**
 * Consistent accessible focus ring with orange brand colour.
 * Apply to custom interactive elements that bypass Browser defaults.
 */
export const FOCUS_RING = "focus-ring";
