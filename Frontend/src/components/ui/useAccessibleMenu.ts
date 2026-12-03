import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type RefObject } from "react";

type MenuItemElement = HTMLButtonElement;

/** ARIA attributes and handlers for a button that controls a menu. */
export interface AccessibleMenuTriggerProps {
    id: string;
    type: "button";
    "aria-haspopup": "menu";
    "aria-expanded": boolean;
    "aria-controls": string;
    onClick: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

/** ARIA attributes and managed interactions for an accessible menu panel. */
export interface AccessibleMenuPanelProps {
    id: string;
    role: "menu";
    "aria-label": string;
    ref: RefObject<HTMLDivElement | null>;
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
    onBlur: (event: FocusEvent<HTMLDivElement>) => void;
    onClickCapture: (event: ReactMouseEvent<HTMLDivElement>) => void;
}

function getEnabledItems(panel: HTMLDivElement): MenuItemElement[] {
    return Array.from(panel.querySelectorAll<MenuItemElement>('[role="menuitem"]:not([aria-disabled="true"]):not(:disabled)'));
}

/**
 * Manage focus, keyboard navigation, and dismissal for a button-triggered menu.
 *
 * @param label Accessible name for the menu panel.
 * @returns State, refs, and props for the trigger and menu panel.
 * @example
 * const menu = useAccessibleMenu("Profile actions");
 */
export function useAccessibleMenu(label: string) {
    const [open, setOpen] = useState(false);
    const id = `accessible-menu-${useId()}`;
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);

    const close = useCallback((restoreFocus = false) => {
        setOpen(false);
        if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus());
    }, []);

    const focusItem = useCallback((last = false) => {
        window.requestAnimationFrame(() => {
            const items = panelRef.current ? getEnabledItems(panelRef.current) : [];
            (last ? items.at(-1) : items[0])?.focus();
        });
    }, []);

    const openMenu = useCallback(
        (last = false) => {
            setOpen(true);
            focusItem(last);
        },
        [focusItem],
    );

    const triggerProps: AccessibleMenuTriggerProps = {
        id: `${id}-trigger`,
        type: "button",
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": id,
        onClick: () => {
            if (open) close();
            else openMenu();
        },
        onKeyDown: (event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                openMenu(event.key === "ArrowUp");
            }
        },
    };

    const panelProps: AccessibleMenuPanelProps = {
        id,
        role: "menu",
        "aria-label": label,
        ref: panelRef,
        onKeyDown: (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                close(true);
                return;
            }
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const items = getEnabledItems(event.currentTarget);
            if (!items.length) return;
            const currentIndex = items.indexOf(document.activeElement as MenuItemElement);
            const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : event.key === "ArrowDown" ? (currentIndex + 1 + items.length) % items.length : (currentIndex - 1 + items.length) % items.length;
            items[nextIndex]?.focus();
        },
        onBlur: (event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close();
        },
        onClickCapture: (event) => {
            if (event.target instanceof Element && event.target.closest('[role="menuitem"]')) close(true);
        },
    };

    const rootRef = useRef<HTMLDivElement>(null);
    // Close only for pointer events outside the trigger and panel; focus remains at the user's destination.
    useEffect(() => {
        if (!open) return;
        const handlePointerDown = (event: globalThis.PointerEvent) => {
            const target = event.target as Node;
            if (!rootRef.current?.contains(target)) close();
        };
        document.addEventListener("pointerdown", handlePointerDown);
        return () => document.removeEventListener("pointerdown", handlePointerDown);
    }, [close, open]);

    return { open, rootRef, triggerRef, triggerProps, panelProps };
}
