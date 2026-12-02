/**
 * architecture.api.ts — HTTP calls for Support → Architecture.
 *
 * The map is served by the API behind a SUPER_ADMIN-only route and is NEVER
 * copied into this bundle or `public/`: a static asset has no auth check, so a
 * bundled copy would hand every visitor the map the route exists to protect.
 * The server sends `Cache-Control: private, no-store`; the only cache is the
 * in-memory `useRequest` entry for the session.
 */

import type { AxiosResponse } from "axios";

import httpClient from "@/lib/http/HttpClient";
import type { SystemMapData } from "@/components/shared/systemMap";
import type { ApiSuccess } from "@/types/api";

export const architectureApi = {
    /**
     * The whole map: meta, layers, edgeKinds, nodes, edges, flows, layout.
     *
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    getMap: (): Promise<AxiosResponse<ApiSuccess<SystemMapData>>> => httpClient.get<ApiSuccess<SystemMapData>>("architecture"),
};

export default architectureApi;
