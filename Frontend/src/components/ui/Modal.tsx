/**
 * Modal — Accessible dialog overlay.
 *
 * Props:
 *   open     — boolean
 *   onClose  — () => void
 *   title    — string
 *   ariaLabel - optional string. Accessible name for title-less modals; ignored
 *               when `title` is set, which names the dialog via aria-labelledby (WCAG 4.1.2).
 *   size     — 'sm'|'md'|'lg'|'xl'|'2xl'|'3xl'|'full'
 *   variant  — 'default'|'danger'|'success'|'warning'
 *   footer   — ReactNode
 *   bodyClassName — extra classes for the scrollable body (e.g. 'hide-scrollbar'),
 *               appended after the body variant's base classes
 *   titleIcon — optional ReactNode rendered (aria-hidden) before the title inside the h2.
 *               The accessible name stays exactly `title`.
 *   headerAside — optional ReactNode placed between the title and the × button
 *               (not part of the accessible name).
 *   headerVariant — 'default' | 'section'. 'section' mirrors SectionCardHeader
 *               (compact 13px title, card-surface border) so a modal can read as a
 *               continuation of the card it was opened from.
 *   bodyVariant — 'default' | 'flush'. 'flush' drops the padding / max-height /
 *               hide-scrollbar base classes so the caller owns body layout via
 *               `bodyClassName` (there is no class-merge library, and
 *               `.hide-scrollbar` is unlayered CSS, so it cannot be overridden by
 *               appended utilities).
 *   initialFocusRef — ref to the element focused on open (default: the dialog panel).
 *   returnFocusRef  — ref to the element focused on close (default: the element
 *               that was focused when the modal opened).
 *   children
 *
 * Focus: on open, focus moves into the panel unless it is already inside it
 * (callers' own focus effects win). Tab / Shift+Tab are trapped inside the panel.
 * On close, focus returns to `returnFocusRef` or the opener. The focus effect is
 * keyed on [open, refs] only, so callers passing an inline `onClose` never get
 * their focus moved on re-render.
 *
 * The × button carries `data-lock-exempt` so the server-status lock (which
 * inerts controls during an outage) never prevents closing a dialog.
 *
 * Blur: the overlay carries `backdrop-blur-sm`. The modal is portalled to document.body, so no
 * ancestor transform/opacity/will-change can break the backdrop-filter stacking context.
 *
 * Exit: closing keeps the dialog mounted for OVERLAY_EXIT_MS (`usePresence`) while it plays
 * `animate-dialog-out`. During the exit the overlay is `inert` + `pointer-events-none` (never
 * `aria-hidden`); Escape, scroll lock and focus return are keyed on `open` and release at once.
 */
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ANIMATE_DIALOG_IN, ANIMATE_DIALOG_OUT, ANIMATE_FADE_IN, ANIMATE_FADE_OUT, FOCUS_RING, OVERLAY_EXIT_MS, TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";
import { usePresence } from "@/hooks/usePresence";
import { useDictionary } from "@/i18n/LocaleProvider";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])';

/**
 * Where return-focus may actually land: `el` itself when connected and not inert; otherwise the nearest
 * focusable, non-inert ancestor; otherwise null (focus stays on <body>). Never throws. O(depth).
 *
 * @param {Element|null|undefined} el
 * @returns {HTMLElement|null}
 */
function usableFocusTarget(el: Element | null | undefined): HTMLElement | null {
    if (!el || !el.isConnected || el === document.body) return null;
    if (!el.closest("[inert]")) return el as HTMLElement;
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
        if (node.matches(FOCUSABLE) && !node.closest("[inert]")) return node;
    }
    return null;
}

const SIZES = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-2xl",
    "2xl": "max-w-4xl",
    "3xl": "max-w-6xl",
    full: "max-w-full min-h-screen",
};

const VARIANTS = {
    default: "",
    danger: "border-t-4 border-danger-400",
    success: "border-t-4 border-success-400",
    warning: "border-t-4 border-warn-400",
};

export interface ModalProps {
    open: boolean;
    onClose?: () => void;
    title?: ReactNode;
    /** Accessible name for title-less modals; ignored when `title` is set. */
    ariaLabel?: string;
    size?: keyof typeof SIZES;
    variant?: keyof typeof VARIANTS;
    footer?: ReactNode;
    /** Extra classes for the scrollable body. */
    bodyClassName?: string;
    /** Decorative node rendered (aria-hidden) before the title. */
    titleIcon?: ReactNode;
    /** Node placed between the title and the close button. */
    headerAside?: ReactNode;
    headerVariant?: "default" | "section";
    bodyVariant?: "default" | "flush";
    /** Element focused on open (default: the dialog panel). */
    initialFocusRef?: RefObject<HTMLElement | null>;
    /** Element focused on close (default: the element focused when the modal opened). */
    returnFocusRef?: RefObject<HTMLElement | null>;
    children?: ReactNode;
}

