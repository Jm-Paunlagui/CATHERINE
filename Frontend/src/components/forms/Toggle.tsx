/**
 * Toggle — Accessible on/off switch.
 *
 * Props:
 *   checked, onChange, label, description, disabled
 *   size     — 'sm'|'md'|'lg'
 *   color    — 'accent'|'orange'|'success'|'purple'|'danger'
 *   labelPosition — 'right'|'left'
 */
import type { ReactNode } from "react";
import { TRANSITION_COLORS, TRANSITION_TRANSFORM_SPRING } from "@/assets/styles/pre-set-styles";

const SIZES = {
    sm: { track: "w-8 h-4", thumb: "w-3 h-3", translate: "translate-x-4", inset: "mx-0.5" },
    md: { track: "w-11 h-6", thumb: "w-4 h-4", translate: "translate-x-5", inset: "mx-1" },
    lg: { track: "w-14 h-7", thumb: "w-5 h-5", translate: "translate-x-7", inset: "mx-1" },
};

const COLORS = {
    accent: "bg-(--accent)",
    orange: "bg-orange-400",
    success: "bg-success-400",
    purple: "bg-purple-400",
    danger: "bg-danger-400",
};

/**
 * Thumb colour per track colour.
 *
 * The thumb is NOT unconditionally white. `accent`/`orange`/`purple` are
 * palette-adaptive families, so on a pale palette (Sage Mist `#ccdcc4`, Blush
 * Petal `#ffc0cb`, Arctic Ice `#f0faff`) a white thumb sits on a near-white
 * track and the on/off state stops being readable at a glance. The
 * `--on-*-text` tokens are the binary white/black foreground computed against
 * that family's own anchor.
 *
 * `success` and `danger` are FIXED semantic colours, exempt from palette
 * swapping, so they keep a plain white thumb.
 */
const THUMBS = {
    accent: "bg-(--on-accent-text)",
    orange: "bg-(--on-accent-text)",
    purple: "bg-(--on-secondary-text)",
    success: "bg-white",
    danger: "bg-white",
};

export interface ToggleProps {
    checked?: boolean;
    onChange?: (checked: boolean) => void;
    label?: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
    size?: keyof typeof SIZES;
    color?: keyof typeof COLORS;
    labelPosition?: "right" | "left";
}

export function Toggle({ checked = false, onChange, label, description, disabled = false, size = "md", color = "orange", labelPosition = "right" }: ToggleProps) {
    const sz = SIZES[size] ?? SIZES.md;
    const col = COLORS[color] ?? COLORS.orange;
    const thumbCol = THUMBS[color] ?? THUMBS.orange;

    const track = (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => !disabled && onChange?.(!checked)}
            disabled={disabled}
            className={`relative inline-flex items-center rounded-full shrink-0
        ${TRANSITION_COLORS} focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-(--field-focus-border) focus-visible:ring-offset-2 focus-visible:ring-offset-(color:--bg-surface) dark:focus-visible:ring-offset-(color:--bg-surface-2)
        ${sz.track}
        ${checked ? col : "bg-grey-300 dark:bg-grey-600"}
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
        >
            <span
                className={`${sz.thumb} inline-block ${checked ? thumbCol : "bg-white"} rounded-full shadow-sm
        transform ${TRANSITION_TRANSFORM_SPRING} ${sz.inset}
        ${checked ? sz.translate : "translate-x-0"}`}
            />
        </button>
    );

    if (!label) return track;

    return (
        <label
            className={`flex items-center gap-3 cursor-pointer font-aumovio
      ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
            {labelPosition === "left" && (
                <div>
                    <span className="text-sm text-black/80 dark:text-white/80 font-aumovio">{label}</span>
                    {description && <p className="text-xs text-grey-400">{description}</p>}
                </div>
            )}
            {track}
            {labelPosition === "right" && (
                <div>
                    <span className="text-sm text-black/80 dark:text-white/80 font-aumovio">{label}</span>
                    {description && <p className="text-xs text-grey-400">{description}</p>}
                </div>
            )}
        </label>
    );
}

export default Toggle;
