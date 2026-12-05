/**
 * runtime.hook.ts — state for Support → Runtime.
 *
 * Thin wrapper over the shared `useSystemMap` (components/shared/systemMap):
 * this feature only supplies its fetcher and copy.
 */

import { useSystemMap, type SystemMapData, type UseSystemMapConfig, type UseSystemMapResult } from "@/components/shared/systemMap";
import { runtimeApi } from "@/features/support/runtime/runtime.api";
import type { RuntimeText } from "@/features/support/runtime/i18n/en-US";

const config = (text: RuntimeText["hook"]): UseSystemMapConfig => ({
    cacheKey: "architecture/runtime",
    fetchMap: () => runtimeApi.getMap().then((r) => (r.data?.data ?? null) as SystemMapData), // envelope always carries the map; null kept for identical fallback behaviour
    downloadName: "runtime.json",
    forbiddenMessage: text.forbidden,
    loadErrorMessage: text.loadError,
});

/** @returns the shared system-map hook result, configured for Runtime */
export const useRuntime = (text: RuntimeText["hook"]): UseSystemMapResult => useSystemMap(config(text));

export default useRuntime;
