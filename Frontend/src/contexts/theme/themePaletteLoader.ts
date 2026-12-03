type PaletteModule = typeof import("@/features/personalize/personalize.palettes");

let paletteModulePromise: Promise<PaletteModule> | null = null;

/**
 * Load the palette registry on demand and share its in-flight request.
 *
 * @returns Loaded palette registry.
 * @throws Re-throws a chunk loading error and clears the failed cache so a later call can retry.
 * @example
 * const { applyPaletteVars } = await loadPaletteModule();
 */
export function loadPaletteModule(): Promise<PaletteModule> {
    if (!paletteModulePromise) {
        paletteModulePromise = import("@/features/personalize/personalize.palettes").catch((error: unknown) => {
            paletteModulePromise = null;
            throw error;
        });
    }

    return paletteModulePromise;
}
