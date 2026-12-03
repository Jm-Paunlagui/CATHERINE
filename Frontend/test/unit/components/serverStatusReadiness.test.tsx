import { afterEach, describe, expect, it, vi } from "vitest";

import { _resetServerStatusForTests, getServerStatusSnapshot, SERVER_SHOW_AFTER_MS } from "@/utils/serverStatus";

afterEach(() => {
    _resetServerStatusForTests();
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("readiness after an Axios cold-load failure", () => {
    it("reports the origin unreachable instead of healthy and feeds the existing outage path", async () => {
        vi.useFakeTimers();
        _resetServerStatusForTests();

        const [{ serverStatusApi }, { default: httpClient }, { reportReadiness }] = await Promise.all([
            import("@/components/shared/serverStatus/serverStatus.api"),
            import("@/lib/http/HttpClient"),
            import("@/components/shared/serverStatus/useReadinessWatch"),
        ]);
        vi.spyOn(httpClient, "get").mockRejectedValue(new Error("Axios module load exceeded 5000 ms"));

        const result = await serverStatusApi.probeReady();

        expect(result).toMatchObject({ ready: false, healthy: false, reachable: false, cause: "server" });
        reportReadiness(result);
        expect(getServerStatusSnapshot().phase).toBe("pending");
        await vi.advanceTimersByTimeAsync(SERVER_SHOW_AFTER_MS);
        expect(getServerStatusSnapshot()).toMatchObject({ phase: "unavailable", cause: "server" });
    });
});
