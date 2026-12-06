/**
 * useMetrics — pure formatting helpers and the mutation handlers (acknowledge / unacknowledge, test
 * notification, alert-history filters, RED export guards). Fetching goes through a recorded useRequest
 * stand-in so each dataset's enabled flag and fetcher can be asserted; metricsApi calls are mocks.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { alertSeverityVariant, availabilityVariant, buildVitalsSummary, errorRateVariant, formatBytes, formatExpiresIn, formatMs, formatPct, lagVariant, useMetrics } from "@/features/systemadmin/metrics/metrics.hook";
import text from "@/features/systemadmin/i18n/en-US";

const messages = text.logsManagement.metrics;

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), warning: vi.fn(), info: vi.fn() }));
vi.mock("@/components/ui/toast.utils", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/components/ui/toast.utils")>()), toast }));

const auth = vi.hoisted(() => ({ user: false as false | { role: string } }));
vi.mock("@/lib/auth/AuthService", () => ({ default: { isAuth: async () => auth.user } }));

const api = vi.hoisted(() => ({
    snapshot: vi.fn(),
    summary: vi.fn(),
    alerts: vi.fn(),
    healthLive: vi.fn(),
    healthReady: vi.fn(),
    notificationStatus: vi.fn(),
    alertHistory: vi.fn(),
    testSendNotification: vi.fn(),
    acknowledgeAlert: vi.fn(),
    unacknowledgeAlert: vi.fn(),
}));
vi.mock("@/features/systemadmin/metrics/metrics.api", () => ({ metricsApi: api }));

interface RequestCall {
    key: string | null;
    fetcher: () => unknown;
    enabled: boolean;
}
const req = vi.hoisted(() => ({
    calls: [] as Array<{ key: string | null; fetcher: () => unknown; enabled: boolean }>,
    data: new Map<string, unknown>(),
    refetch: vi.fn(async () => undefined),
}));
vi.mock("@/hooks/useRequest", () => ({
    useRequest: (key: string | null, fetcher: () => unknown, opts?: { enabled?: boolean }) => {
        req.calls.push({ key, fetcher, enabled: opts?.enabled ?? true });
        return { data: key === null ? null : (req.data.get(key) ?? null), loading: false, error: null, refetch: req.refetch };
    },
    invalidateCache: () => undefined,
}));

const lastCall = (prefix: string): RequestCall | undefined => [...req.calls].reverse().find((c) => c.key?.startsWith(prefix));

beforeEach(() => {
    for (const fn of Object.values(toast)) fn.mockClear();
    for (const fn of Object.values(api)) fn.mockReset();
    req.calls = [];
    req.data.clear();
    req.refetch.mockClear();
    auth.user = false;
});

describe("formatting helpers", () => {
    it("formatMs / formatBytes / formatPct handle null, NaN and both ranges", () => {
        expect([formatMs(null), formatMs(Number.NaN), formatMs(41.6), formatMs(1234)]).toEqual(["—", "—", "42ms", "1.23s"]);
        expect([formatBytes(undefined), formatBytes(0), formatBytes(1536), formatBytes(5 * 1024 ** 3)]).toEqual(["—", "0 B", "1.5 KB", "5.0 GB"]);
        expect([formatPct(null), formatPct(0.12345), formatPct(0.99987, 2)]).toEqual(["—", "12.3%", "99.99%"]);
    });

    it("badge variants step up strictly past their edges", () => {
        expect([0.01, 0.0101, 0.05, 0.0501].map(errorRateVariant)).toEqual(["success", "warning", "warning", "danger"]);
        expect([0.99, 0.95, 0.9].map(availabilityVariant)).toEqual(["success", "warning", "danger"]);
        expect([9, 10, 100].map(lagVariant)).toEqual(["success", "warning", "danger"]);
        expect(["warning", "critical", "emergency"].map(alertSeverityVariant)).toEqual(["warning", "danger", "danger"]);
    });

    it("formatExpiresIn: missing, invalid, past, minutes and hours", () => {
        const now = Date.now();
        expect(formatExpiresIn(null)).toBe("—");
        expect(formatExpiresIn("not a date")).toBe("—");
        expect(formatExpiresIn(new Date(now - 1000).toISOString())).toBe("expired");
        expect(formatExpiresIn(new Date(now + 10 * 60_000 + 500).toISOString())).toBe("10m left");
        expect(formatExpiresIn(new Date(now + 5 * 3_600_000 + 500).toISOString())).toBe("5h left");
    });

    it("buildVitalsSummary aggregates per metric, worst rating wins, canonical order", () => {
        const out = buildVitalsSummary([
            { name: "CLS", value: 0.1, rating: "good" },
            { name: "LCP", value: 2000, rating: "good" },
            { name: "LCP", value: 4000, rating: "needs-improvement" },
            { name: "INP", value: 600, rating: "poor" },
            { name: "TTFB", value: 100, rating: "good" },
            { name: "", value: 1, rating: "good" },
        ]);
        expect(out.map((v) => v.name)).toEqual(["LCP", "INP", "CLS", "TTFB"]);
        expect(out[0]).toMatchObject({ count: 2, avg: 3000, good: 1, needsImprovement: 1, rating: "needs-improvement" });
        expect(out[1]?.rating).toBe("poor");
        expect(buildVitalsSummary()).toEqual([]);
    });
});

describe("useMetrics", () => {
    it("fetches only the requested datasets and wires every fetcher to metricsApi", () => {
        renderHook(() => useMetrics({ messages, needs: ["summary"] }));
        expect(lastCall("metrics/summary")?.enabled).toBe(true);
        expect(lastCall("metrics/snapshot")?.enabled).toBe(false);
        expect(lastCall("health/live")?.enabled).toBe(false);
        expect(lastCall("metrics/alerts/history")?.enabled).toBe(false);

        for (const c of req.calls) c.fetcher();
        for (const fn of [api.snapshot, api.summary, api.alerts, api.healthLive, api.healthReady, api.notificationStatus, api.alertHistory]) expect(fn).toHaveBeenCalled();
    });

    it("SUPER_ADMIN detection follows AuthService", async () => {
        auth.user = { role: "SUPER_ADMIN" };
        const { result } = renderHook(() => useMetrics({ messages }));
        await waitFor(() => expect(result.current.isSuperAdmin).toBe(true));
    });

    it("refetchHealth refetches both probes; ackTtlHours defaults to 24 then follows notification status", () => {
        const view = renderHook(() => useMetrics({ messages }));
        expect(view.result.current.ackTtlHours).toBe(24);
        view.result.current.refetchHealth();
        expect(req.refetch).toHaveBeenCalledTimes(2);
        req.data.set("metrics/notifications/status", { data: { ackTtlHours: 6 } });
        view.rerender();
        expect(view.result.current.ackTtlHours).toBe(6);
    });

    it("alert history: opening the view enables the fetch, filters/limit reset the page, the fetcher forwards them", () => {
        const { result } = renderHook(() => useMetrics({ messages }));
        act(() => result.current.setAlertsView("history"));
        expect(lastCall("metrics/alerts/history")?.enabled).toBe(true);
        act(() => result.current.setHistoryPage(4));
        act(() => result.current.handleHistoryFilterChange("severity", "critical"));
        expect(result.current.historyPage).toBe(1);
        expect(result.current.historyFilters.severity).toBe("critical");
        const before = result.current.historyFilters;
        act(() => result.current.handleHistoryFilterChange("severity", "critical"));
        expect(result.current.historyFilters).toBe(before); // same value: no new object
        act(() => result.current.setHistoryPage(3));
        act(() => result.current.setHistoryLimit(50));
        expect([result.current.historyPage, result.current.historyLimit]).toEqual([1, 50]);
        lastCall("metrics/alerts/history")?.fetcher();
        expect(api.alertHistory).toHaveBeenLastCalledWith({ severity: "critical", rule: undefined, from: undefined, to: undefined, page: 1, limit: 50 });
    });

    it("acknowledge: modal lifecycle, success closes + refetches, failure keeps it open with the localized error", async () => {
        const { result } = renderHook(() => useMetrics({ messages }));
        expect(await result.current.confirmAcknowledge()).toBe(false); // no target
        expect(api.acknowledgeAlert).not.toHaveBeenCalled();

        act(() => result.current.openAckModal("HIGH_LATENCY:/a"));
        act(() => result.current.setAckNote("ticket OPS-1"));
        expect([result.current.ackModalOpen, result.current.ackTargetKey, result.current.ackNote]).toEqual([true, "HIGH_LATENCY:/a", "ticket OPS-1"]);

        api.acknowledgeAlert.mockRejectedValueOnce(new Error("socket hang up"));
        let ok = true;
        await act(async () => {
            ok = await result.current.confirmAcknowledge();
        });
        expect(ok).toBe(false);
        expect(toast.error).toHaveBeenCalledWith(messages.acknowledgeFailed);
        expect(result.current.ackModalOpen).toBe(true);
        expect(result.current.ackLoading).toBe(false);

        api.acknowledgeAlert.mockResolvedValueOnce({});
        await act(async () => {
            ok = await result.current.confirmAcknowledge();
        });
        expect(ok).toBe(true);
        expect(api.acknowledgeAlert).toHaveBeenLastCalledWith("HIGH_LATENCY:/a", "ticket OPS-1");
        expect(toast.success).toHaveBeenCalledWith(messages.alertAcknowledged);
        expect(result.current.ackModalOpen).toBe(false);
        expect(req.refetch).toHaveBeenCalled();

        act(() => result.current.openAckModal("X"));
        act(() => result.current.closeAckModal());
        expect([result.current.ackModalOpen, result.current.ackTargetKey]).toEqual([false, null]);
    });

    it("unacknowledge: success uses the server message, failure the localized fallback", async () => {
        const { result } = renderHook(() => useMetrics({ messages }));
        api.unacknowledgeAlert.mockResolvedValueOnce({ data: { message: "cleared by server" } });
        await act(() => result.current.unacknowledgeAlert("K"));
        expect(toast.success).toHaveBeenCalledWith("cleared by server");
        api.unacknowledgeAlert.mockRejectedValueOnce(new Error("raw"));
        await act(() => result.current.unacknowledgeAlert("K"));
        expect(toast.error).toHaveBeenCalledWith(messages.clearAcknowledgementFailed);
        expect(result.current.unackLoadingKey).toBeNull();
    });

    it("test notification: requires a channel, toasts success or the localized failure", async () => {
        const { result } = renderHook(() => useMetrics({ messages }));
        expect(await result.current.sendTestNotification()).toBe(false);
        expect(toast.error).toHaveBeenCalledWith(messages.chooseChannel);

        act(() => result.current.setTestSendChannel("ops"));
        api.testSendNotification.mockResolvedValueOnce({});
        await act(() => result.current.sendTestNotification());
        expect(api.testSendNotification).toHaveBeenCalledWith("ops");
        expect(toast.success).toHaveBeenCalledWith(messages.testNotificationSent);

        api.testSendNotification.mockRejectedValueOnce(new Error("smtp down"));
        await act(() => result.current.sendTestNotification());
        expect(toast.error).toHaveBeenLastCalledWith(messages.sendTestNotificationFailed);
        expect(result.current.testSendLoading).toBe(false);
    });

    it("RED export with no rows warns instead of producing an empty file", async () => {
        const { result } = renderHook(() => useMetrics({ messages }));
        await act(() => result.current.handleExportRed("csv"));
        expect(toast.warning).toHaveBeenCalledWith(messages.noRouteMetrics);
        expect(result.current.exportingRed).toBe(false);
    });

    it("RED rows are sorted by p95 descending with windowed p99 only when the window has samples", () => {
        req.data.set("metrics/snapshot", {
            data: {
                red: {
                    "/fast": { count: 1, errorRate: 0, p50: 1, p95: 2, p99: 3, avgMs: 1, window: { count: 0, p99: 99 } },
                    "/slow": { count: 1, errorRate: 0.2, p50: 100, p95: 2000, p99: 3000, avgMs: 500, window: { count: 4, p99: 2500 } },
                },
            },
        });
        const { result } = renderHook(() => useMetrics({ messages }));
        expect(result.current.redRows.map((r) => r.route)).toEqual(["/slow", "/fast"]);
        expect(result.current.redRows[0]?.p99Window).toBe("2.50s");
        expect(result.current.redRows[1]?.p99Window).toBe("—");
        expect(result.current.redRows[1]?._p99WindowRaw).toBeNull();
    });
});
