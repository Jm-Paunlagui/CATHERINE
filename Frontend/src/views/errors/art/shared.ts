/**
 * Rounds trig-derived SVG coordinates to 2 decimals. Math.sin/cos may differ in the last ulp between the
 * server (SSR) and the browser, which prints as a different attribute string and trips a hydration warning.
 */
export const round2 = (n: number): number => Math.round(n * 100) / 100;

/** WCAG 2.2.2: decorative motion that starts on its own may run at most ~5 s. */
export const DECOR_LOOP_CAP_S = 5;

/** Period (s) of a capped decorative loop: a cycle longer than the cap is compressed to the cap. */
export const loopDur = (periodS: number): number => Math.min(periodS, DECOR_LOOP_CAP_S);

/** Whole iterations that fit the cap (at least 1), so a symmetric keyframe ends on its rest pose. */
export const loopCount = (periodS: number): number => Math.max(1, Math.floor(DECOR_LOOP_CAP_S / periodS + 1e-9));