export function Modal({ open, onClose, title, size = "md", variant = "default", footer, bodyClassName = "", ariaLabel, titleIcon, headerAside, headerVariant = "default", bodyVariant = "default", initialFocusRef, returnFocusRef, children }: ModalProps) {
    const dict = useDictionary();
    const titleId = useId();
    const panelRef = useRef<HTMLDivElement>(null);
    const presence = usePresence(open, OVERLAY_EXIT_MS);
    const exiting = presence.exiting;

    // Focus management — separate effect keyed on [open, refs] ONLY (not onClose),
    // so an inline onClose from the caller never re-runs it and yanks focus.
    useEffect(() => {
        if (!open) return;
        const panel = panelRef.current;
        if (!panel) return;
        const active = document.activeElement;
        const opener = panel.contains(active) ? null : (active as HTMLElement | null);
        if (!panel.contains(active)) {
            (initialFocusRef?.current ?? panel).focus({ preventScroll: true });
        }
        return () => {
            // Intentionally read at cleanup time: callers (e.g. a gallery) retarget this ref just before closing.
            // eslint-disable-next-line react-hooks/exhaustive-deps
            const preferred = returnFocusRef?.current;
            const target = usableFocusTarget(preferred?.isConnected ? preferred : opener);
            target?.focus?.({ preventScroll: true });
        };
    }, [open, initialFocusRef, returnFocusRef]);

    /** Tab trap. Ignores events from portalled descendants (e.g. a nested Modal). */
    const handleTrapKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
        if (e.key !== "Tab") return;
        const panel = panelRef.current;
        if (!panel || !panel.contains(e.target as Node)) return;
        const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.closest("[inert],[hidden]") && el.getClientRects().length > 0);
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) {
            e.preventDefault();
            panel.focus();
            return;
        }
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === panel)) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && active === last) {
            e.preventDefault();
            first.focus();
        }
    };

    useEffect(() => {
        if (!open) return;

        const h = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose?.();
        };
        document.addEventListener("keydown", h);
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", h);
            document.body.style.overflow = "";
        };
    }, [open, onClose]);

    if (!presence.mounted) return null;

    const section = headerVariant === "section";
    const closeButton = (
        <button type="button" data-lock-exempt="" onClick={onClose} aria-label={dict.common.close} className={`relative hit-area flex items-center justify-center ${TRANSITION_COLORS} ${FOCUS_RING} rounded-control w-7 h-7 text-grey-400 hover:text-grey-600 dark:hover:text-grey-300 hover:bg-grey-100 dark:hover:bg-(--bg-surface-3)`}>
            <XMarkIcon className="w-4 h-4" />
        </button>
    );

    return createPortal(
        <div
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm ${exiting ? `${ANIMATE_FADE_OUT} pointer-events-none` : ANIMATE_FADE_IN}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={!title && ariaLabel ? ariaLabel : undefined}
            data-state={exiting ? "closed" : "open"}
            inert={exiting}
            onClick={exiting ? undefined : onClose}
        >
            <div
                ref={panelRef}
                tabIndex={-1}
                onKeyDown={handleTrapKeyDown}
                onAnimationEnd={presence.onAnimationEnd}
                className={`relative w-full ${SIZES[size] ?? SIZES.md}
                    bg-(--bg-surface) dark:bg-(--bg-surface-2) ${size === "full" ? "rounded-none" : "rounded-overlay"} shadow-2xl
                    ${exiting ? ANIMATE_DIALOG_OUT : ANIMATE_DIALOG_IN} overflow-hidden font-aumovio focus:outline-none ${VARIANTS[variant]}`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                {title && (
                    <div className={section ? "flex items-center justify-between gap-4 p-4 min-h-13 border-b border-(--color-card-surface-border)" : "flex items-center justify-between px-6 py-4 border-b border-grey-200 dark:border-grey-700"}>
                        <h2 id={titleId} className={section ? "text-[13px] font-aumovio-bold text-(--text-primary) flex items-center gap-3 min-w-0 truncate" : "text-base font-aumovio-bold text-black/85 dark:text-white/90"}>
                            {titleIcon && (
                                <span aria-hidden="true" className="shrink-0 flex">
                                    {titleIcon}
                                </span>
                            )}
                            {titleIcon ? <span className="truncate">{title}</span> : title}
                        </h2>
                        {headerAside ? (
                            <div className="flex items-center gap-3 shrink-0">
                                {headerAside}
                                {closeButton}
                            </div>
                        ) : (
                            closeButton
                        )}
                    </div>
                )}
                {/* Body — default: scroll kept, scrollbar hidden across all modals (hide-scrollbar); flush: caller owns layout */}
                <div className={`${bodyVariant === "flush" ? "" : "px-6 py-5 overflow-y-auto max-h-[70vh] hide-scrollbar"} ${bodyClassName}`}>{children}</div>
                {/* Footer */}
                {footer && <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-grey-200 dark:border-grey-700 bg-grey-50 dark:bg-white/5">{footer}</div>}
            </div>
        </div>,
        document.body,
    );
}

export default Modal;
