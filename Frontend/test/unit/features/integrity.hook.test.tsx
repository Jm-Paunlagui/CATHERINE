/**
 * useIntegrity — tab/filter/mode/limit state, cache-key shape, rescan, export guards and the SSE live-tail
 * lifecycle (open on visible, close on hidden / tab change / unmount). useRequest is a recorded stand-in
 * and integrityApi is mocked; nothing here touches the network.
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useIntegrity } from "@/features/systemadmin/integrity/integrity.hook";
import text from "@/features/systemadmin/i18n/en-US";

const messages = text.integrity.messages;

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), warning: vi.fn(), info: vi.fn() }));
vi.mock("@/components/ui/toast.utils", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/components/ui/toast.utils")>()), toast }));

interface StreamHandlers {
    params: Record<string, string>;
    onConnected: () => void;
    onUpdate: (d: { newCount?: number } | null) => void;
    onError: () => void;
}
const streams = vi.hoisted(() => ({ opened: [] as Array<{ table: string; handlers: StreamHandlers; close: () => void; onopen: (() => void) | null }> }));

const api = vi.hoisted(() => ({
    getTables: vi.fn(),
    getFilterOptions: vi.fn(),
    getTamper: vi.fn(),
    browse: vi.fn(),
    rescan: vi.fn(),
    exportRows: vi.fn(),
    createStream: vi.fn(),
}));
vi.mock("@/features/systemadmin/integrity/integrity.api", () => ({ integrityApi: api }));

const req = vi.hoisted(() => ({
    keys: [] as Array<string | null>,
    fetchers: new Map<string, () => unknown>(),
    data: new Map<string, unknown>(),
    refetch: vi.fn(async () => undefined),
}));
const invalidated = vi.hoisted(() => [] as string[]);
vi.mock("@/hooks/useRequest", () => ({
    useRequest: (key: string | null, fetcher: () => unknown) => {
        req.keys.push(key);
        if (key) req.fetchers.set(key, fetcher);
        return { data: key === null ? null : (req.data.get(key) ?? null), loading: false, error: null, refetch: req.refetch };
    },
    invalidateCache: (key: string) => invalidated.push(key),
}));

const TABLES = [
    { key: "T_AUDIT", label: "Audit", pk: "ID", filters: ["date", "USERNAME", "STATUS"], enums: ["STATUS"], live: true },
    { key: "T_USERS", label: "Users", pk: "ID", filters: [], enums: [], live: false },
];
const lastKey = (): string | null | undefined => [...req.keys].reverse().find((k) => k?.startsWith("integrity/T_") && !k.endsWith("filter-options"));

let visibility: DocumentVisibilityState = "visible";
beforeEach(() => {
    for (const fn of Object.values(toast)) fn.mockClear();
    for (const fn of Object.values(api)) fn.mockReset();
    req.keys = [];
    req.fetchers.clear();
    req.data.clear();
    req.data.set("integrity/tables", TABLES);
    req.refetch.mockClear();
    invalidated.length = 0;
    streams.opened = [];
    visibility = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
    api.createStream.mockImplementation((table: string, handlers: StreamHandlers) => {
        const s = { table, handlers, close: vi.fn(), onopen: null };
        streams.opened.push(s);
        return s;
    });
    api.getTables.mockResolvedValue({ data: { data: { tables: TABLES } } });
    api.getFilterOptions.mockResolvedValue({ data: { data: { options: { STATUS: ["A"] } } } });
    api.getTamper.mockResolvedValue({ data: { data: { rows: [] } } });
    api.browse.mockResolvedValue({ data: { data: { rows: [] } } });
});
afterEach(() => vi.restoreAllMocks());

describe("useIntegrity state", () => {
    it("defaults to the first catalog table and derives its filter metadata", () => {
        const { result } = renderHook(() => useIntegrity(messages));
        expect(result.current.tabs).toEqual([
            { id: "T_AUDIT", label: "Audit" },
            { id: "T_USERS", label: "Users" },
        ]);
        expect(result.current.activeTab).toBe("T_AUDIT");
        expect(result.current.hasDateFilter).toBe(true);
        expect(result.current.enumKeys).toEqual(["STATUS"]);
        expect(result.current.textFilterKeys).toEqual(["USERNAME"]);
        expect(lastKey()).toBe("integrity/T_AUDIT?mode=tamper&none&page=1&limit=50");
    });

    it("filters, mode and limit reset the page and shape the cache key (sorted, empty values dropped)", () => {
        const { result } = renderHook(() => useIntegrity(messages));
        act(() => result.current.setPage(3));
        act(() => result.current.setFilter("USERNAME", "bob"));
        expect(result.current.page).toBe(1);
        act(() => result.current.setFilter("from", "2026-12-01"));
        act(() => result.current.setMode("all"));
        act(() => result.current.setLimit("100"));
        expect(lastKey()).toBe("integrity/T_AUDIT?mode=all&USERNAME=bob&from=2026-12-01&page=1&limit=100");
        act(() => result.current.setLimit("abc"));
        expect(result.current.limit).toBe(50);
    });

    it("tab change resets filters, mode and page; an unknown tab falls back to the first table", () => {
        const { result } = renderHook(() => useIntegrity(messages));
        act(() => result.current.setFilter("USERNAME", "x"));
        act(() => result.current.setMode("all"));
        act(() => result.current.handleTabChange("T_USERS"));
        expect([result.current.activeTab, result.current.mode, result.current.filters]).toEqual(["T_USERS", "tamper", { from: "", to: "" }]);
        act(() => result.current.handleTabChange("NOPE"));
        expect(result.current.activeTab).toBe("T_AUDIT");
    });

    it("fetchers call tamper vs browse with the active scope", async () => {
        const { result } = renderHook(() => useIntegrity(messages));
        await req.fetchers.get(lastKey() ?? "")?.();
        expect(api.getTamper).toHaveBeenCalledWith("T_AUDIT", { from: "", to: "", page: 1, limit: 50 });
        act(() => result.current.setMode("all"));
        await req.fetchers.get(lastKey() ?? "")?.();
        expect(api.browse).toHaveBeenCalled();
        await req.fetchers.get("integrity/tables")?.();
        await req.fetchers.get("integrity/T_AUDIT/filter-options")?.();
        expect(api.getTables).toHaveBeenCalled();
        expect(api.getFilterOptions).toHaveBeenCalledWith("T_AUDIT");
    });

    it("rescan: success invalidates + refetches + toasts; failure surfaces a localized apiError", async () => {
        const { result } = renderHook(() => useIntegrity(messages));
        api.rescan.mockResolvedValueOnce({});
        await act(() => result.current.rescan());
        expect(api.rescan).toHaveBeenCalledWith("T_AUDIT", { from: "", to: "", limit: 50 });
        expect(invalidated).toContain(lastKey());
        expect(toast.success).toHaveBeenCalledWith(messages.rescanCompleted);

        api.rescan.mockRejectedValueOnce(new Error("raw"));
        await act(() => result.current.rescan());
        expect(result.current.apiError?.message).toBe(messages.rescanFailed);
        expect(result.current.rescanning).toBe(false);
        act(() => result.current.setApiError(null));
        expect(result.current.apiError).toBeNull();
    });

    it("export: empty result warns per mode; truncated / sweep-truncated payloads warn instead of success", async () => {
        const { result } = renderHook(() => useIntegrity(messages));
        api.exportRows.mockResolvedValueOnce({ data: { data: { rows: [] } } });
        await act(() => result.current.handleExportRows("csv"));
        expect(toast.warning).toHaveBeenLastCalledWith(messages.noTamperedRows);

        act(() => result.current.setMode("all"));
        api.exportRows.mockResolvedValueOnce({ data: { data: { rows: [] } } });
        await act(() => result.current.handleExportRows("csv"));
        expect(toast.warning).toHaveBeenLastCalledWith(messages.noRows);

        vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }));
        vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
        api.exportRows.mockResolvedValueOnce({ data: { data: { rows: [{ ID: 1 }], truncated: true, total: 5000 } } });
        await act(() => result.current.handleExportRows("csv"));
        expect(toast.warning).toHaveBeenLastCalledWith(messages.exportCapped.replace("{exported}", (1).toLocaleString()).replace("{total}", (5000).toLocaleString()));
        api.exportRows.mockResolvedValueOnce({ data: { data: { rows: [{ ID: 1 }], sweepTruncated: true } } });
        await act(() => result.current.handleExportRows("csv"));
        expect(toast.warning).toHaveBeenLastCalledWith(messages.exportTruncated);
        expect(toast.success).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});

describe("useIntegrity live tail", () => {
    it("opens one stream for a live table, counts updates, reloads on demand, and closes on hide / tab change / unmount", () => {
        const view = renderHook(() => useIntegrity(messages));
        expect(streams.opened).toHaveLength(1);
        const s = streams.opened[0];
        if (!s) throw new Error("no stream");
        act(() => s.handlers.onConnected());
        expect(view.result.current.isLive).toBe(true);
        act(() => s.handlers.onUpdate({ newCount: 2 }));
        act(() => s.handlers.onUpdate(null));
        expect(view.result.current.liveNewCount).toBe(2);
        act(() => s.handlers.onError());
        expect(view.result.current.isLive).toBe(false);
        act(() => s.onopen?.());
        expect(view.result.current.isLive).toBe(true);

        act(() => view.result.current.loadLiveUpdates());
        expect(view.result.current.liveNewCount).toBe(0);
        expect(invalidated).toContain(lastKey());

        visibility = "hidden";
        act(() => void document.dispatchEvent(new Event("visibilitychange")));
        expect(s.close).toHaveBeenCalledTimes(1);
        visibility = "visible";
        act(() => void document.dispatchEvent(new Event("visibilitychange")));
        expect(streams.opened).toHaveLength(2);

        // Scope filter (text/enum) restarts the stream with the new params.
        act(() => view.result.current.setFilter("USERNAME", "bob"));
        expect(streams.opened.at(-1)?.handlers.params).toEqual({ USERNAME: "bob" });

        act(() => view.result.current.handleTabChange("T_USERS"));
        const opened = streams.opened.length;
        expect(view.result.current.isLive).toBe(false);
        view.unmount();
        expect(streams.opened).toHaveLength(opened);
        for (const st of streams.opened) expect(st.close).toHaveBeenCalled();
    });

    it("does not open a stream while the page is hidden", () => {
        visibility = "hidden";
        renderHook(() => useIntegrity(messages));
        expect(streams.opened).toHaveLength(0);
    });
});
