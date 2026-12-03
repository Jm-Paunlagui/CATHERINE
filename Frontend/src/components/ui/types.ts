import type { ComponentType, SVGProps } from "react";

/** Any icon component taking SVG props (Heroicons, custom SVG wrappers). */
export type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;
