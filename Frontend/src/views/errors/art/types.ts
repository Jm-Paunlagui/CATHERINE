import type { ReactNode } from "react";

/** Pre-rendered, server-compatible art for one error page. Absent slots render nothing. */
export interface ErrorArt {
    illustration?: ReactNode;
    left?: ReactNode;
    right?: ReactNode;
}

/** HTTP-style codes that have static error art. */
export type ErrorArtCode = 400 | 401 | 404 | 422 | 429 | 440 | 498 | 523;
