/**
 * systemMap — tier-3 shared engine for the Support system-map pages
 * (Architecture, Runtime): diagram, flow player, node details and their state.
 */

export { SystemMapView } from "@/components/shared/systemMap/SystemMapView";
export { useSystemMap } from "@/components/shared/systemMap/useSystemMap";
export * from "@/components/shared/systemMap/systemMapLayout";
export * from "@/components/shared/systemMap/systemMap.types";
export type { SystemMapViewProps } from "@/components/shared/systemMap/SystemMapView";
export type { UseSystemMapConfig, UseSystemMapResult, SystemMapReadyHook, SystemMapDerived, MapFocus, FocusMode, SystemMapTab } from "@/components/shared/systemMap/useSystemMap";
