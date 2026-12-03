const SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"] as const;

/**
 * Remove inline palette overrides and restore design-system stylesheet values.
 *
 * @returns Nothing.
 * @example
 * clearPaletteVars();
 */
export function clearPaletteVars(): void {
    const root = document.documentElement;
    const families = ["orange", "primary", "purple", "secondary", "blue", "turquoise", "yellow"];
    for (const fam of families) {
        for (const shade of SHADES) {
            root.style.removeProperty(`--color-${fam}-${shade}`);
        }
    }
    root.style.removeProperty("--glow-orange");
    root.style.removeProperty("--glow-purple");
    root.style.removeProperty("--glow-blue");
    root.style.removeProperty("--color-gradient-from");
    root.style.removeProperty("--color-gradient-to");
    root.style.removeProperty("--color-gradient-text");
    for (const end of ["from", "to"]) {
        ["text", "text-muted", "text-faint", "hover-bg", "hover-text", "border", "glass-bg", "glass-border", "ring"].forEach((suffix) => root.style.removeProperty(`--chrome-${end}-${suffix}`));
    }
    delete root.dataset.chromeFrom;
    delete root.dataset.chromeTo;
    root.style.removeProperty("--on-accent-text");
    root.style.removeProperty("--on-secondary-text");
    root.style.removeProperty("--on-accent-icon-text");
    root.style.removeProperty("--field-border");
    root.style.removeProperty("--btn-solid-hover-brightness");
    for (const name of ["primary", "accent"]) {
        for (const token of ["tint", "tint-hover", "fg", "border", "bg", "on"]) root.style.removeProperty(`--btn-${name}-${token}`);
    }
    root.style.removeProperty("--gradient-text-from");
    root.style.removeProperty("--gradient-text-to");
    root.style.removeProperty("--secondary-foreground");
    for (const family of ["blue", "turquoise", "yellow"]) {
        root.style.removeProperty(`--${family}-foreground`);
        root.style.removeProperty(`--on-${family}-text`);
    }
    root.style.removeProperty("--palette-surface-dark");
    root.style.removeProperty("--palette-surface-2-dark");
    root.style.removeProperty("--palette-surface-3-dark");
    root.style.removeProperty("--palette-surface-light");
    root.style.removeProperty("--palette-surface-2-light");
    root.style.removeProperty("--palette-surface-3-light");
    root.style.removeProperty("--color-dark-surface");
    root.style.removeProperty("--color-dark-text");
    root.style.removeProperty("--color-dark-muted");
    root.style.removeProperty("--color-dark-surface-elevated");
    root.style.removeProperty("--color-light-surface");
    root.style.removeProperty("--color-light-surface-alt");
    root.style.removeProperty("--accent");
    root.style.removeProperty("--accent-subtle");
    root.style.removeProperty("--accent-muted");
    root.style.removeProperty("--accent-on-dark");
    root.style.removeProperty("--shadow-tint");
    root.style.removeProperty("--border-subtle");
    root.style.removeProperty("--text-on-accent");
    root.style.removeProperty("--text-primary");
    root.style.removeProperty("--text-secondary");
    root.style.removeProperty("--text-tertiary");
    root.style.removeProperty("--text-accent");
    root.style.removeProperty("--text-accent-hover");
    for (let i = 0; i <= 4; i++) root.style.removeProperty(`--surface-${i}`);
    root.style.removeProperty("--border-elevation");
    [
        "--nav-active-text",
        "--nav-active-bg",
        "--nav-active-border",
        "--side-active-text",
        "--side-active-bg",
        "--side-active-border",
        "--nav-hover-bg",
        "--side-hover-bg",
        "--nav-hover-border",
        "--side-hover-border",
        "--accent-foreground",
        "--accent-icon",
        "--success-icon",
        "--warn-icon",
        "--danger-icon",
        "--color-card-surface-border",
        "--side-purple-text",
        "--side-purple-bg",
        "--side-blue-text",
        "--side-blue-bg",
        "--side-yellow-text",
        "--side-yellow-bg",
        "--side-turquoise-text",
        "--side-turquoise-bg",
    ].forEach((token) => root.style.removeProperty(token));
    for (const family of ["success", "warn", "danger"] as const) {
        root.style.removeProperty(`--${family}-foreground`);
        for (const shade of ["300", "400", "500", "600"] as const) root.style.removeProperty(`--${family}-foreground-${shade}`);
    }
    for (const status of ["success", "warning", "danger", "info", "neutral"]) {
        for (const level of ["bg", "base", "text"]) root.style.removeProperty(`--status-${status}-${level}`);
    }
}
