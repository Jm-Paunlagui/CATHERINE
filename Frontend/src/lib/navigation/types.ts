import type { AppRoutes } from "../../../.next/types/routes";
import type { SafeReturnTo } from "@/utils/returnTo";

type StripLocale<Route extends string> = Route extends `/[lang]${infer Rest}` ? (Rest extends "" ? "/" : Rest) : never;
type GeneratedAppPath = StripLocale<Extract<AppRoutes, `/[lang]${string}`>>;

/** Locale-free internal path derived from Next's generated route tree. */
export type AppPath = GeneratedAppPath | `${GeneratedAppPath}?${string}` | `${GeneratedAppPath}#${string}`;

/** Internal path that has passed the return-to same-origin and blocked-route checks. */
export type NavigationPath = AppPath | SafeReturnTo;

/** Link target accepted by the locale-aware Link wrapper. */
export type LinkTarget = NavigationPath | `https://${string}` | `mailto:${string}` | `tel:${string}` | `#${string}` | `?${string}`;
