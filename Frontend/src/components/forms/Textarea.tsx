/**
 * Textarea — Multi-line text input with auto-resize and char count.
 *
 * Props:
 *   label, name, value, onChange, placeholder, rows, maxLength
 *   error, helper, disabled, required, resize, showCount, size
 */
import { useEffect, useRef, type ChangeEventHandler, type ReactNode } from "react";
import { FIELD_BORDER, FIELD_BORDER_ERROR, FIELD_FOCUS, FIELD_FOCUS_ERROR, TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";

export interface TextareaProps {
    label?: ReactNode;
    name?: string;
    value?: string;
    onChange?: ChangeEventHandler<HTMLTextAreaElement>;
    placeholder?: string;
    rows?: number;
    maxLength?: number;
    error?: ReactNode;
    helper?: ReactNode;
    disabled?: boolean;
    required?: boolean;
    /** "auto" grows the textarea to fit its content. */
    resize?: "none" | "vertical" | "horizontal" | "both" | "auto";
    showCount?: boolean;
    size?: "sm" | "md" | "lg";
    id?: string;
}

export function Textarea({ label, name, value = "", onChange, placeholder, rows = 4, maxLength, error, helper, disabled = false, required = false, resize = "vertical", showCount = false, size = "md", id }: TextareaProps) {
    const inputId = id ?? name;
    const ref = useRef<HTMLTextAreaElement>(null);
    const SZ: Record<string, string> = {
        sm: "px-3 py-2 text-xs",
        md: "px-4 py-3 text-sm",
        lg: "px-4 py-3 text-base",
    };
    const RESIZE: Record<string, string> = {
        none: "resize-none",
        vertical: "resize-y",
        horizontal: "resize-x",
        both: "resize",
    };

    useEffect(() => {
        if (ref.current && resize === "auto") {
            ref.current.style.height = "auto";
            ref.current.style.height = ref.current.scrollHeight + "px";
        }
    }, [value, resize]);

    return (
        <div className="font-aumovio">
            {label && (
                <label htmlFor={inputId} className="block text-xs font-aumovio-bold text-black/70 dark:text-white/70 mb-stack-sm">
                    {label}
                    {required && <span className="text-(--danger-foreground) ml-0.5">*</span>}
                </label>
            )}
            <textarea
                ref={ref}
                id={inputId}
                name={name}
                value={value}
                rows={rows}
                onChange={onChange}
                placeholder={placeholder}
                disabled={disabled}
                required={required}
                maxLength={maxLength}
                className={`w-full rounded-control border font-aumovio leading-relaxed
          bg-white dark:bg-(--bg-surface-2) text-black/85 dark:text-white/85
          placeholder-grey-400 dark:placeholder-grey-600
          ${TRANSITION_COLORS}
          disabled:opacity-50 disabled:cursor-not-allowed
          ${RESIZE[resize] ?? RESIZE.vertical}
          ${SZ[size] ?? SZ.md}
          ${error ? `${FIELD_BORDER_ERROR} ${FIELD_FOCUS_ERROR}` : `${FIELD_BORDER} ${FIELD_FOCUS}`}`}
            />
            <div className="flex justify-between mt-2">
                {error ? <p className="text-xs text-(--danger-foreground) font-aumovio-bold">{error}</p> : <p className="text-xs text-grey-400">{helper}</p>}
                {showCount && maxLength && (
                    <span className={`text-xs font-aumovio-bold ${value.length >= maxLength ? "text-(--danger-foreground)" : "text-grey-400"}`}>
                        {value.length}/{maxLength}
                    </span>
                )}
            </div>
        </div>
    );
}

export default Textarea;
