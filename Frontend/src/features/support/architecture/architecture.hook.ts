// @ts-nocheck — TS-MIGRATION: legacy file, not yet strictly typed. Remove this line when typed (docs/ts-migration.md).
/**
 * architecture.hook.js — state for Support → Architecture.
 *
 * Thin wrapper over the shared `useSystemMap` (components/shared/systemMap):
 * this feature only supplies its fetcher and copy.
 */

import { useSystemMap } from "@/components/shared/systemMap";
import { architectureApi } from "@/features/support/architecture/architecture.api";

const CONFIG = {
    cacheKey: "architecture/map",
    fetchMap: () => architectureApi.getMap().then((r) => r.data?.data ?? null),
    downloadName: "architecture.json",
    forbiddenMessage: "The architecture map is available to Super Admins only.",
    loadErrorMessage: "Failed to load the architecture map.",
};

/** @returns {object} see useSystemMap */
export const useArchitecture = () => useSystemMap(CONFIG);

export default useArchitecture;
