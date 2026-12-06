/**
 * Radio — Radio button group.
 *
 * Props:
 *   name, options: [{ value, label, description?, disabled? }]
 *   value, onChange, label, error, disabled
 *   variant — 'default'|'card'|'button-group'
 *   orientation — 'vertical'|'horizontal'
 */
import type { ReactNode } from "react";
import { TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";

export type RadioValue = string | number;

export interface RadioOption {
    value: RadioValue;
    label: ReactNode;
    description?: ReactNode;
    disabled?: boolean;
}

export interface RadioProps {
    name?: string;
    options?: RadioOption[];
    value?: RadioValue;
    /** Method syntax on purpose: bivariant, so handlers narrowed to `string` still type-check. */
    onChange?(value: RadioValue): void;
    label?: ReactNode;
    error?: ReactNode;
    disabled?: boolean;
    variant?: "default" | "card" | "button-group";
    orientation?: "vertical" | "horizontal";
}

export function Radio({ name, options = [], value, onChange, label: groupLabel, error, disabled = false, variant = "default", orientation = "vertical" }: RadioProps) {
    if (variant === "button-group")
        return (
            <div className="font-aumovio">
                {groupLabel && <p className="text-xs font-aumovio-bold text-black/70 dark:text-white/70 mb-stack-sm">{groupLabel}</p>}
                <div className="inline-flex overflow-hidden border divide-x border-(--field-border) rounded-control divide-(--field-border)">
                    {options.map((opt) => (
                        <label
                            key={opt.value}
                            className={`px-4 py-2 text-sm font-aumovio-bold cursor-pointer ${TRANSITION_COLORS} has-focus-visible:ring-2 has-focus-visible:ring-inset has-focus-visible:ring-(--field-focus-border)
              ${opt.disabled || disabled ? "opacity-40 cursor-not-allowed" : ""}
              ${value === opt.value ? "bg-orange-400 text-(--on-accent-text)" : "bg-(--bg-surface) dark:bg-(--bg-surface-2) text-grey-600 dark:text-grey-300 hover:bg-orange-50 dark:hover:bg-orange-400/10 hover:text-(--accent-foreground)"}`}
                        >
                            <input type="radio" name={name} value={opt.value} checked={value === opt.value} onChange={() => !opt.disabled && !disabled && onChange?.(opt.value)} disabled={opt.disabled || disabled} className="sr-only" />
                            {opt.label}
                        </label>
                    ))}
                </div>
            </div>
        );

    return (
        <fieldset className="font-aumovio">
            {groupLabel && <legend className="mb-stack-sm text-xs font-aumovio-bold text-black/70 dark:text-white/70">{groupLabel}</legend>}
            <div className={`flex gap-3 ${orientation === "horizontal" ? "flex-row flex-wrap" : "flex-col"}`}>
                {options.map((opt) => (
                    <label
                        key={opt.value}
                        className={`flex items-start gap-3 cursor-pointer
              ${
                  variant === "card"
                      ? `p-4 rounded-surface border ${TRANSITION_COLORS}
                ${value === opt.value ? "border-orange-400 bg-orange-50 dark:bg-orange-400/5" : "border-(--field-border) hover:border-orange-300"}`
                      : ""
              }
              ${opt.disabled || disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                        <div className="relative shrink-0 mt-1">
                            <input type="radio" name={name} value={opt.value} checked={value === opt.value} onChange={() => !opt.disabled && !disabled && onChange?.(opt.value)} disabled={opt.disabled || disabled} className="sr-only peer" />
                            <div
                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${TRANSITION_COLORS}
                ${value === opt.value ? "border-orange-400 bg-orange-400" : "border-(--field-border) hover:border-orange-400 bg-white dark:bg-(--bg-surface-3)"}
                peer-focus-visible:ring-2 peer-focus-visible:ring-(--field-focus-border) peer-focus-visible:border-(--field-focus-border)`}
                            >
                                {/* Inner dot sits on `bg-orange-400`, the palette PRIMARY — a hardcoded
                                    white dot disappears on a pale palette (Sage Mist, Blush Petal,
                                    Arctic Ice). Same fix as Checkbox's tick. */}
                                {value === opt.value && <div className="w-1.5 h-1.5 rounded-full bg-(--on-accent-text)" />}
                            </div>
                        </div>
                        <div>
                            <p className={`text-sm font-aumovio ${value === opt.value ? "text-(--accent-foreground) font-aumovio-bold" : "text-black/80 dark:text-white/80"}`}>{opt.label}</p>
                            {opt.description && <p className="text-xs text-grey-400 mt-1">{opt.description}</p>}
                        </div>
                    </label>
                ))}
            </div>
            {error && <p className="mt-stack-xs text-xs text-(--danger-foreground) font-aumovio-bold">{error}</p>}
        </fieldset>
    );
}

export default Radio;
