/**
 * chartBase.ts — `chartBase` from `@/utils/chartDefaults`, typed as `ApexOptions`.
 *
 * The defaults literal widens its enum-like fields (`animations.easing`, `tooltip.theme`,
 * `stroke.curve`) to `string`, which ApexCharts' published types reject. The values ARE valid
 * Apex options, so the wrapper charts read them through this one cast instead of repeating it
 * (or loosening every chart's options to `any`).
 */

import type { ApexOptions } from "apexcharts";
import { chartBase as rawChartBase } from "@/utils/chartDefaults";

export const chartBase = rawChartBase as ApexOptions;
