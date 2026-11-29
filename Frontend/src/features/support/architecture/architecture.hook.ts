/**
 * architecture.hook.js — state for Support → Architecture.
 *
 * Thin wrapper over the shared `useSystemMap` (components/shared/systemMap):
 * this feature only supplies its fetcher and copy.
 */

import { useSystemMap, type SystemMapData, type UseSystemMapConfig, type UseSystemMapResult } from "@/components/shared/systemMap";
import { architectureApi } from "@/features/support/architecture/architecture.api";

const CONFIG: UseSystemMapConfig = {
    cacheKey: "architecture/map",
    fetchMap: () => architectureApi.getMap().then((r) => (r.data?.data ?? null) as SystemMapData), // envelope always carries the map; null kept for identical fallback behaviour
    downloadName: "architecture.json",
    forbiddenMessage: "The architecture map is available to Super Admins only.",
    loadErrorMessage: "Failed to load the architecture map.",
};

/** @returns the shared system-map hook result, configured for Architecture */
export const useArchitecture = (): UseSystemMapResult => useSystemMap(CONFIG);

export default useArchitecture;
