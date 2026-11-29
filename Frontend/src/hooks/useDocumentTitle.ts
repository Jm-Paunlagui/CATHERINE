// @ts-nocheck — TS-MIGRATION: legacy file, not yet strictly typed. Remove this line when typed (docs/ts-migration.md).
/**
 * useDocumentTitle.js — Set document.title dynamically.
 *
 * Usage:
 *   useDocumentTitle('Admin Management');              // "Admin Management — App"
 *   useDocumentTitle('Dashboard', 'MyApp');           // "Dashboard — MyApp"
 *   useDocumentTitle('Report', undefined, true);      // keep title on unmount
 */

import { useEffect, useRef } from "react";

/**
 * Sets the browser tab title reactively.
 * On unmount, reverts to the previous title (unless `keepOnUnmount` is true).
 * Falls back to `VITE_APP_NAME` env var or `"App"` when suffix is omitted.
 *
 * @param {string} title - The page-specific title segment (e.g. "Admin Management").
 * @param {string} [suffix] - App name suffix shown after the separator.
 *   Defaults to `process.env.NEXT_PUBLIC_APP_NAME ?? "App"`.
 * @param {boolean} [keepOnUnmount=false] - When true, the title is NOT reverted on unmount.
 *   Use for root-level routes where reverting would cause a flash.
 * @returns {void}
 *
 * @example
 * // Basic usage — produces "Dashboard — App" (or VITE_APP_NAME when set)
 * useDocumentTitle("Dashboard");
 *
 * @example
 * // Custom suffix — produces "Settings — MyApp"
 * useDocumentTitle("Settings", "MyApp");
 *
 * @example
 * // Keep title on unmount (no revert)
 * useDocumentTitle("Home", undefined, true);
 */
export function useDocumentTitle(title, suffix, keepOnUnmount = false) {
    const appName = suffix ?? process.env.NEXT_PUBLIC_APP_NAME ?? "App";
    const prevTitle = useRef(document.title);

    useEffect(() => {
        if (!title) return;
        // Copy the ref value into a local at effect-setup time so the cleanup
        // below reads a value that was frozen when this effect ran, not
        // whatever `prevTitle.current` happens to hold by the time cleanup
        // actually fires (react-hooks/exhaustive-deps: "ref value will likely
        // have changed by the time this effect cleanup function runs").
        const titleToRestore = prevTitle.current;
        document.title = appName ? `${title} — ${appName}` : title;
        return () => {
            if (!keepOnUnmount) document.title = titleToRestore;
        };
    }, [title, appName, keepOnUnmount]);
}

export default useDocumentTitle;
