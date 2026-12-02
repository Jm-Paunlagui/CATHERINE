/**
 * securityDemo.api.ts — Raw HTTP calls for the live security demo.
 *
 * Uses a standalone axios instance WITHOUT CSRF/auth interceptors.
 * This is intentional — the demo needs to fire "malicious" requests that
 * the middleware chain will block, and the standard HttpClient would
 * interfere with CSRF headers and auth redirects.
 *
 * Security note: These probes fire GET, POST, TRACE, and PROPFIND requests
 * against public/protected endpoints with malicious patterns. No real state
 * is mutated — POST bodies are either empty or oversized garbage strings.
 *
 * @module securityDemo.api
 */

import type { AxiosInstance } from "axios";
import { API_BASE_URL } from "@/config/apiBase";

// Strip trailing "api/v1/" to get the server root — the SecurityFilterMiddleware
// runs on ALL paths, not just /api/v1/ routes.
const SERVER_ROOT = API_BASE_URL.replace(/api\/v1\/?$/, "");
const AXIOS_MODULE_LOAD_TIMEOUT_MS = 5_000;

/** Attack scenario definition. Every one maps to a real middleware defense. */
export interface DemoScenario {
    id: string;
    label: string;
    category: string;
    description: string;
    /** CWE identifier, or null for the baseline request. */
    cwe: string | null;
    method: string;
    path: string;
    headers?: Record<string, string>;
    body?: unknown;
    expect: "pass" | "block";
}

/** Structured outcome of one probe. */
export interface ProbeResult {
    success: boolean;
    blocked: boolean;
    status: number;
    statusText: string;
    responseTime: number;
    headers: Record<string, string | undefined>;
    /** Real probes carry the response body here... */
    body?: unknown;
    /** ...simulated (production) probes carry it here. */
    data?: unknown;
    /** True when the result was simulated instead of fired. */
    simulated?: boolean;
}

let probePromise: Promise<AxiosInstance> | null = null;

/** Lazily creates the unauthenticated standalone client used by demo probes. */
function getProbe(): Promise<AxiosInstance> {
    if (!probePromise) {
        probePromise = (async () => {
            let timeout: ReturnType<typeof setTimeout> | undefined;
            try {
                const { default: axios } = await Promise.race([
                    import("axios"),
                    new Promise<never>((_, reject) => {
                        timeout = setTimeout(() => reject(new Error(`Axios module load exceeded ${AXIOS_MODULE_LOAD_TIMEOUT_MS} ms`)), AXIOS_MODULE_LOAD_TIMEOUT_MS);
                    }),
                ]);
                return axios.create({
                    baseURL: SERVER_ROOT,
                    timeout: 10_000,
                    validateStatus: () => true,
                    withCredentials: false,
                });
            } finally {
                if (timeout !== undefined) clearTimeout(timeout);
            }
        })().catch((error: unknown) => {
            probePromise = null;
            throw error;
        });
    }
    return probePromise;
}

function responseOf(error: unknown): { status?: number; data?: unknown } | undefined {
    if (typeof error !== "object" || error === null || !("isAxiosError" in error) || error.isAxiosError !== true || !("response" in error)) return undefined;
    const response = error.response;
    if (typeof response !== "object" || response === null) return undefined;
    const status = "status" in response && typeof response.status === "number" ? response.status : undefined;
    const data = "data" in response ? response.data : undefined;
    return { status, data };
}

/** Header values arrive as AxiosHeaderValue; the demo only displays them as text. */
const header = (value: unknown): string | undefined => (value == null ? undefined : typeof value === "string" ? value : String(value));

/**
 * Fire a demo probe request and return a structured result.
 *
 * @param scenario - Scenario to fire (method, path, optional headers/body).
 * @returns Structured demo result; never rejects.
 */
export async function fireProbe(scenario: Pick<DemoScenario, "path"> & Partial<Pick<DemoScenario, "method" | "headers" | "body">>): Promise<ProbeResult> {
    const start = performance.now();

    try {
        const probe = await getProbe();
        const response = await probe.request({
            method: scenario.method || "GET",
            url: scenario.path,
            headers: scenario.headers || {},
            data: scenario.body || undefined,
        });

        const elapsed = Math.round(performance.now() - start);

        return {
            success: true,
            blocked: response.status >= 400,
            status: response.status,
            statusText: response.statusText,
            responseTime: elapsed,
            headers: {
                "content-type": header(response.headers["content-type"]),
                "x-request-id": header(response.headers["x-request-id"]),
                "x-content-type-options": header(response.headers["x-content-type-options"]),
                "x-frame-options": header(response.headers["x-frame-options"]),
                "x-response-time": header(response.headers["x-response-time"]),
                "strict-transport-security": header(response.headers["strict-transport-security"]),
                "content-security-policy": header(response.headers["content-security-policy"]),
                "referrer-policy": header(response.headers["referrer-policy"]),
                "cross-origin-opener-policy": header(response.headers["cross-origin-opener-policy"]),
                "cross-origin-resource-policy": header(response.headers["cross-origin-resource-policy"]),
                "ratelimit-limit": header(response.headers["ratelimit-limit"]),
                "ratelimit-remaining": header(response.headers["ratelimit-remaining"]),
                "retry-after": header(response.headers["retry-after"]),
            },
            body: response.data,
        };
    } catch (err: unknown) {
        const elapsed = Math.round(performance.now() - start);

        // Network error (CORS block, timeout, server down)
        const response = responseOf(err);
        const message = err instanceof Error ? err.message : undefined;
        return {
            success: false,
            blocked: true,
            status: response?.status ?? 0,
            statusText: message || "Network Error",
            responseTime: elapsed,
            headers: {},
            body: response?.data ?? { error: message },
        };
    }
}
