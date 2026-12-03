"use client";

/**
 * VersionContext — app-wide "current version" resolved from Version History.
 *
 * The navbar/sidebar badge should always match the newest entry on the Version
 * History page rather than a hand-maintained constant. This provider fetches the
 * latest changelog entry once on mount and exposes its version; the release
 * stage is then inferred from that version's semver pre-release tag (so the number
 * and the stage badge always agree — e.g. "1.17.12" → Stable, "1.18.0-beta.1" → Beta).
 *
 * Resolution uses the PUBLIC changelog endpoint (`changelog/public/latest`, falling
 * back to `changelog/public` on an older API), not the authenticated one, so the
 * badge is correct on every page — including anonymous ones — without waiting
 * for the user to sign in.
 *
 * Fallback: if the request fails, it falls back to the build-time config values
 * from src/config/appVersion.ts (NEXT_PUBLIC_APP_VERSION / package.json + NEXT_PUBLIC_APP_STAGE),
 * and is retried on navigation until it resolves.
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { useLocation } from "@/lib/navigation";

import { APP_STAGE, APP_VERSION, parseStageFromVersion, type StageId } from "@/config/appVersion";
import { httpStatusOf, type ApiSuccess } from "@/types/api";
import { changelogApi } from "@/features/support/changelog/changelog.api";

/** Value exposed by VersionContext / `useVersion()`. */
export interface VersionContextValue {
    version: string;
    stage: StageId;
    resolved: boolean;
    refresh: () => Promise<void>;
}

/** Subset of a changelog entry this context reads. */
interface ChangelogVersionEntry {
    version?: string;
}

const VersionContext = createContext<VersionContextValue | null>(null);

const FALLBACK: VersionContextValue = { version: APP_VERSION, stage: APP_STAGE, resolved: false, refresh: async () => {} };

const STORAGE_KEY = "app_ver";

// Read the last-known version from sessionStorage so that a page refresh shows
// the correct version immediately instead of flashing the build-time fallback
// ("1.0.0" from package.json) until the API fetch completes.
// sessionStorage is tab-scoped — cleared when the tab closes, so the next fresh
// session always re-validates against the API.
function readStoredVersion(): string | null {
    try {
        return sessionStorage.getItem(STORAGE_KEY) || null;
    } catch {
        return null;
    }
}

function writeStoredVersion(v: string): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, v);
    } catch {
        // quota exceeded or private-browsing restriction — silent no-op
    }
}

/**
 * Version of the newest public changelog entry, or undefined when there is none.
 *
 * Reads `changelog/public/latest` (one entry, ~1 KB) instead of the whole public
 * list (~540 KB) — the server guarantees its `data` equals the list's `data[0]`.
 * A 404 means the API predates that route, so it falls back to the full list:
 * deploying this UI before the API changes nothing. Any other failure throws,
 * exactly as the single list read did.
 *
 * @returns {Promise<string|undefined>}
 */
async function fetchLatestVersion(): Promise<string | undefined> {
    try {
        const res = (await changelogApi.latestPublic()) as { data?: Partial<ApiSuccess<ChangelogVersionEntry | null>> };
        return res.data?.data?.version;
    } catch (err: unknown) {
        if (httpStatusOf(err) !== 404) throw err;
        const res = (await changelogApi.listPublic()) as { data?: Partial<ApiSuccess<ChangelogVersionEntry[]>> };
        return res.data?.data?.[0]?.version;
    }
}

// Module-scoped cache: initialised from sessionStorage so page refreshes see
// the real version immediately. Shared across navigations; cleared on tab close.
let cachedVersion = readStoredVersion();

export function VersionProvider({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    const [version, setVersion] = useState(cachedVersion ?? APP_VERSION);
    const [resolved, setResolved] = useState(Boolean(cachedVersion));
    // initFiredRef persists across React Strict Mode's artificial unmount/remount,
    // so the double-invocation in dev never launches a second in-flight request.
    const initFiredRef = useRef(false);

    useEffect(() => {
        if (cachedVersion || initFiredRef.current) return;
        initFiredRef.current = true;

        // The changelog GET endpoint is PUBLIC — no auth required. Fetch
        // immediately so the version badge is correct on every page, including
        // the home page and login screen, without waiting for authentication.
        (async () => {
            try {
                const latest = await fetchLatestVersion();
                if (latest) {
                    const v = String(latest).trim();
                    cachedVersion = v;
                    writeStoredVersion(v);
                    setVersion(v);
                    setResolved(true);
                }
            } catch {
                initFiredRef.current = false; // allow retry on next navigation
            }
        })();
    }, [pathname]);

    // Force a re-resolve of the current version from the API and update the
    // module cache + sessionStorage. Call this after a release-train action
    // (promote / cut / open) so the navbar/sidebar badge flips immediately
    // instead of waiting for the tab to close.
    const refresh = useCallback(async () => {
        try {
            const latest = await fetchLatestVersion();
            if (latest) {
                const v = String(latest).trim();
                cachedVersion = v;
                writeStoredVersion(v);
                setVersion(v);
                setResolved(true);
            }
        } catch {
            // keep the current value on failure — non-fatal
        }
    }, []);

    // Stage source of truth = the shown version's pre-release tag. When still on
    // the config fallback, defer to the build-time stage so dev builds read
    // "Developer Preview" until the real version resolves.
    // Prerender and the hydration pass show the build-time values (the cached sessionStorage version
    // does not exist at build time); the resolved value applies right after hydration.
    const hydrated = useHydrated();
    const shownVersion = hydrated ? version : APP_VERSION;
    const shownResolved = hydrated && resolved;
    const stage: StageId = shownResolved ? (parseStageFromVersion(shownVersion) ?? "stable") : APP_STAGE;

    return <VersionContext.Provider value={{ version: shownVersion, stage, resolved: shownResolved, refresh }}>{children}</VersionContext.Provider>;
}

/**
 * @returns the current version context value; falls back to build-time values outside the provider.
 */
export function useVersion(): VersionContextValue {
    return useContext(VersionContext) ?? FALLBACK;
}
