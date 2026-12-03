/**
 * button-harness.jsx — TEST-ONLY mount point for e2e/button-contrast.spec.js.
 *
 * ?mode=button&v=<variant>
 *   Mounts the REAL src/components/ui/Button.jsx inside the real ThemeProvider
 *   and a real <Card>: one enabled instance per size (xs..xl), plus a disabled
 *   and a loading instance at md. Every instance is wrapped so 24px of bare
 *   Card surface surrounds it (the spec samples the surface 6px outside).
 *
 * ?mode=tiles
 *   Mounts the shared icon-tile variants:
 *     - "header": a page-header tile (ICON_TILE + ICON_TILE_NEUTRAL) on the page surface.
 *     - one chip per METRIC_COLOR key (below — the same accent / semantic tint
 *       families the Dashboard cards use), wrapped in ICON_TILE and placed on
 *       a card surface (CARD_CHROME).
 *
 * Nothing here is routed or imported by the production app.
 */
import { faChartLine, faCoins, faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "../../src/assets/styles/index.css";
import { DANGER_BUTTON, ICON_TILE, ICON_TILE_NEUTRAL, ICON_TILE_TONE, WARNING_BUTTON } from "../../src/assets/styles/pre-set-styles";
import { ThemeProvider } from "../../src/contexts/theme/ThemeContext";
import Input from "../../src/components/forms/Input";
import Button from "../../src/components/ui/Button";
import Card from "../../src/components/ui/Card";
import {
    ALERT_ERROR,
    ALERT_SUCCESS,
    ALERT_WARNING,
    ERROR_MESSAGE,
    INPUT_ERROR,
    SUCCESS_MESSAGE,
    WARNING_MESSAGE,
} from "../../src/assets/styles/pre-set-styles";
import { getLatencyStyle, PILL_BASE } from "../../src/features/systemadmin/metrics/metricsStyles";

const SIZES = ["xs", "sm", "md", "lg", "xl"];

const HEADER_TILE = `${ICON_TILE} ${ICON_TILE_NEUTRAL}`;
const HEADER_ICON = "text-(--accent-icon)";
const METRIC_TILE_SHELL = ICON_TILE;
const CARD_CHROME = "rounded-xl p-4 bg-(--bg-surface) dark:bg-(--bg-surface-2) border border-(--color-card-surface-border) dark:border-white/10 shadow-sm";

// Production tone classes (ICON_TILE_TONE) so the spec measures what ships; the harness keeps its
// own testid keys ("accent" = the orange/primary family).
const METRIC_COLOR = {
    accent: ICON_TILE_TONE.orange,
    purple: ICON_TILE_TONE.purple,
    blue: ICON_TILE_TONE.blue,
    success: ICON_TILE_TONE.success,
    danger: ICON_TILE_TONE.danger,
    warn: ICON_TILE_TONE.warn,
};

const cell = { padding: 24, display: "inline-flex" };

const SEMANTIC_GRADE_PILLS = [
    { family: "success", shade: "300", fill: "bg-success-300/15", text: "text-(--success-foreground-300)" },
    { family: "success", shade: "300", fill: "bg-success-300/20", text: "text-(--success-foreground-300)" },
    { family: "success", shade: "400", fill: "bg-success-400/15", text: "text-(--success-foreground-400)" },
    { family: "success", shade: "400", fill: "bg-success-400/20", text: "text-(--success-foreground-400)" },
    { family: "success", shade: "500", fill: "bg-success-500/15", text: "text-(--success-foreground-500)" },
    { family: "success", shade: "500", fill: "bg-success-500/20", text: "text-(--success-foreground-500)" },
    { family: "success", shade: "600", fill: "bg-success-600/15", text: "text-(--success-foreground-600)" },
    { family: "success", shade: "600", fill: "bg-success-600/20", text: "text-(--success-foreground-600)" },
    { family: "warn", shade: "300", fill: "bg-warn-300/15", text: "text-(--warn-foreground-300)" },
    { family: "warn", shade: "300", fill: "bg-warn-300/20", text: "text-(--warn-foreground-300)" },
    { family: "warn", shade: "400", fill: "bg-warn-400/15", text: "text-(--warn-foreground-400)" },
    { family: "warn", shade: "400", fill: "bg-warn-400/20", text: "text-(--warn-foreground-400)" },
    { family: "warn", shade: "500", fill: "bg-warn-500/15", text: "text-(--warn-foreground-500)" },
    { family: "warn", shade: "500", fill: "bg-warn-500/20", text: "text-(--warn-foreground-500)" },
    { family: "warn", shade: "600", fill: "bg-warn-600/15", text: "text-(--warn-foreground-600)" },
    { family: "warn", shade: "600", fill: "bg-warn-600/20", text: "text-(--warn-foreground-600)" },
    { family: "danger", shade: "300", fill: "bg-danger-300/15", text: "text-(--danger-foreground-300)" },
    { family: "danger", shade: "300", fill: "bg-danger-300/20", text: "text-(--danger-foreground-300)" },
    { family: "danger", shade: "400", fill: "bg-danger-400/15", text: "text-(--danger-foreground-400)" },
    { family: "danger", shade: "400", fill: "bg-danger-400/20", text: "text-(--danger-foreground-400)" },
    { family: "danger", shade: "500", fill: "bg-danger-500/15", text: "text-(--danger-foreground-500)" },
    { family: "danger", shade: "500", fill: "bg-danger-500/20", text: "text-(--danger-foreground-500)" },
    { family: "danger", shade: "600", fill: "bg-danger-600/15", text: "text-(--danger-foreground-600)" },
    { family: "danger", shade: "600", fill: "bg-danger-600/20", text: "text-(--danger-foreground-600)" },
] as const;

const LATENCY_CASES = [
    { id: "latency-success-300", ms: 25 },
    { id: "latency-success-400", ms: 75 },
    { id: "latency-success-500", ms: 150 },
    { id: "latency-warn-400", ms: 300 },
    { id: "latency-warn-500", ms: 700 },
    { id: "latency-danger-400", ms: 1500 },
    { id: "latency-danger-600", ms: 2500 },
] as const;

function SemanticTextHarness() {
    return (
        <div data-testid="semantic-harness" className="space-y-4">
            <section aria-label="Graded semantic pills" className="flex flex-wrap gap-3">
                {SEMANTIC_GRADE_PILLS.map((pill) => {
                    const id = `${pill.family}-${pill.shade}-${pill.fill.endsWith("/15") ? "15" : "20"}`;
                    return (
                        <span
                            key={id}
                            data-testid={`grade-${id}`}
                            data-contrast-case={id}
                            className={`${PILL_BASE} ${pill.fill} ${pill.text}`}
                        >
                            {pill.family} grade {pill.shade}
                        </span>
                    );
                })}
            </section>
            <section aria-label="Production metric latency pills" className="flex flex-wrap gap-3">
                {LATENCY_CASES.map(({ id, ms }) => (
                    <span key={id} data-testid={id} data-contrast-case={id} className={`${PILL_BASE} ${getLatencyStyle(ms)}`}>
                        latency {ms}ms
                    </span>
                ))}
            </section>
            <section aria-label="Production semantic alerts" className="space-y-2">
                <div data-testid="alert-error" data-contrast-case="alert-error" className={ALERT_ERROR}>Production ALERT_ERROR</div>
                <div data-testid="alert-success" data-contrast-case="alert-success" className={ALERT_SUCCESS}>Production ALERT_SUCCESS</div>
                <div data-testid="alert-warning" data-contrast-case="alert-warning" className={ALERT_WARNING}>Production ALERT_WARNING</div>
                <div data-testid="message-error" data-contrast-case="message-error" className={ERROR_MESSAGE} style={{ padding: 12 }}>Production ERROR_MESSAGE</div>
                <div data-testid="message-success" data-contrast-case="message-success" className={SUCCESS_MESSAGE} style={{ padding: 12 }}>Production SUCCESS_MESSAGE</div>
                <div data-testid="message-warning" data-contrast-case="message-warning" className={WARNING_MESSAGE} style={{ padding: 12 }}>Production WARNING_MESSAGE</div>
            </section>
            <section aria-label="Input semantic error states" className="max-w-md space-y-3">
                <Input name="actual-error-input" data-testid="actual-error-input" label="Actual Input error" placeholder="Email address" error="Enter a valid email address." />
                <input data-testid="preset-input-error" aria-label="INPUT_ERROR constant" className={`w-full rounded-lg px-4 py-2 ${INPUT_ERROR}`} placeholder="Invalid email address" />
            </section>
        </div>
    );
}

function ButtonHarness({ variant }) {
    return (
        <Card variant="default" padding="lg">
            <div data-testid="mount" style={{ display: "flex", flexWrap: "wrap", alignItems: "center" }}>
                {SIZES.map((s) => (
                    <div key={s} style={cell}>
                        <Button variant={variant} size={s} data-testid={`btn-${s}`}>
                            <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                            Save Changes
                        </Button>
                    </div>
                ))}
                <div style={cell}>
                    <Button variant={variant} size="md" disabled data-testid="btn-disabled">
                        <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                        Save Changes
                    </Button>
                </div>
                <div style={cell}>
                    <Button variant={variant} size="md" loading data-testid="btn-loading">
                        Save Changes
                    </Button>
                </div>
            </div>
        </Card>
    );
}

function LegacyButtonHarness() {
    return (
        <div data-testid="legacy-surface" style={{ background: "var(--bg-surface)", padding: 24 }}>
            <button type="button" className={`${DANGER_BUTTON} px-4 py-2`} data-testid="legacy-danger">Danger</button>
            <button type="button" className={`${WARNING_BUTTON} px-4 py-2`} data-testid="legacy-warning">Warning</button>
        </div>
    );
}

function TilesHarness() {
    return (
        <div data-testid="mount">
            <div style={cell}>
                <div className={HEADER_TILE} data-testid="tile-header">
                    <FontAwesomeIcon icon={faChartLine} className={HEADER_ICON} />
                </div>
            </div>
            <div className={CARD_CHROME} style={{ display: "flex", flexWrap: "wrap" }}>
                {Object.entries(METRIC_COLOR).map(([key, c]) => (
                    <div key={key} style={cell}>
                        <div className={`${METRIC_TILE_SHELL} ${c.badge}`} data-testid={`tile-${key}`}>
                            <FontAwesomeIcon icon={faCoins} className={`text-sm ${c.icon}`} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

const q = new URLSearchParams(window.location.search);
const mode = q.get("mode") ?? "button";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <ThemeProvider>
            <div style={{ minHeight: "100vh", padding: 48, background: "var(--bg-surface)" }}>
                <div style={{ maxWidth: 900 }}>
                    {mode === "tiles" ? <TilesHarness /> : mode === "text" ? <SemanticTextHarness /> : mode === "legacy" ? <LegacyButtonHarness /> : <ButtonHarness variant={q.get("v") ?? "primary"} />}
                </div>
            </div>
        </ThemeProvider>
    </StrictMode>,
);
