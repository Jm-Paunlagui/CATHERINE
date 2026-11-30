/**
 * Rounds trig-derived SVG coordinates to 2 decimals. Math.sin/cos may differ in the last ulp between the
 * server (SSR) and the browser, which prints as a different attribute string and trips a hydration warning.
 */
export const round2 = (n: number): number => Math.round(n * 100) / 100;
