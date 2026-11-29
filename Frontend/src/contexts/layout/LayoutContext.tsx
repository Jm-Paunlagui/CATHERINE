/**
 * LayoutContext — Controls the application shell layout.
 *
 * Two modes:
 *   "top"     → Traditional sticky top navbar
 *   "sidebar" → Collapsible left sidebar + slim top bar
 *
 * User preference is persisted to localStorage under LAYOUT_KEY.
 * Falls back to VITE_LAYOUT_MODE env var, then "sidebar".
 */

import { createContext, useCallback, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

/** Shell layout mode. */
export type LayoutMode = "top" | "sidebar";

/** Value exposed by LayoutContext / `useLayout()`. */
export interface LayoutContextValue {
    layout: LayoutMode;
    setLayout: (mode: LayoutMode) => void;
    sidebarOpen: boolean;
    setSidebarOpen: Dispatch<SetStateAction<boolean>>;
    toggleSidebar: () => void;
    toggleLayout: () => void;
}

const LayoutContext = createContext<LayoutContextValue | null>(null);

const LAYOUT_KEY = "aumovio-layout";
const ENV_DEFAULT: LayoutMode = process.env.NEXT_PUBLIC_LAYOUT_MODE === "top" ? "top" : "sidebar";

function loadLayout(): LayoutMode {
    try {
        const stored = localStorage.getItem(LAYOUT_KEY);
        if (stored === "top" || stored === "sidebar") return stored;
    } catch {
        /* localStorage unavailable (private mode / SSR) — fall through to default */
    }
    return ENV_DEFAULT;
}

export function LayoutProvider({ children }: { children: ReactNode }) {
    const [layout, setLayoutState] = useState<LayoutMode>(loadLayout);
    // Sidebar overlay state — only affects tablet/mobile (< lg).
    // On desktop (lg+), the sidebar is always visible via CSS.
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        try {
            localStorage.setItem(LAYOUT_KEY, layout);
        } catch {
            /* localStorage unavailable (private mode / SSR) — preference not persisted */
        }
    }, [layout]);

    const setLayout = useCallback((mode: LayoutMode) => {
        if (mode === "top" || mode === "sidebar") setLayoutState(mode);
    }, []);

    const toggleSidebar = useCallback(() => setSidebarOpen((o) => !o), []);
    const toggleLayout = useCallback(() => setLayoutState((l) => (l === "top" ? "sidebar" : "top")), []);

    return (
        <LayoutContext.Provider
            value={{
                layout,
                setLayout,
                sidebarOpen,
                setSidebarOpen,
                toggleSidebar,
                toggleLayout,
            }}
        >
            {children}
        </LayoutContext.Provider>
    );
}

export function useLayout(): LayoutContextValue {
    const ctx = useContext(LayoutContext);
    if (!ctx) throw new Error("useLayout must be used within LayoutProvider");
    return ctx;
}
