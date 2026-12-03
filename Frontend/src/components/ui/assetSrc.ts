import type { StaticImageData } from "next/image";

/**
 * Resolve an imported image asset to a URL string.
 * Next.js yields a `StaticImageData` object for `import x from "./a.png"`; Vitest yields the URL string.
 * Accepting both keeps `<img src>` valid under either toolchain. O(1).
 */
export function assetSrc(asset: string | StaticImageData): string {
    return typeof asset === "string" ? asset : asset.src;
}
