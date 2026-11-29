/**
 * systemMap.types.ts — the data contract of the Support system maps (Architecture, Runtime).
 *
 * `SystemMapData` is the `data` of the API envelope (`GET support/architecture` / `…/runtime`).
 * `validateMap` (systemMapLayout.ts) checks a payload structurally before anything is drawn, so
 * the drawing code can rely on these shapes once a map has passed it.
 */

/** A horizontal grouping of nodes (one shaded region of the diagram). */
export interface SystemMapLayer {
    id: string;
    label: string;
    description?: string;
    /** Hex the API ships for standalone JSON; the page never paints with it. */
    color?: string;
}

export interface SystemMapNode {
    id: string;
    label: string;
    subtitle?: string;
    description?: string;
    /** `SystemMapLayer.id`. */
    layer: string;
    files?: string[] | null;
    /** `"GET /path"` strings. */
    endpoints?: string[] | null;
}

export interface SystemMapEdge {
    id: string;
    /** `SystemMapNode.id`. */
    source: string;
    /** `SystemMapNode.id`. */
    target: string;
    /** Key of `SystemMapData.edgeKinds`. */
    kind: string;
    label?: string;
}

export interface SystemMapEdgeKind {
    label: string;
    /** Hex the API ships for standalone JSON; the page never paints with it. */
    color?: string;
}

export interface SystemMapFlowStep {
    /** 1-based number shown on the diagram. */
    step: number;
    /** `SystemMapEdge.id` this step travels. */
    edge: string;
    from: string;
    to: string;
    action: string;
    detail?: string;
    /** The response travels target → source. */
    reverse?: boolean;
}

export interface SystemMapFlow {
    id: string;
    name: string;
    category: string;
    summary?: string;
    /** Runtime: the server-simulation stage that exercises the flow. */
    ref?: string;
    nodes: string[];
    edges?: string[];
    steps: SystemMapFlowStep[];
}

export interface SystemMapColumn {
    layer: string;
    nodes: string[];
}

export interface SystemMapBandNode {
    id: string;
    col: number;
}

/** Diagram placement: grid columns plus an optional band under them. */
export interface SystemMapLayoutSpec {
    columns: SystemMapColumn[];
    band: { layer: string; nodes: SystemMapBandNode[] };
}

export interface SystemMapMeta {
    title?: string;
    /** Date the map was last checked against the code. */
    mapVerifiedAt?: string;
    [key: string]: unknown;
}

export interface SystemMapData {
    layers: SystemMapLayer[];
    nodes: SystemMapNode[];
    edges: SystemMapEdge[];
    flows: SystemMapFlow[];
    edgeKinds: Record<string, SystemMapEdgeKind>;
    layout: SystemMapLayoutSpec;
    meta: SystemMapMeta;
}

/** Colour tone for a layer or an edge kind (see systemMapTones.ts). */
export interface SystemMapTone {
    name: string;
    /** Family anchor: dots, bars, tinted backgrounds. */
    fill: string;
    /** Contrast-safe foreground: text and strokes. */
    text: string;
    /** Foreground for a SOLID fill. */
    onFill: string;
    /** Repeat of an earlier tone — draw the stroke dashed. */
    dashed: boolean;
}

/** Position of one node in world units. */
export interface NodePos {
    x: number;
    y: number;
    col: number;
    row: number;
    band: "main" | "runtime";
}

/** One shaded layer region. */
export interface MapRegion {
    layer: string;
    x: number;
    y: number;
    w: number;
    h: number;
    labelX: number;
    labelY: number;
}

export interface MapGeometry {
    pos: Record<string, NodePos>;
    world: { w: number; h: number };
    regions: MapRegion[];
}

export type Point = [number, number];

/** A cubic bezier plus its SVG path string. */
export interface EdgeGeometry {
    d: string;
    p0: Point;
    c1: Point;
    c2: Point;
    p3: Point;
}

export interface BBox {
    x: number;
    y: number;
    w: number;
    h: number;
}

/** id → incident edges. */
export interface Adjacency {
    out: SystemMapEdge[];
    in: SystemMapEdge[];
}

export type EdgeState = "hl" | "flow" | "cur" | "dim";

export interface MapHighlight {
    dimNodes: Set<string>;
    curNodes: Set<string>;
    edgeState: Map<string, EdgeState>;
    current: SystemMapFlowStep | null;
}

export interface StepBadge {
    step: number;
    index: number;
    edge: string;
    x: number;
    y: number;
}
