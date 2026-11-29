/**
 * @fileoverview HTTP API layer for the Integrity Center feature (SUPER_ADMIN only).
 * All calls go through httpClient — never direct Axios (CWE-352). No state, no React.
 *
 * The SSE live-tail uses the native EventSource API (Axios cannot do SSE); it is
 * opened with withCredentials so the browser attaches the HTTP-only JWT cookie.
 *
 * Backend base: /api/v1/integrity. httpClient prepends /api/v1/, so paths omit it.
 *
 * Endpoints:
 *   GET  integrity/tables                 → { data: { tables: [{ key, label, pk, filters, enums, live }] } }
 *   GET  integrity/:table/filter-options  → { data: { options: { <enumKey>: [{ value, label }] } } }
 *   GET  integrity/:table/tamper?...      → { data: { rows, total, page, limit, rowsScanned, truncated, scannedAt } }
 *   GET  integrity/:table/browse?...      → { data: { rows, total, page, limit, tamperedInScope } }
 *   GET  integrity/:table/export?...      → { data: { rows, total, truncated, sweepTruncated } }
 *   POST integrity/:table/rescan          → { data: { ...same as tamper } }
 *   GET  integrity/stream?table=...       (SSE — tables registered with `live: true`)
 *
 * Query params: the table's registered filter keys, plus `from` / `to` (date
 * range on the table's `date` column), `page`, `limit`.
 */

import type { AxiosResponse } from "axios";
import httpClient from "@/lib/http/HttpClient";
import type { ApiSuccess } from "@/types/api";
import { API_BASE_URL_TRIMMED } from "@/config/apiBase";
import { SERVER_STATUS_KIND, reportServerStatus } from "@/utils/serverStatus";

/** Integrity verdict carried on each row. */
export type IntegrityVerdict = "VERIFIED" | "TAMPERED";

/** One catalog entry (registered table). */
export interface IntegrityTableConfig {
    key: string;
    label: string;
    pk: string;
    filters: string[];
    enums: string[];
    live: boolean;
}

/** One dropdown option. */
export interface IntegrityEnumOption {
    value: string;
    label: string;
}

/** Enum filter key → its DB-sourced options. */
export type IntegrityEnumOptions = Record<string, IntegrityEnumOption[]>;

/** One table row: backend projection (arbitrary columns) plus the verdict. */
export type IntegrityRow = Record<string, unknown> & { integrity?: IntegrityVerdict | string };

/** Scope filters + paging sent as query params (empty/null are dropped). */
export type IntegrityParams = Record<string, string | number | null | undefined>;

/** Response of GET tamper / browse / POST rescan. */
export interface IntegrityPage {
    rows: IntegrityRow[];
    total: number;
    page: number;
    limit: number;
    rowsScanned?: number;
    truncated?: boolean;
    scannedAt?: string | null;
    tamperedInScope?: number | null;
}

/** Response of GET export. */
export interface IntegrityExportPayload {
    rows: IntegrityRow[];
    total: number;
    truncated?: boolean;
    sweepTruncated?: boolean;
}

/** Payload of the SSE `update` event. */
export interface IntegrityStreamUpdate {
    table?: string;
    newCount?: number;
    maxPk?: unknown;
    tampered?: number;
}

/** Options for {@link integrityApi.createStream}. */
export interface IntegrityStreamOptions {
    params?: Record<string, string>;
    onUpdate?: (data: IntegrityStreamUpdate) => void;
    onHeartbeat?: (data: Record<string, unknown>) => void;
    onConnected?: (data: Record<string, unknown>) => void;
    onError?: (event: Event) => void;
}

/**
 * Strips null/empty values so absent filters are omitted from the query string.
 * @param {object} params
 * @returns {object}
 */
function _clean(params: IntegrityParams = {}): Record<string, string | number> {
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(params)) {
        if (v != null && v !== "") out[k] = v;
    }
    return out;
}

/**
 * @namespace integrityApi
 */
