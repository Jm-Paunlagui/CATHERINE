import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const axiosState = vi.hoisted(() => ({
    moduleLoads: 0,
    failNext: false,
    loadGate: null as Promise<void> | null,
    onLoad: null as (() => void) | null,
    config: null as unknown,
    client: {
        request: vi.fn(),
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
                create: (config: unknown) => {
                    axiosState.config = config;
                    return axiosState.client;
                },
            },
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
    axiosState.config = null;
    axiosState.client.request.mockReset().mockResolvedValue({
        status: 200,
        statusText: "OK",
        headers: { "content-type": "application/json" },
        data: { status: "success" },
    });
});

afterEach(() => {
    vi.useRealTimers();
});

describe("security demo Axios loading", () => {
    it("loads its standalone client on first probe and preserves the unauthenticated result contract", async () => {
        const { fireProbe } = await import("@/features/home/securityDemo.api");

        expect(axiosState.moduleLoads).toBe(0);
        const result = await fireProbe({ path: "/security/check" });

        expect(axiosState.moduleLoads).toBe(1);
        expect(axiosState.config).toMatchObject({
            baseURL: "http://localhost:3000/",
            timeout: 10_000,
            withCredentials: false,
        });
        expect(axiosState.client.request).toHaveBeenCalledWith({
            method: "GET",
            url: "/security/check",
            headers: {},
            data: undefined,
        });
        expect(result).toMatchObject({ success: true, blocked: false, status: 200, statusText: "OK", body: { status: "success" } });
    });

    it("never rejects when a probe request fails", async () => {
        const { fireProbe } = await import("@/features/home/securityDemo.api");
        axiosState.client.request.mockRejectedValue(
            Object.assign(new Error("network unavailable"), {
                isAxiosError: true,
                response: { status: 503, data: { message: "unavailable" } },
            }),
        );

        await expect(fireProbe({ path: "/security/check" })).resolves.toMatchObject({
            success: false,
            blocked: true,
            status: 503,
            statusText: "network unavailable",
            body: { message: "unavailable" },
        });
    });

    it("returns a failed probe when the Axios module rejects", async () => {
        axiosState.failNext = true;
        const { fireProbe } = await import("@/features/home/securityDemo.api");

        await expect(fireProbe({ path: "/security/check" })).resolves.toMatchObject({ success: false, blocked: true, status: 0 });
    });

    it("caps a stalled Axios module load and still resolves the probe result", async () => {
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

        const { fireProbe } = await import("@/features/home/securityDemo.api");
        const result = fireProbe({ path: "/security/check" });
        try {
            await started;
            await vi.advanceTimersByTimeAsync(5_000);
            await expect(result).resolves.toMatchObject({
                success: false,
                blocked: true,
                status: 0,
                statusText: expect.stringContaining("Axios module load exceeded 5000 ms"),
            });

            releaseImport();
            await expect(fireProbe({ path: "/security/check" })).resolves.toMatchObject({ success: true, status: 200 });
        } finally {
            releaseImport();
        }
    });
});
