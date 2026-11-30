/**
 * CsrfService — CSRF token lifecycle manager.
 *
 * Singleton class that handles fetching, caching, rotating, and
 * auto-refreshing the CSRF token. Uses the csrf-csrf library convention.
 *
 * Backend contract (csrf-csrf):
 *   GET  /csrf/token   → { success, token, expiresIn, expiresAt, refreshIn }
 *   POST /csrf/refresh → { success, token, expiresIn, expiresAt, refreshIn }
 *   GET  /csrf/status  → { success, isValid, expiresAt }
 *
 * Token is stored in memory only — never localStorage or cookies.
 * Backend manages the HTTP-only secret cookie automatically (csrf-csrf).
 */

import { API_BASE_URL } from "@/config/apiBase";
import { isUserDisplay } from "@/types/auth";
import { POOL_OVERLOADED_TYPE, SHED_RETRY_MAX, shedRetryDelayMs, sleepUnlessAborted } from "@/utils/retryAfter";

/** Body of `GET /csrf/token`, `POST /csrf/refresh` and `GET /csrf/status`. */
export interface CsrfTokenResponse {
    success?: boolean;
    token?: string;
    message?: string;
    expiresIn?: number;
    expiresAt?: string;
    refreshIn?: number;
}

/** Body of `GET /csrf/status`. */
export interface CsrfStatusResponse {
    success: boolean;
    isValid: boolean;
    expiresAt?: string;
}

/** Axios-shaped response attached to a failed CSRF fetch. */
export interface CsrfErrorResponse {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    data: CsrfErrorBody | null;
}

/** Error envelope subset the CSRF endpoints may return. */
export interface CsrfErrorBody {
    requestId?: string | null;
    error?: { type?: string; details?: unknown };
    [key: string]: unknown;
}

/** Error thrown by the CSRF fetch helpers — Axios-shaped so callers read status / Retry-After uniformly. */
export interface CsrfFetchError extends Error {
    response?: CsrfErrorResponse;
    requestId?: string | null;
    /** True when fetch rejected with a bare TypeError (server unreachable). */
    networkFailure?: boolean;
}

/** Listener invoked with the new token (or null after clear). */
export type CsrfListener = (token: string | null) => void;

/** Snapshot returned by `getDebugInfo()`. */
export interface CsrfDebugInfo {
    hasToken: boolean;
    tokenPreview: string | null;
    isInitialized: boolean;
    tokenExpiresAt: string | null;
    timeUntilExpirySeconds: number | null;
    hasRefreshTimer: boolean;
    retryCount: number;
}

/** Narrow an unknown thrown value to a CsrfFetchError (Error instance). */
function asError(err: unknown): CsrfFetchError {
    return err instanceof Error ? err : new Error(String(err));
}

class CsrfService {
    private _token: string | null = null;
    private _tokenExpiry: number | null = null;
    private _tokenExpiresAt: string | null = null;
    private _lastFetchTime: number | null = null;
    private _isInitialized = false;

    // Promise guards — prevent concurrent init/refresh
    private _initPromise: Promise<string> | null = null;
    private _refreshPromise: Promise<string> | null = null;
    private _fetchPromise: Promise<string> | null = null;

    // Boot bookkeeping (non-blocking boot): settles true when the boot init produced a token, false when it failed.
    private _bootPromise: Promise<boolean> | null = null;
    private _refreshTimer: ReturnType<typeof setTimeout> | null = null;

    // Retry config
    private _maxRetries = 3;
    private _retryDelay = 1000;
    private _retryCount = 0;

    // Refresh buffer — refresh 10s before expiry
    private _refreshBeforeExpiry = 10 * 1000;

    // Token TTL — 5 minutes, matching the backend CSRF token lifetime
    private _tokenMaxAge = 300000;

    private _requestTimeout: number;

    // Event listeners
    private _listeners: Set<CsrfListener>;

    constructor() {

        // Per-request timeout for the three CSRF endpoints. `fetch()` has NO
        // default timeout: a backend that accepts the TCP connection but never
        // responds (stalled thread pool, half-open connection after a network
        // blip) leaves the promise pending forever — it neither resolves nor
        // rejects, so the retry/backoff loop below never fires either. That
        // strands main.jsx's CsrfGate on <LoadingScreen /> permanently, because
        // it only leaves that state on `isInitialized` or `error`, and a
        // pending promise produces neither. Mirrors HttpClient's 30s Axios
        // timeout, but shorter — this runs on the boot path where the user is
        // staring at a spinner with nothing else on screen.
        this._requestTimeout = 10000;

        this._listeners = new Set();
    }

