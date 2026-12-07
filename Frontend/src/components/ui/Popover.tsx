/**
 * Popover — Rich floating panel anchored to a trigger.
 *
 * Props:
 *   trigger   — ReactNode
 *   content   — ReactNode
 *   placement — 'top'|'bottom'|'left'|'right'
 *   title     — string (optional header)
 *   width     — 'sm'|'md'|'lg'
 *   triggerOn — 'click'|'hover'
 *
 * Accessibility: the panel is role="dialog" labelled by its title; an interactive
 * (button/a/input/role=button) trigger gains aria-haspopup / aria-expanded / aria-controls. Escape closes and
 * returns focus to the trigger element; hover mode also opens on focus and
 * closes on blur so keyboard users reach the content.
 *
 * Closing keeps the panel mounted for POPOVER_EXIT_MS (`usePresence`) while it plays `animate-scale-out`;
 * during the exit it is `inert` + `pointer-events-none`, never `aria-hidden`.
 */

import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type FocusEvent, type HTMLAttributes, type ReactElement, type ReactNode } from "react";
import { ANIMATE_SCALE_IN, ANIMATE_SCALE_OUT, POPOVER_EXIT_MS } from "@/assets/styles/pre-set-styles";
import { usePresence } from "@/hooks/usePresence";

const PLACEMENT = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full  left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full  top-1/2 -translate-y-1/2 ml-2",
};

const WIDTHS = { sm: "w-48", md: "w-64", lg: "w-80" };

export interface PopoverProps {
    trigger?: ReactNode;
    content?: ReactNode;
    title?: ReactNode;
    placement?: keyof typeof PLACEMENT;
    width?: keyof typeof WIDTHS;
    triggerOn?: "click" | "hover";
}

export function Popover({ trigger, content, title, placement = "bottom", width = "md", triggerOn = "click" }: PopoverProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const id = useId();
    const titleId = `${id}-title`;
    const presence = usePresence(open, POPOVER_EXIT_MS);
    const exiting = presence.exiting;

    useEffect(() => {
        if (triggerOn !== "click") return;
        const h = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, [triggerOn]);

    // Escape closes and hands focus back to the anchor.
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            // Return focus to the trigger element itself; fall back to the wrapper.
            const target = ref.current?.querySelector<HTMLElement>("button, a[href], input, select, textarea, [role='button'], [tabindex]:not([tabindex='-1'])");
            (target ?? ref.current)?.focus();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    const handlers: HTMLAttributes<HTMLDivElement> =
        triggerOn === "hover"
            ? {
                  onMouseEnter: () => setOpen(true),
                  onMouseLeave: () => setOpen(false),
                  onFocus: () => setOpen(true),
                  onBlur: (e: FocusEvent<HTMLDivElement>) => {
                      if (!ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
                  },
              }
            : { onClick: () => setOpen((o) => !o) };

    // ARIA state belongs on the interactive trigger element, not the wrapper div.
    const triggerEl = isValidElement<{ role?: string }>(trigger) ? trigger : null;
    const interactive = triggerEl !== null && ((typeof triggerEl.type === "string" && ["button", "a", "input"].includes(triggerEl.type)) || triggerEl.props?.role === "button");
    const anchor = interactive ? cloneElement(triggerEl as ReactElement<Record<string, unknown>>, { "aria-haspopup": "dialog", "aria-expanded": open, "aria-controls": open ? id : undefined }) : trigger;

    return (
        <div ref={ref} tabIndex={-1} className="relative inline-block font-aumovio outline-none" {...handlers}>
            {anchor}
            {presence.mounted && (
                <div
                    id={id}
                    data-state={exiting ? "closed" : "open"}
                    inert={exiting}
                    onAnimationEnd={presence.onAnimationEnd}
                    role="dialog"
                    onClick={(e) => e.stopPropagation()}
                    aria-labelledby={title ? titleId : undefined}
                    className={`absolute z-50 ${PLACEMENT[placement]} ${WIDTHS[width]}
          bg-(--bg-surface) dark:bg-(--bg-surface-2) border border-grey-200 dark:border-grey-700
          rounded-surface shadow-2xl ${exiting ? `${ANIMATE_SCALE_OUT} pointer-events-none` : ANIMATE_SCALE_IN}`}
                >
                    {title && (
                        <div className="px-4 py-3 border-b border-grey-200 dark:border-grey-700">
                            <h3 id={titleId} className="text-sm font-aumovio-bold text-black/85 dark:text-white/90">
                                {title}
                            </h3>
                        </div>
                    )}
                    <div className="p-4 text-sm text-black/70 dark:text-white/70">{content}</div>
                </div>
            )}
        </div>
    );
}

export default Popover;
