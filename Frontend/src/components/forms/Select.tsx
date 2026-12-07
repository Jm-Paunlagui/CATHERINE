"use client";

/**
 * Select — Custom dropdown for option picking.
 *
 * Props:
 *   options  — [{ value, label, group? }]
 *   value, onChange, label, placeholder, error, disabled, multiple, size, id, name
 *
 * Replaces native <select> with a fully styled custom dropdown that matches
 * the PageSizeSelect pattern in Pagination.tsx.
 *
 * Closing keeps the list mounted for POPOVER_EXIT_MS (`usePresence`) while it plays `animate-scale-out`;
 * during the exit it is `inert` + `pointer-events-none`, never `aria-hidden`.
 */
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ANIMATE_SCALE_IN, ANIMATE_SCALE_OUT, FIELD_BORDER, FIELD_BORDER_ERROR, FIELD_FOCUS_VISIBLE, FIELD_OPEN, FIELD_OPEN_ERROR, POPOVER_EXIT_MS, TRANSITION_COLORS, TRANSITION_SMOOTH } from "@/assets/styles/pre-set-styles";
import { usePresence } from "@/hooks/usePresence";
import { useDictionary } from "@/i18n/LocaleProvider";

const SZ = {
    // label + chevron + rounded track the size so the trigger matches a Button of
    // the same size (e.g. sm Select aligns in height/radius with a sm Button in a toolbar).
    sm: { trigger: "py-2 text-xs", item: "py-1 text-xs px-2 rounded-control-lg", label: "text-xs", chevron: "w-3.5 h-3.5", rounded: "rounded-control" },
    md: { trigger: "py-2 text-sm", item: "py-2 text-sm px-2 rounded-control-lg", label: "text-sm", chevron: "w-4 h-4", rounded: "rounded-control" },
    lg: { trigger: "py-3 text-base", item: "py-2 text-base px-3 rounded-control-lg", label: "text-base", chevron: "w-4 h-4", rounded: "rounded-control-lg" },
};

export type SelectValue = string | number;

export interface SelectOption<V extends SelectValue = SelectValue> {
    value: V;
    label: ReactNode;
    group?: string;
}

/** Method syntax keeps handler params bivariant, so narrower handlers stay assignable. */
type SelectChangeProps<V extends SelectValue> =
    | {
          multiple?: false;
          /** Emits the chosen option's value, or "" when the placeholder row clears it. */
          onChange?(value: V | ""): void;
      }
    | {
          multiple: true;
          /** Emits the selected values as strings. */
          onChange?(value: string[]): void;
      };

export type SelectProps<V extends SelectValue = SelectValue> = SelectChangeProps<V> & {
    options?: readonly SelectOption<V>[];
    /** Single mode: the selected value. Multiple mode: array of selected values. */
    value?: SelectValue | readonly SelectValue[] | null;
    label?: ReactNode;
    placeholder?: string;
    error?: ReactNode;
    disabled?: boolean;
    size?: keyof typeof SZ;
    id?: string;
    name?: string;
    /** Render dropdown with position:fixed (escapes overflow ancestors, e.g. inside a Modal). */
    fixed?: boolean;
    /** Extra classes for the ROOT wrapper. */
    className?: string;
    /** Accessible name for the trigger when no visible `label` is rendered. */
    "aria-label"?: string;
    /** Icon rendered inside the trigger, before the value. */
    leftIcon?: ReactNode;
    /** Replaces the trigger's default field surface, border, text and focus classes (e.g. header chrome). `error` styling is not applied. */
    triggerClassName?: string;
};

