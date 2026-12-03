"use client";

/**
 * LayoutContext — Controls the application shell layout.
 *
 * Two modes:
 *   "top"     → Traditional sticky top navbar
 *   "sidebar" → Collapsible left sidebar + slim top bar
 *
 * User preference is persisted to localStorage (layoutStore) by the setters only.
 * Falls back to NEXT_PUBLIC_LAYOUT_MODE, then "sidebar". Prerender + hydration use that env default.
 */

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { getServerLayout, readLayout, subscribeLayout, writeLayout, type LayoutMode } from "@/contexts/layout/layoutStore";

/** Shell layout mode. */
export type { LayoutMode };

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

export function LayoutProvider({ children }: { children: ReactNode }) {
    // Server/hydration pass = the build-time env default; the stored preference applies right after.
    const layout = useSyncExternalStore(subscribeLayout, readLayout, getServerLayout);
    // Sidebar overlay state — only affects tablet/mobile (< lg).
    // On desktop (lg+), the sidebar is always visible via CSS.
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const setLayout = useCallback((mode: LayoutMode) => {
        if (mode === "top" || mode === "sidebar") writeLayout(mode);
    }, []);

    const toggleSidebar = useCallback(() => setSidebarOpen((o) => !o), []);
    const toggleLayout = useCallback(() => writeLayout(readLayout() === "top" ? "sidebar" : "top"), []);

    const value = useMemo<LayoutContextValue>(() => ({ layout, setLayout, sidebarOpen, setSidebarOpen, toggleSidebar, toggleLayout }), [layout, setLayout, sidebarOpen, toggleSidebar, toggleLayout]);

    return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export function useLayout(): LayoutContextValue {
    const ctx = useContext(LayoutContext);
    if (!ctx) throw new Error("useLayout must be used within LayoutProvider");
    return ctx;
}
