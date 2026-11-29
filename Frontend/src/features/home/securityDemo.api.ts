/**
 * securityDemo.api.js — Raw HTTP calls for the live security demo.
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

import axios, { isAxiosError } from "axios";
import { API_BASE_URL } from "@/config/apiBase";

// Strip trailing "api/v1/" to get the server root — the SecurityFilterMiddleware
// runs on ALL paths, not just /api/v1/ routes.
const SERVER_ROOT = API_BASE_URL.replace(/api\/v1\/?$/, "");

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

/**
 * Standalone axios instance for demo probes.
 * - No withCredentials (no cookies sent — we want unauthenticated probes)
 * - Short timeout to keep the demo snappy
 * - validateStatus: never throw — we want to inspect 4xx/5xx responses
 */
const probe = axios.create({
    baseURL: SERVER_ROOT,
    timeout: 10_000,
    validateStatus: () => true, // never throw on any status code
    withCredentials: false,
});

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
        const response = isAxiosError(err) ? err.response : undefined;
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