export function Select<V extends SelectValue = SelectValue>(props: SelectProps<V>) {
    const dict = useDictionary();
    const {
        options = [],
        value,
        label,
        placeholder,
        error,
        disabled = false,
        multiple = false,
        size = "md",
        id,
        name,
        /** When true the dropdown renders with position:fixed so it escapes
         *  overflow:hidden / overflow:auto ancestors (e.g. inside a Modal). */
        fixed = false,
        /** Extra classes for the ROOT wrapper (sizing/spacing of the whole control). */
        className = "",
        "aria-label": ariaLabel,
        leftIcon,
        triggerClassName,
    } = props;
    const resolvedPlaceholder = placeholder ?? dict.sharedControls.select;
    const [open, setOpen] = useState(false);
    const presence = usePresence(open, POPOVER_EXIT_MS);
    const exiting = presence.exiting;
    const ref = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    // Wraps the option list. In fixed mode the list is portaled to document.body,
    // so it is NOT a DOM descendant of `ref` — the outside-click handler must check
    // this ref too, otherwise an option's own mousedown is treated as an outside
    // click and closes/unmounts the list before its click can fire (selection no-op).
    const dropdownRef = useRef<HTMLUListElement>(null);
    const [fixedPos, setFixedPos] = useState({ top: 0, left: 0, width: 0 });
    const autoId = useId();
    const inputId = id ?? name ?? autoId;
    const labelId = `${inputId}-label`;
    const valueId = `${inputId}-value`;
    const { trigger: triggerSz, item: itemSz, label: labelSz, chevron: chevronSz, rounded: roundedSz } = SZ[size] ?? SZ.md;

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            const target = e.target as Node;
            if (ref.current?.contains(target)) return;
            if (dropdownRef.current?.contains(target)) return;
            setOpen(false);
        };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [open]);

    // ── Derived display values ────────────────────────────────────────────────

    const groups = [...new Set(options.map((o) => o.group).filter((g): g is string => Boolean(g)))];
    const ungrouped = options.filter((o) => !o.group);

    const selectedValues: string[] = multiple ? (Array.isArray(value) ? value.map(String) : []) : [];

    const selectedOption = !multiple ? options.find((o) => String(o.value) === String(value)) : null;

    const hasValue = multiple ? selectedValues.length > 0 : !!selectedOption;

    const triggerLabel = (() => {
        if (!multiple) return selectedOption?.label ?? null;
        if (selectedValues.length === 0) return null;
        if (selectedValues.length === 1) {
            return options.find((o) => String(o.value) === selectedValues[0])?.label ?? null;
        }
        return `${selectedValues.length} selected`;
    })();

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleToggleOpen = () => {
        if (fixed && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const DROPDOWN_MAX_H = 208; // max-h-52 = 13rem
            const spaceBelow = window.innerHeight - rect.bottom - 8;
            const top = spaceBelow >= DROPDOWN_MAX_H ? rect.bottom + 6 : rect.top - DROPDOWN_MAX_H - 6;
            setFixedPos({ top, left: rect.left, width: rect.width });
        }
        setOpen((o) => !o);
    };

    const handleSingle = (optValue: V) => {
        if (!props.multiple) props.onChange?.(optValue);
        setOpen(false);
    };

    const handleMultiToggle = (optValue: SelectValue) => {
        if (!props.multiple) return;
        const str = String(optValue);
        const next = selectedValues.includes(str) ? selectedValues.filter((v) => v !== str) : [...selectedValues, str];
        props.onChange?.(next);
    };

    // ── Option list renderer ──────────────────────────────────────────────────

    const renderItems = (opts: readonly SelectOption<V>[]) =>
        opts.map((o) => {
            const isActive = multiple ? selectedValues.includes(String(o.value)) : String(o.value) === String(value);
            return (
                <li
                    key={o.value}
                    onClick={() => (multiple ? handleMultiToggle(o.value) : handleSingle(o.value))}
                    className={`flex items-center justify-between cursor-pointer font-aumovio-bold
                        ${TRANSITION_COLORS} ${itemSz}
                        ${isActive ? "bg-(--accent) text-(--on-accent-text)" : "text-black/70 dark:text-white/70 hover:bg-(--accent)/10 hover:text-(--accent-foreground)"}`}
                >
                    <span>{o.label}</span>
                    {multiple && isActive && <CheckIcon className="w-3.5 h-3.5 shrink-0" />}
                </li>
            );
        });

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className={`font-aumovio ${className}`.trim()}>
            {label && (
                <label id={labelId} htmlFor={inputId} className="block text-xs font-aumovio-bold text-black/70 dark:text-white/70 mb-stack-sm cursor-default">
                    {label}
                </label>
            )}

            <div ref={ref} className="relative">
                <button
                    ref={triggerRef}
                    id={inputId}
                    name={name}
                    type="button"
                    aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
                    aria-label={label ? undefined : ariaLabel}
                    disabled={disabled}
                    onClick={handleToggleOpen}
                    className={`w-full flex items-center justify-between gap-2 pl-3 pr-2.5 ${roundedSz} border
                        font-aumovio cursor-pointer ${TRANSITION_COLORS} ${triggerSz}
                        disabled:opacity-50 disabled:cursor-not-allowed
                        ${
                            triggerClassName
                                ? triggerClassName
                                : `bg-white dark:bg-(--bg-surface-2) ${FIELD_FOCUS_VISIBLE} ${error ? (open ? `${FIELD_OPEN_ERROR} text-black/85 dark:text-white/85` : `${FIELD_BORDER_ERROR} text-black/85 dark:text-white/85`) : open ? `${FIELD_OPEN} text-(--accent-foreground)` : `${FIELD_BORDER} text-black/85 dark:text-white/85 hover:border-(--field-focus-border) hover:text-(--accent-foreground)`}`
                        }`}
                >
                    <span className="flex items-center gap-1.5 min-w-0">
                        {leftIcon}
                        <span id={valueId} className={`truncate ${labelSz} ${!hasValue ? "text-black/40 dark:text-white/40" : "font-aumovio-bold"}`}>
                            {triggerLabel ?? resolvedPlaceholder}
                        </span>
                    </span>
                    <ChevronDownIcon
                        className={`${chevronSz} shrink-0 ${TRANSITION_SMOOTH}
                            ${open ? "rotate-180" : ""} ${triggerClassName ? "opacity-80" : open ? "text-(--accent-foreground)" : "text-grey-400"}`}
                    />
                </button>

                {presence.mounted &&
                    (() => {
                        const dropdownEl = (
                            <ul
                                ref={dropdownRef}
                                data-state={exiting ? "closed" : "open"}
                                inert={exiting}
                                onAnimationEnd={presence.onAnimationEnd}
                                className={`${exiting ? `${ANIMATE_SCALE_OUT} pointer-events-none` : ANIMATE_SCALE_IN} origin-top ${fixed ? "z-9999" : "absolute top-full mt-2 left-0 z-50 min-w-full w-max max-w-[20rem]"} max-h-52 overflow-y-auto overflow-x-hidden
                                bg-white dark:bg-(--bg-surface-2) border border-grey-200 dark:border-grey-700
                                rounded-surface shadow-xl shadow-black/10 dark:shadow-black/40 p-1
                                [&::-webkit-scrollbar]:hidden`}
                                style={fixed ? { position: "fixed", top: fixedPos.top, left: fixedPos.left, width: fixedPos.width, scrollbarWidth: "none" } : { scrollbarWidth: "none" }}
                            >
                                {/* Placeholder / clear option — single select only */}
                                {resolvedPlaceholder && !multiple && (
                                    <li
                                        onClick={() => {
                                            if (!props.multiple) props.onChange?.("");
                                            setOpen(false);
                                        }}
                                        className={`flex items-center cursor-pointer italic ${TRANSITION_COLORS} ${itemSz}
                                        text-black/35 dark:text-white/35 hover:bg-(--accent)/10 hover:text-(--accent-foreground)`}
                                    >
                                        {resolvedPlaceholder}
                                    </li>
                                )}

                                {/* Options — with optional group headers */}
                                {groups.length > 0 ? (
                                    <>
                                        {ungrouped.length > 0 && renderItems(ungrouped)}
                                        {groups.map((g) => (
                                            <li key={g}>
                                                <div className="px-2 pt-2 pb-0.5 text-xs font-aumovio-bold text-black/40 dark:text-white/40 uppercase tracking-wider select-none">{g}</div>
                                                <ul>{renderItems(options.filter((o) => o.group === g))}</ul>
                                            </li>
                                        ))}
                                    </>
                                ) : (
                                    renderItems(options)
                                )}
                            </ul>
                        );
                        return fixed ? createPortal(dropdownEl, document.body) : dropdownEl;
                    })()}
            </div>

            {error && <p className="mt-stack-xs text-xs text-(--danger-foreground) font-aumovio-bold">{error}</p>}
        </div>
    );
}

export default Select;
