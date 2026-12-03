import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const axiosState = vi.hoisted(() => ({
    moduleLoads: 0,
    failNext: false,
    loadGate: null as Promise<void> | null,
    onLoad: null as (() => void) | null,
    create: vi.fn(),
    client: {
        get: vi.fn(() => Promise.resolve({ status: 200, data: {} })),
        post: vi.fn(() => Promise.resolve({ status: 200, data: {} })),
        put: vi.fn(() => Promise.resolve({ status: 200, data: {} })),
        patch: vi.fn(() => Promise.resolve({ status: 200, data: {} })),
        delete: vi.fn(() => Promise.resolve({ status: 200, data: {} })),
        interceptors: {
            request: { use: vi.fn() },
            response: { use: vi.fn() },
        },
    },
}));

function mockAxios(): void {
    vi.doMock("axios", async () => {
        axiosState.moduleLoads += 1;
        axiosState.onLoad?.();
        if (axiosState.loadGate) await axiosState.loadGate;
        if (axiosState.failNext) {
            axiosState.failNext = false;
            throw new Error("Axios import failed");
        }
        return {
            default: {
                create: axiosState.create,
                CanceledError: class CanceledError extends Error {},
            },
            isAxiosError: (error: unknown) => typeof error === "object" && error !== null && "isAxiosError" in error,
        };
    });
}

beforeEach(() => {
    vi.resetModules();
    vi.doUnmock("axios");
    mockAxios();
    vi.useRealTimers();
    axiosState.moduleLoads = 0;
    axiosState.failNext = false;
    axiosState.loadGate = null;
    axiosState.onLoad = null;
    axiosState.create.mockReset().mockReturnValue(axiosState.client);
    for (const method of [axiosState.client.get, axiosState.client.post, axiosState.client.put, axiosState.client.patch, axiosState.client.delete]) {
        method.mockClear().mockResolvedValue({ status: 200, data: {} });
    }
    axiosState.client.interceptors.request.use.mockClear();
    axiosState.client.interceptors.response.use.mockClear();
});

afterEach(() => {
    vi.useRealTimers();
});

describe("HttpClient Axios loading", () => {
    it("does not load Axios until a request method is called", async () => {
        const { HttpClient } = await import("@/lib/http/HttpClient");
        const client = new HttpClient();

        expect(axiosState.moduleLoads).toBe(0);
        await client.get("items");
        expect(axiosState.moduleLoads).toBe(1);
    });

    it("shares the first load and installs interceptors once for concurrent requests", async () => {
        const { HttpClient } = await import("@/lib/http/HttpClient");
        const client = new HttpClient();

        await Promise.all([client.get("items"), client.post("items", {})]);

        expect(axiosState.moduleLoads).toBe(1);
        expect(axiosState.create).toHaveBeenCalledTimes(1);
        expect(axiosState.client.interceptors.request.use).toHaveBeenCalledTimes(1);
        expect(axiosState.client.interceptors.response.use).toHaveBeenCalledTimes(1);
    });

    it("clears a rejected module load so a later request can retry", async () => {
        axiosState.failNext = true;
        const { HttpClient } = await import("@/lib/http/HttpClient");
        const client = new HttpClient();

        await expect(client.get("first")).rejects.toThrow();
        await expect(client.get("retry")).resolves.toMatchObject({ status: 200 });

        expect(axiosState.moduleLoads).toBe(2);
        expect(axiosState.create).toHaveBeenCalledTimes(1);
    });

    it("cancels a request promptly while the first Axios import is still pending", async () => {
        let releaseImport!: () => void;
        let importStarted!: () => void;
        axiosState.loadGate = new Promise<void>((resolve) => {
            releaseImport = resolve;
        });
        const started = new Promise<void>((resolve) => {
            importStarted = resolve;
        });
        axiosState.onLoad = importStarted;

        const { HttpClient } = await import("@/lib/http/HttpClient");
        const client = new HttpClient();
        const controller = new AbortController();
        const result = client.get("items", { signal: controller.signal }).then(
            () => {
                throw new Error("Expected the canceled request to reject");
            },
            (error: unknown) => error,
        );
        await started;
        controller.abort();

        expect(await result).toMatchObject({ name: "CanceledError", code: "ERR_CANCELED", __CANCEL__: true });
        releaseImport();
        await client.getAxios();
        expect(axiosState.client.get).not.toHaveBeenCalled();
    });

    it("rejects at the 5-second cold-load cap and allows a later request after loading completes", async () => {
        vi.useFakeTimers();
        let releaseImport!: () => void;
        let importStarted!: () => void;
        axiosState.loadGate = new Promise<void>((resolve) => {
            releaseImport = resolve;
        });
        const started = new Promise<void>((resolve) => {
            importStarted = resolve;
        });
        axiosState.onLoad = importStarted;

        const { HttpClient } = await import("@/lib/http/HttpClient");
        const client = new HttpClient();
        const first = client.get("first").then(
            () => {
                throw new Error("Expected the first request to reject");
            },
            (error: unknown) => error,
        );
        await started;
        await vi.advanceTimersByTimeAsync(5_000);
        expect(await first).toMatchObject({ message: "Axios module load exceeded 5000 ms" });
        expect(axiosState.create).not.toHaveBeenCalled();

        releaseImport();
        await expect(client.get("retry")).resolves.toMatchObject({ status: 200 });
        expect(axiosState.create).toHaveBeenCalledTimes(1);
    });
});
