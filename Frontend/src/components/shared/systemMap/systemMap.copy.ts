/**
 * Frozen English copy contract for the shared Architecture and Runtime maps.
 * API-owned map, node, flow, step, file, endpoint, and error content is not
 * represented here.
 */
export interface SystemMapCopy {
    readonly header: {
        readonly nodesCount: string;
        readonly edgesCount: string;
        readonly flowsCount: string;
        readonly endpointsCount: string;
        readonly verified: string;
        readonly verifiedTitle: string;
        readonly downloadJson: string;
        readonly downloadJsonTitle: string;
        readonly loadErrorTitle: string;
        readonly loading: string;
        readonly diagram: string;
        readonly diagramFallback: string;
        readonly rail: string;
        readonly flowsTab: string;
        readonly detailsTab: string;
    };
    readonly canvas: {
        readonly searchPlaceholder: string;
        readonly zoomOut: string;
        readonly zoomIn: string;
        readonly fitAll: string;
        readonly fitAllTitle: string;
        readonly clear: string;
        readonly clearTitle: string;
        readonly layers: string;
    };
    readonly flow: {
        readonly chooseFlow: string;
        readonly stepsCount: string;
        readonly allFlows: string;
        readonly refTitle: string;
        readonly previousStep: string;
        readonly previousStepTitle: string;
        readonly nextStep: string;
        readonly nextStepTitle: string;
        readonly play: string;
        readonly pause: string;
        readonly playPauseTitle: string;
        readonly stepPosition: string;
        readonly showPath: string;
        readonly stepsAria: string;
    };
    readonly details: {
        readonly instructions: string;
        readonly files: string;
        readonly endpointsCount: string;
        readonly inFlows: string;
        readonly outgoingCount: string;
        readonly incomingCount: string;
        readonly none: string;
    };
}
