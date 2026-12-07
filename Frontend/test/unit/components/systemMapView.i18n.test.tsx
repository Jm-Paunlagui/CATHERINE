import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SystemMapCopy } from "@/components/shared/systemMap/systemMap.copy";
import type { UseSystemMapResult, SystemMapReadyHook } from "@/components/shared/systemMap/useSystemMap";
import { getArchitectureText } from "@/features/support/architecture/i18n";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import SystemMapView from "@/components/shared/systemMap/SystemMapView";

const canvasProbe = vi.hoisted(() => ({ props: null as null | { hook: unknown; copy: unknown; diagram: string; diagramFallback: string } }));

vi.mock("@/components/shared/systemMap/SystemMapCanvas", () => ({
    default: (props: { hook: unknown; copy: SystemMapCopy["canvas"]; diagram: string; diagramFallback: string }) => {
        canvasProbe.props = props;
        return <div data-testid="system-map-canvas" data-copy={JSON.stringify(props.copy)} data-diagram={props.diagram} data-fallback={props.diagramFallback} />;
    },
}));

vi.mock("@/components/shared/systemMap/FlowPanel", () => ({
    default: ({ copy }: { copy: SystemMapCopy["flow"] }) => <div data-testid="flow-panel">{copy.chooseFlow}</div>,
}));

vi.mock("@/components/shared/systemMap/NodeDetails", () => ({
    default: ({ copy }: { copy: SystemMapCopy["details"] }) => <div data-testid="node-details">{copy.instructions}</div>,
}));

const map = {
    layers: [],
    nodes: [{ id: "n1", label: "Node one", layer: "app" }, { id: "n2", label: "Node two", layer: "app" }],
    edges: [{ id: "e1", source: "n1", target: "n2", kind: "calls" }],
    flows: [{ id: "f1", name: "Request", category: "API", nodes: ["n1", "n2"], steps: [] }],
    edgeKinds: {},
    layout: { columns: [], band: { layer: "app", nodes: [] } },
    meta: { mapVerifiedAt: "2026-01-02" },
};

function makeHook(overrides: Partial<UseSystemMapResult> = {}): SystemMapReadyHook {
    return {
        map,
        loading: false,
        apiError: null,
        flow: null,
        stepIdx: -1,
        selectedId: null,
        tab: "flows",
        setTab: vi.fn(),
        focus: null,
        search: "",
        setSearch: vi.fn(),
        matches: [],
        focusMatches: vi.fn(),
        hiddenLayers: new Set(),
        toggleLayer: vi.fn(),
        playing: false,
        selectNode: vi.fn(),
        enterFlow: vi.fn(),
        goStep: vi.fn(),
        nextStep: vi.fn(),
        prevStep: vi.fn(),
        togglePlay: vi.fn(),
        showPath: vi.fn(),
        clear: vi.fn(),
        fitAll: vi.fn(),
        downloadJson: vi.fn(),
        nodeById: {},
        layerById: {},
        layerTone: {},
        kindTone: {},
        adj: {},
        flowsByNode: {},
        geometry: { pos: {}, world: { w: 1, h: 1 }, regions: [] },
        endpointCount: 0,
        ...overrides,
    } as SystemMapReadyHook;
}

const copy = getArchitectureText("fr").systemMap;

function renderMap(ui: ReactElement) {
    return render(
        <LocaleProvider locale="fr" dict={getDictionary("fr")}>
            {ui}
        </LocaleProvider>,
    );
}

describe("SystemMapView localized copy contract", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        canvasProbe.props = null;
    });

    it("shows a localized loading status and skeleton before the map arrives", () => {
        const noun = getArchitectureText("fr").noun;
        const hook = makeHook({ map: null, geometry: undefined, loading: true });

        const { container } = renderMap(<SystemMapView hook={hook} copy={copy} title="Architecture" subtitle="Subtitle" noun={noun} />);

        expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
        expect(screen.getByText(copy.header.loading.replace("{noun}", noun))).toBeInTheDocument();
        expect(container.querySelectorAll(".rounded-surface")).toHaveLength(2);
    });

    it("uses localized error-title copy while preserving the API's error message", () => {
        const noun = getArchitectureText("fr").noun;
        const hook = makeHook({ map: null, geometry: undefined, apiError: { message: "API detail" } as UseSystemMapResult["apiError"] });

        renderMap(<SystemMapView hook={hook} copy={copy} title="Architecture" subtitle="Subtitle" noun={noun} />);

        expect(screen.getByText(copy.header.loadErrorTitle.replace("{noun}", noun))).toBeInTheDocument();
        expect(screen.getByText("API detail")).toBeInTheDocument();
    });

    it("renders localized loaded copy and forwards the correct copy to the canvas, flow panel, and details", () => {
        const hook = makeHook();
        const { rerender } = renderMap(<SystemMapView hook={hook} copy={copy} title="Architecture" subtitle="Subtitle" noun={getArchitectureText("fr").noun} />);

        expect(screen.getByRole("heading", { name: "Architecture" })).toBeInTheDocument();
        expect(screen.getByText("Subtitle")).toBeInTheDocument();
        expect(screen.getByText(copy.header.nodesCount.replace("{count}", "2"))).toBeInTheDocument();
        expect(screen.getByText(copy.header.edgesCount.replace("{count}", "1"))).toBeInTheDocument();
        expect(screen.getByText(copy.header.flowsCount.replace("{count}", "1"))).toBeInTheDocument();
        expect(screen.getByTitle(copy.header.verifiedTitle)).toHaveTextContent(copy.header.verified.replace("{date}", map.meta.mapVerifiedAt));
        expect(screen.getByRole("button", { name: copy.header.downloadJson })).toBeInTheDocument();
        expect(screen.getByRole("region", { name: copy.header.diagram })).toBeInTheDocument();
        expect(screen.getByRole("complementary", { name: copy.header.rail })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: new RegExp(copy.header.flowsTab) })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: copy.header.detailsTab })).toBeInTheDocument();
        expect(screen.getByTestId("system-map-canvas")).toHaveAttribute("data-copy", JSON.stringify(copy.canvas));
        expect(screen.getByTestId("system-map-canvas")).toHaveAttribute("data-diagram", copy.header.diagram);
        expect(screen.getByTestId("system-map-canvas")).toHaveAttribute("data-fallback", copy.header.diagramFallback);
        expect(canvasProbe.props?.hook).toBe(hook);
        expect((canvasProbe.props?.hook as SystemMapReadyHook).setSearch).toBe(hook.setSearch);
        expect((canvasProbe.props?.hook as SystemMapReadyHook).selectNode).toBe(hook.selectNode);
        expect(canvasProbe.props).toMatchObject({ copy: copy.canvas, diagram: copy.header.diagram, diagramFallback: copy.header.diagramFallback });
        expect(screen.getByTestId("flow-panel")).toHaveTextContent(copy.flow.chooseFlow);

        fireEvent.click(screen.getByRole("button", { name: copy.header.detailsTab }));
        expect(hook.setTab).toHaveBeenCalledWith("details");

        rerender(
            <LocaleProvider locale="fr" dict={getDictionary("fr")}>
                <SystemMapView hook={{ ...hook, tab: "details" }} copy={copy} title="Architecture" subtitle="Subtitle" noun={getArchitectureText("fr").noun} />
            </LocaleProvider>,
        );
        expect(screen.getByTestId("node-details")).toHaveTextContent(copy.details.instructions);
    });
});
