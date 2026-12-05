/**
 * architecture.hook.ts — state for Support → Architecture.
 *
 * Thin wrapper over the shared `useSystemMap` (components/shared/systemMap):
 * this feature only supplies its fetcher and copy.
 */

import { useSystemMap, type SystemMapData, type UseSystemMapConfig, type UseSystemMapResult } from "@/components/shared/systemMap";
import { architectureApi } from "@/features/support/architecture/architecture.api";
import type { ArchitectureText } from "@/features/support/architecture/i18n/en-US";

const config = (text: ArchitectureText["hook"]): UseSystemMapConfig => ({
    cacheKey: "architecture/map",
    fetchMap: () => architectureApi.getMap().then((r) => (r.data?.data ?? null) as SystemMapData), // envelope always carries the map; null kept for identical fallback behaviour
    downloadName: "architecture.json",
    forbiddenMessage: text.forbidden,
    loadErrorMessage: text.loadError,
});

/** @returns the shared system-map hook result, configured for Architecture */
export const useArchitecture = (text: ArchitectureText["hook"]): UseSystemMapResult => useSystemMap(config(text));

export default useArchitecture;
