/**
 * SystemMapView.tsx — the shared page body for the Support system maps
 * (Architecture, Runtime): header with counts and Download JSON, the diagram,
 * and a Flows / Details rail (stacked below on mobile).
 *
 * Tier-3 shared: each feature view calls its own hook in one line and renders
 * `<SystemMapView hook={hook} … />`. Keyboard: ← / → step, Space play/pause,
 * Esc clear.
 */

import { useEffect } from "react";
import { ANIMATE_FADE_IN_UP, ANIM_DELAY_0, BASE_COLOR_BG, BASE_COLOR_TEXT, STANDARD_BORDER, PAGE_GUTTER } from "@/assets/styles/pre-set-styles";
import ErrorBoundary from "@/components/feedback/ErrorBoundary";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import "@/components/shared/systemMap/systemMap.css";
import FlowPanel from "@/components/shared/systemMap/FlowPanel";
import NodeDetails from "@/components/shared/systemMap/NodeDetails";
import SystemMapCanvas from "@/components/shared/systemMap/SystemMapCanvas";
import type { SystemMapCopy } from "@/components/shared/systemMap/systemMap.copy";
import { isSystemMapReady, type SystemMapReadyHook, type UseSystemMapResult } from "@/components/shared/systemMap/useSystemMap";
import { formatText } from "@/i18n/format";

/** Keyboard shortcuts. Ignored while typing in a field. */
function useShortcuts(hook: UseSystemMapResult): void {
    const { flow, nextStep, prevStep, togglePlay, clear } = hook;
    useEffect(() => {
        const onKey = (e: KeyboardEvent): void => {
            const target = e.target as HTMLElement | null;
            if (target?.closest?.("input, textarea, select, [contenteditable='true']")) {
                if (e.key === "Escape") target.blur?.();
                return;
            }
            if (e.key === "Escape") return clear();
            if (!flow) return;
            if (e.key === "ArrowRight") {
                e.preventDefault();
                nextStep();
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                prevStep();
            } else if (e.key === " " && !target?.closest?.("button")) {
                e.preventDefault();
                togglePlay();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [flow, nextStep, prevStep, togglePlay, clear]);
}

/**
 * @param {object} props
 * @param {object} props.hook      - from useSystemMap (via useArchitecture / useRuntime)
 * @param {string} props.title     - page heading
 * @param {string} props.subtitle  - one line under the heading
 * @param {string} props.noun      - what the map is called in loading/error copy, e.g. "architecture map"
 */
export interface SystemMapViewProps {
    /** From useSystemMap (via useArchitecture / useRuntime). */
    hook: UseSystemMapResult;
    /** Page heading. */
    title: string;
    /** One line under the heading. */
    subtitle: string;
    /** What the map is called in loading/error copy, e.g. "architecture map". */
    noun: string;
    /** Frozen, route-owned UI copy. */
    copy: SystemMapCopy;
}

export function SystemMapView({ hook, title, subtitle, noun, copy }: SystemMapViewProps) {
    useShortcuts(hook);
    const map = hook.map;
    const ready: SystemMapReadyHook | null = isSystemMapReady(hook) ? hook : null;

    const panelHeight = "lg:h-[calc(var(--app-scroll-h,100vh)-10rem)] lg:min-h-[520px]";

    return (
        <ErrorBoundary>
            <div className={`${PAGE_GUTTER} py-4 md:py-6 flex flex-col gap-4 animate-page-enter`}>
                {/* ── Header ─────────────────────────────────────────────── */}
                <div className={`flex flex-wrap items-start justify-between gap-4 ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                    <div>
                        <h1 className={`text-xl font-bold ${BASE_COLOR_TEXT}`}>{title}</h1>
                        <p className={`text-sm ${BASE_COLOR_TEXT} opacity-60`}>{subtitle}</p>
                    </div>
                    {map && (
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="grey" size="xs" pill>
                                {formatText(copy.header.nodesCount, { count: map.nodes.length })}
                            </Badge>
                            <Badge variant="grey" size="xs" pill>
                                {formatText(copy.header.edgesCount, { count: map.edges.length })}
                            </Badge>
                            <Badge variant="grey" size="xs" pill>
                                {formatText(copy.header.flowsCount, { count: map.flows.length })}
                            </Badge>
                            {(hook.endpointCount ?? 0) > 0 && (
                                <Badge variant="grey" size="xs" pill>
                                    {formatText(copy.header.endpointsCount, { count: hook.endpointCount ?? 0 })}
                                </Badge>
                            )}
                            <Badge variant="blue" size="xs" pill title={copy.header.verifiedTitle}>
                                {formatText(copy.header.verified, { date: map.meta?.mapVerifiedAt ?? "" })}
                            </Badge>
                            <Button variant="outline" size="sm" onClick={hook.downloadJson} title={copy.header.downloadJsonTitle}>
                                {copy.header.downloadJson}
                            </Button>
                        </div>
                    )}
                </div>

                {hook.apiError && (
                    <Alert variant="danger" title={formatText(copy.header.loadErrorTitle, { noun })}>
                        {hook.apiError.message}
                    </Alert>
                )}

                {hook.loading && !map && (
                    <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col lg:flex-row gap-4">
                        <span className="sr-only">{formatText(copy.header.loading, { noun })}</span>
                        <Skeleton className="h-[60vh] flex-1 rounded-surface" />
                        <Skeleton className="h-[60vh] w-full lg:w-[400px] rounded-surface" />
                    </div>
                )}

                {map && ready && (
                    <div className="flex flex-col lg:flex-row gap-4">
                        <section aria-label={copy.header.diagram} className={`h-[62vh] min-h-[420px] flex-1 min-w-0 rounded-surface ${STANDARD_BORDER} ${panelHeight}`}>
                            <SystemMapCanvas hook={ready} copy={copy.canvas} diagram={copy.header.diagram} diagramFallback={copy.header.diagramFallback} />
                        </section>

                        {/* Rail = a pinned region (tabs, and inside FlowPanel the flow
                            title + player controls) over ONE scrolling region. The
                            controls are never `sticky` inside the scroller, so no
                            step can slide underneath them and the tabs never
                            scroll away. Tabs renders the nav (its empty content
                            slot is the gap below it); the panel is rendered here
                            so it can take the remaining height. */}
                        <aside aria-label={copy.header.rail} className={`flex w-full lg:w-[400px] shrink-0 flex-col lg:overflow-hidden rounded-surface ${BASE_COLOR_BG} ${STANDARD_BORDER} ${panelHeight}`}>
                            <div className="shrink-0 px-4 pt-4">
                                <Tabs
                                    variant="pill"
                                    fullWidth
                                    activeTab={hook.tab}
                                    onChange={(id: string) => hook.setTab(id === "details" ? "details" : "flows")}
                                    tabs={[
                                        { id: "flows", label: copy.header.flowsTab, badge: map.flows.length, content: null },
                                        { id: "details", label: copy.header.detailsTab, content: null },
                                    ]}
                                />
                            </div>
                            <div className="flex min-h-0 flex-1 flex-col">
                                {hook.tab === "details" ? (
                                    <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
                                        <NodeDetails hook={ready} copy={copy.details} />
                                    </div>
                                ) : (
                                    <FlowPanel hook={ready} copy={copy.flow} />
                                )}
                            </div>
                        </aside>
                    </div>
                )}
            </div>
        </ErrorBoundary>
    );
}

export default SystemMapView;