export const integrityApi = {
    /**
     * Fetch the table catalog (key, label, pk, filters, enums, live).
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    getTables: (): Promise<AxiosResponse<ApiSuccess<{ tables: IntegrityTableConfig[] }>>> => httpClient.get<ApiSuccess<{ tables: IntegrityTableConfig[] }>>("integrity/tables"),

    /**
     * Distinct dropdown options for a table's enum filters.
     * @param {string} table
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    getFilterOptions: (table: string): Promise<AxiosResponse<ApiSuccess<{ options: IntegrityEnumOptions }>>> => httpClient.get<ApiSuccess<{ options: IntegrityEnumOptions }>>(`integrity/${table}/filter-options`),

    /**
     * Fetch the tampered-only feed for a table.
     * @param {string} table
     * @param {object} params - registered filter keys, from, to, page, limit
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    getTamper: (table: string, params: IntegrityParams = {}): Promise<AxiosResponse<ApiSuccess<IntegrityPage>>> => httpClient.get<ApiSuccess<IntegrityPage>>(`integrity/${table}/tamper`, { params: _clean(params) }),

    /**
     * Fetch an offset page of all rows (each carrying a per-row verdict).
     * @param {string} table
     * @param {object} params
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    browse: (table: string, params: IntegrityParams = {}): Promise<AxiosResponse<ApiSuccess<IntegrityPage>>> => httpClient.get<ApiSuccess<IntegrityPage>>(`integrity/${table}/browse`, { params: _clean(params) }),

    /**
     * Fetch EVERY row in scope for the Excel/CSV export — the whole scoped set, not one page.
     * @param {string} table
     * @param {object} params - the same scope filters, plus mode: 'tamper'|'all'
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    exportRows: (table: string, params: IntegrityParams = {}): Promise<AxiosResponse<ApiSuccess<IntegrityExportPayload>>> => httpClient.get<ApiSuccess<IntegrityExportPayload>>(`integrity/${table}/export`, { params: _clean(params) }),

    /**
     * Invalidate the cached sweep for a scope and re-run it (returns page 1).
     * CSRF token is auto-injected by httpClient.
     * @param {string} table
     * @param {object} params - scope filters + optional limit
     * @returns {Promise<import('axios').AxiosResponse>}
     */
    rescan: (table: string, params: IntegrityParams = {}): Promise<AxiosResponse<ApiSuccess<IntegrityPage>>> => httpClient.post<ApiSuccess<IntegrityPage>>(`integrity/${table}/rescan`, _clean(params)),

    /**
     * Opens an SSE live-tail for a streamable table.
     * The browser sends the HTTP-only JWT cookie via withCredentials.
     *
     * @param {string} table
     * @param {object} [opts]
     * @param {object} [opts.params] - scope filters
     * @param {(data: { table, newCount, maxPk, tampered }) => void} [opts.onUpdate]
     * @param {(data: object) => void} [opts.onHeartbeat]
     * @param {(data: object) => void} [opts.onConnected]
     * @param {(event: Event) => void} [opts.onError]
     * @returns {EventSource} caller must call `.close()` on cleanup
     */
    createStream: (table: string, { params = {}, onUpdate, onHeartbeat, onConnected, onError }: IntegrityStreamOptions = {}): EventSource => {
        const qs = new URLSearchParams(Object.entries(_clean({ table, ...params })).map(([k, v]) => [k, String(v)])).toString();
        const url = `${API_BASE_URL_TRIMMED}/integrity/stream?${qs}`;

        const es = new EventSource(url, { withCredentials: true });

        const safe =
            <D>(handler?: (data: D) => void) =>
            (e: Event) => {
                try {
                    const raw = (e as MessageEvent<string>).data;
                    handler?.(raw ? (JSON.parse(raw) as D) : ({} as D));
                } catch {
                    /* malformed event payload — ignore */
                }
            };

        es.addEventListener("connected", safe(onConnected));
        es.addEventListener("update", safe(onUpdate));
        es.addEventListener("heartbeat", safe(onHeartbeat));
        es.addEventListener("error", (e) => onError?.(e));
        // Emit only (no auto-reopen): drain notice -> banner; open -> reachable.
        es.addEventListener("shutdown", () => reportServerStatus(SERVER_STATUS_KIND.SHUTDOWN));
        es.addEventListener("open", () => reportServerStatus(SERVER_STATUS_KIND.OK, { sentAt: Date.now() }));

        return es;
    },
};

export default integrityApi;