    /**
     * `fetch` with a hard timeout. Aborts the request once `_requestTimeout`
     * elapses so the caller gets a rejection it can retry or surface, instead
     * of a promise that never settles.
     *
     * @param {string} url
     * @param {RequestInit} [options]
     * @returns {Promise<Response>}
     * @throws {Error} `CSRF request timed out after Nms` on abort.
     */
    async _fetchWithTimeout(url: string, options: RequestInit = {}): Promise<Response> {
        // `AbortSignal.timeout` in preference to AbortController + setTimeout:
        // it self-cleans (no timer to clear, so a fast response cannot leak a
        // pending handle) and, unlike setTimeout, it is NOT replaced by
        // Vitest's fake timers — a suite that calls
        // `vi.useFakeTimers({ shouldAdvanceTime: true })` and then advances the
        // clock past the timeout would otherwise abort a request the test never
        // intended to abort. Falls back to a manual controller on any engine
        // without the static (pre-Chrome 103 / Safari 16).
        const signal = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(this._requestTimeout) : undefined;

        let controller: AbortController | null = null;
        let timer: ReturnType<typeof setTimeout> | null = null;
        if (!signal) {
            controller = new AbortController();
            const c = controller;
            timer = setTimeout(() => c.abort(), this._requestTimeout);
        }

        try {
            return await fetch(url, { ...options, signal: signal ?? controller?.signal });
        } catch (err: unknown) {
            // AbortSignal.timeout rejects with TimeoutError; controller.abort() with AbortError.
            const name = err instanceof Error ? err.name : undefined;
            if (name === "TimeoutError" || name === "AbortError") {
                throw new Error(`CSRF request timed out after ${this._requestTimeout}ms: ${url}`);
            }
            throw err;
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    /**
     * GET-style fetch for the idempotent CSRF endpoints (`csrf/token`,
     * `csrf/status`). Resolves with an OK response; otherwise throws an error
     * shaped like an Axios one — `err.response = { status, statusText, headers,
     * data }` plus `err.requestId` — so callers (CsrfContext → main.jsx) can
     * read the status, the `Retry-After` header and the envelope without
     * re-parsing a message string.
     *
     * A 429 whose envelope says `PoolOverloadedError` (deliberate, momentary DB
     * pool load-shed) is transparently re-sent up to SHED_RETRY_MAX times after
     * the clamped, jittered `Retry-After` (same rule as HttpClient; abort-aware
     * through `options.signal`). `RateLimitExceeded` and every other status are
     * thrown at once. Never use for the POST refresh — mutating, not idempotent.
     *
     * @param {string} url
     * @param {RequestInit} options
     * @returns {Promise<Response>}
     * @throws {Error & { response: { status: number, headers: object, data: object|null }, requestId: string|null }}
     */
    async _fetchShedAware(url: string, options: RequestInit): Promise<Response> {
        for (let shed = 0; ; shed++) {
            const response = await this._fetchWithTimeout(url, options);
            if (response.ok) return response;

            const data = (await response.json().catch(() => null)) as CsrfErrorBody | null;
            const headers: Record<string, string> = {};
            const retryAfter = response.headers?.get?.("retry-after");
            if (retryAfter != null) headers["retry-after"] = retryAfter;
            const err: CsrfFetchError = new Error(`HTTP ${response.status}: ${response.statusText}`);
            err.response = { status: response.status, statusText: response.statusText, headers, data };
            err.requestId = data?.requestId ?? response.headers?.get?.("x-request-id") ?? null;

            if (response.status === 429 && data?.error?.type === POOL_OVERLOADED_TYPE && shed < SHED_RETRY_MAX) {
                await sleepUnlessAborted(shedRetryDelayMs(retryAfter), options?.signal, () => new DOMException("canceled", "AbortError"));
                continue;
            }
            throw err;
        }
    }

    // ─── Public API ───────────────────────────────────────────────────────────

    /**
     * Initialize CSRF token — called once on app startup by CsrfContext.
     * Idempotent: multiple calls return the same promise.
     */
    async initialize(): Promise<string> {
        if (this._isInitialized && this._token) return this._token;
        if (this._initPromise) return this._initPromise;

        const pending = this._initInternal();
        this._initPromise = pending;
        try {
            return await pending;
        } finally {
            this._initPromise = null;
        }
    }

    /**
     * Boot-time init (CsrfProvider mount). Same result / rejection as `initialize()`, and records the
     * settle state so `AuthService.isAuth()` can wait for the boot before it issues `auth/me`.
     * Does NOT gate rendering: HttpClient still awaits `ensureTokenReady()` before every mutation.
     */
    async startBoot(): Promise<string> {
        const pending = this.initialize();
        this._bootPromise = pending.then(
            () => true,
            () => false,
        );
        return pending;
    }

    /**
     * Null when no boot started in this document; otherwise resolves true (token ready) or false
     * (boot failed). Never rejects.
     */
    whenBootSettled(): Promise<boolean> | null {
        return this._bootPromise;
    }

    /** Test-only: forget boot bookkeeping. */
    _resetBootForTests(): void {
        this._bootPromise = null;
    }

    /**
     * Get current token from memory. Returns null if expired or not set.
     */
    getToken(): string | null {
        if (!this._token) return null;
        if (this._tokenExpiry && Date.now() > this._tokenExpiry) {
            this._token = null;
            return null;
        }
        return this._token;
    }

    /**
     * Ensure a valid token is available. Used by HttpClient before every
     * state-changing request. Initializes or refreshes as needed.
     */
    async ensureTokenReady(): Promise<string> {
        // Handle page refresh scenario
        if (!this._isInitialized) {
            const token = await this._fetchToken();
            if (token) {
                this._token = token;
                this._isInitialized = true;
                this._notifyListeners();
                return token;
            }
        }

        const current = this.getToken();
        if (current) return current;

        return this.initialize();
    }

    /**
     * Force a token refresh via the dedicated /csrf/refresh endpoint.
     * Use after login or when the server rejects a token.
     */
    async forceRefresh(): Promise<string> {
        if (this._refreshTimer) {
            clearTimeout(this._refreshTimer);
            this._refreshTimer = null;
        }
        try {
            return await this._refreshToken();
        } catch {
            // Refresh POST failed (token already invalid) — fall back to GET
            return this._fetchToken();
        }
    }

    /**
     * Query the backend /csrf/status endpoint.
     * Returns { success, isValid, expiresAt } or throws.
     */
    async getStatus(): Promise<CsrfStatusResponse> {
        const response = await this._fetchShedAware(`${API_BASE_URL}csrf/status`, {
            method: "GET",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
        });
        return (await response.json()) as CsrfStatusResponse;
    }

    /**
     * Clear token from memory (e.g., on logout).
     * Does NOT clear the backend's HTTP-only secret cookie.
     */
    clearToken(): void {
        if (this._refreshTimer) {
            clearTimeout(this._refreshTimer);
            this._refreshTimer = null;
        }
        this._token = null;
        this._tokenExpiry = null;
        this._tokenExpiresAt = null;
        this._lastFetchTime = null;
        this._isInitialized = false;
        this._initPromise = null;
        this._refreshPromise = null;
        this._notifyListeners();
    }

    /**
     * Register a listener for token changes.
     * Returns an unsubscribe function.
     */
    addListener(callback: CsrfListener): () => void {
        this._listeners.add(callback);
        return () => this._listeners.delete(callback);
    }

    /**
     * Debug snapshot — useful for CsrfContext and debug UIs.
     */
    getDebugInfo(): CsrfDebugInfo {
        const timeUntilExpiry = this._tokenExpiresAt ? new Date(this._tokenExpiresAt).getTime() - Date.now() : null;
        return {
            hasToken: !!this._token,
            tokenPreview: this._token ? `${this._token.substring(0, 8)}...` : null,
            isInitialized: this._isInitialized,
            tokenExpiresAt: this._tokenExpiresAt,
            timeUntilExpirySeconds: timeUntilExpiry ? Math.floor(timeUntilExpiry / 1000) : null,
            hasRefreshTimer: !!this._refreshTimer,
            retryCount: this._retryCount,
        };
    }

    get isInitialized(): boolean {
        return this._isInitialized;
    }

    // ─── Private methods ──────────────────────────────────────────────────────

    async _initInternal(): Promise<string> {
        try {
            const token = await this._fetchToken();
            this._token = token;
            this._isInitialized = true;
            this._notifyListeners();
            return token;
        } catch (err) {
            this._isInitialized = false;
            throw err;
        }
    }

    async _fetchToken(): Promise<string> {
        if (this._fetchPromise) return this._fetchPromise;

        const pending = this._fetchWithRetry();
        this._fetchPromise = pending;
        try {
            return await pending;
        } finally {
            this._fetchPromise = null;
        }
    }

    async _fetchWithRetry(): Promise<string> {
        for (let attempt = 0; attempt <= this._maxRetries; attempt++) {
            try {
                const response = await this._fetchShedAware(`${API_BASE_URL}csrf/token`, {
                    method: "GET",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                });

                const data = (await response.json()) as CsrfTokenResponse;
                if (!data.success || !data.token) {
                    throw new Error(data.message || "No token in response");
                }

                this._token = data.token;
                this._lastFetchTime = Date.now();
                this._retryCount = 0;

                if (data.expiresIn) this._tokenExpiry = Date.now() + data.expiresIn;
                if (data.expiresAt) this._tokenExpiresAt = data.expiresAt;

                if (data.refreshIn && data.refreshIn > 0) {
                    this._scheduleRefresh(data.refreshIn);
                } else if (data.expiresIn) {
                    this._scheduleRefresh(Math.max(0, data.expiresIn - this._refreshBeforeExpiry));
                }

                return data.token;
            } catch (rawErr: unknown) {
                const err = asError(rawErr);
                this._retryCount = attempt + 1;
                // A 429 is a healthy server refusing us (any shed retry was
                // already spent in `_fetchShedAware`). The backoff ladder below
                // would only re-hit the limiter and extend the block, and
                // wrapping the error would lose the status / Retry-After the
                // boot gate needs for the throttle page — rethrow untouched.
                if (err.response?.status === 429) throw err;
                if (attempt === this._maxRetries) {
                    const wrapped: CsrfFetchError = new Error(`CSRF fetch failed after ${this._maxRetries + 1} attempts: ${err.message}`, { cause: err });
                    // fetch() rejects with a bare TypeError ONLY when the server is unreachable
                    // (no HTTP response, not a timeout/abort). Flag it so HttpClient can report
                    // NETWORK_FAILURE even though no Axios request ever went out.
                    wrapped.networkFailure = err instanceof TypeError && !err.response;
                    throw wrapped;
                }
                await this._sleep(this._retryDelay * Math.pow(2, attempt));
            }
        }
        // Unreachable: the final attempt always returns or throws. Satisfies the return type.
        throw new Error("CSRF fetch loop exited without a result");
    }

    _getTraceabilityHeader(): string {
        try {
            const raw = localStorage.getItem("user_display");
            if (!raw) return "anonymous@unknown";
            const parsed: unknown = JSON.parse(raw);
            // Same guard as HttpClient: never put an unvalidated storage value in a header (CWE-20/113).
            const u = isUserDisplay(parsed) ? parsed : null;
            const name = [u?.firstName, u?.lastName].filter(Boolean).join(" ") || u?.userId;
            return name ? `${name}@${u?.userId}` : "anonymous@unknown";
        } catch {
            return "anonymous@unknown";
        }
    }

    async _refreshToken(): Promise<string> {
        if (this._refreshPromise) return this._refreshPromise;

        const pending = (async (): Promise<string> => {
            const headers: Record<string, string> = { "Content-Type": "application/json" };
            if (this._token) headers["x-csrf-token"] = this._token;
            headers["X-Client-Username"] = this._getTraceabilityHeader();

            const response = await this._fetchWithTimeout(`${API_BASE_URL}csrf/refresh`, {
                method: "POST",
                credentials: "include",
                headers,
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = (await response.json()) as CsrfTokenResponse;
            if (!data.success || !data.token) {
                throw new Error(data.message || "Refresh returned no token");
            }

            this._token = data.token;
            this._lastFetchTime = Date.now();

            if (data.expiresIn) this._tokenExpiry = Date.now() + data.expiresIn;
            if (data.expiresAt) this._tokenExpiresAt = data.expiresAt;

            if (data.refreshIn && data.refreshIn > 0) {
                this._scheduleRefresh(data.refreshIn);
            } else if (data.expiresIn) {
                this._scheduleRefresh(Math.max(0, data.expiresIn - this._refreshBeforeExpiry));
            }

            this._notifyListeners();
            return data.token;
        })();
        this._refreshPromise = pending;

        try {
            return await pending;
        } finally {
            this._refreshPromise = null;
        }
    }

    _scheduleRefresh(delayMs: number): void {
        if (this._refreshTimer) {
            clearTimeout(this._refreshTimer);
            this._refreshTimer = null;
        }
        const safeDelay = Math.max(0, delayMs);
        this._refreshTimer = setTimeout(async () => {
            try {
                await this._refreshToken();
            } catch {
                // Retry in 30s if auto-refresh fails
                setTimeout(() => this._refreshToken().catch(() => {}), 30000);
            }
        }, safeDelay);
    }

    _notifyListeners(): void {
        this._listeners.forEach((cb) => {
            try {
                cb(this._token);
            } catch {
                /* ignore listener errors */
            }
        });
    }

    _sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

// Singleton export
const csrfService = new CsrfService();
export default csrfService;
export { CsrfService };
