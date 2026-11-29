/**
 * runtime.hook.js — state for Support → Runtime.
 *
 * Thin wrapper over the shared `useSystemMap` (components/shared/systemMap):
 * this feature only supplies its fetcher and copy.
 */

import { useSystemMap, type SystemMapData, type UseSystemMapConfig, type UseSystemMapResult } from "@/components/shared/systemMap";
import { runtimeApi } from "@/features/support/runtime/runtime.api";

const CONFIG: UseSystemMapConfig = {
    cacheKey: "architecture/runtime",
    fetchMap: () => runtimeApi.getMap().then((r) => (r.data?.data ?? null) as SystemMapData), // envelope always carries the map; null kept for identical fallback behaviour
    downloadName: "runtime.json",
    forbiddenMessage: "The runtime map is available to Super Admins only.",
    loadErrorMessage: "Failed to load the runtime map.",
};

/** @returns the shared system-map hook result, configured for Runtime */
export const useRuntime = (): UseSystemMapResult => useSystemMap(CONFIG);

export default useRuntime;
