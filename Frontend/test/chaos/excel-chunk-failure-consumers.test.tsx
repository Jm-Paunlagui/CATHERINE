/**
 * Chaos: the lazily loaded exceljs chunk fails to load (deploy swapped chunks, flaky network) while a user
 * exports. Every `loadExcelJS` consumer must show its own LOCALIZED failure toast, never the raw
 * "ChunkLoadError ..." text, and must leave its busy flag cleared. CSV (no exceljs) keeps working.
 *
 * Consumers (grep loadExcelJS / excelUtils in src):
 *   - archiveReader.hook   (direct)          -> test/unit/features/archiveReader.errors.test.tsx
 *   - metrics.hook         (exportRowsToFile) -> here
 *   - integrity.hook       (exportRowsToFile) -> here
 *
 * The data hooks' own fetches (useRequest) are replaced with fixed data: what is under test is the export
 * handler's error path, not the fetch layer. exceljs itself is the thing that fails.
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import { useIntegrity } from "@/features/systemadmin/integrity/integrity.hook";
import { useMetrics } from "@/features/systemadmin/metrics/metrics.hook";
import de from "@/features/systemadmin/i18n/de";
import en from "@/features/systemadmin/i18n/en-US";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";
import { loadExcelJS } from "@/utils/excelUtils";

const CHUNK_ERROR = vi.hoisted(() => "ChunkLoadError: Loading chunk exceljs failed. (missing: /_next/static/chunks/exceljs.js)");

vi.mock("exceljs", () => {
    throw new Error(CHUNK_ERROR);
});

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), warning: vi.fn(), info: vi.fn() }));
vi.mock("@/components/ui/toast.utils", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/components/ui/toast.utils")>();
    return { ...actual, toast };
});

vi.mock("@/lib/auth/AuthService", () => ({ default: { isAuth: async () => false } }));

const fixtures = vi.hoisted(() => {
    const refetch = async (): Promise<void> => undefined;
    const table = { key: "T_AUDIT", label: "Audit", pk: "ID", filters: [], enums: [], live: false };
    const snapshot = {
        data: {
            red: {
                "GET /api/v1/a": { count: 10, errorRate: 0.1, p50: 5, p95: 9, p99: 12, avgMs: 6, window: { count: 3, p99: 11 } },
                "POST /api/v1/b": { count: 4, errorRate: 0, p50: 15, p95: 30, p99: 40, avgMs: 20 },
            },
        },
    };
    const results = new Map<string, unknown>([
        ["integrity/tables", [table]],
        ["metrics/snapshot", snapshot],
    ]);
    return { refetch, results };
});

vi.mock("@/hooks/useRequest", () => ({
    useRequest: (key: string | null) => ({ data: key === null ? null : (fixtures.results.get(key) ?? null), loading: false, error: null, refetch: fixtures.refetch }),
    invalidateCache: () => undefined,
}));

const exportRows = vi.hoisted(() => vi.fn());
vi.mock("@/features/systemadmin/integrity/integrity.api", () => ({
    integrityApi: { exportRows, getTables: vi.fn(), getFilterOptions: vi.fn(), getTamper: vi.fn(), browse: vi.fn(), rescan: vi.fn(), createStream: vi.fn() },
}));

let click: MockInstance<() => void>;
beforeEach(() => {
    for (const fn of Object.values(toast)) fn.mockClear();
    exportRows.mockReset();
    exportRows.mockResolvedValue({ data: { data: { rows: [{ ID: 1, NAME: "alice", integrity: "ok" }], total: 1, truncated: false, sweepTruncated: false } } });
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }));
    click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
});
afterEach(() => {
    click.mockRestore();
    vi.unstubAllGlobals();
});

/** Every string the error toast was called with. */
const errorTexts = (): string[] => toast.error.mock.calls.map((args) => String(args[0]));

const locales: Array<[string, SystemAdminText]> = [
    ["en-US", en],
    ["de", de],
];

it("precondition: the exceljs chunk really fails with a raw ChunkLoadError", async () => {
    // Vitest wraps a throwing mock factory; the original chunk error is the cause.
    const err: unknown = await loadExcelJS().then(
        () => null,
        (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    const cause = err instanceof Error ? err.cause : undefined;
    expect(cause instanceof Error ? cause.message : String(err)).toBe(CHUNK_ERROR);
});

describe.each(locales)("exceljs chunk failure (%s)", (_locale, text) => {
    it("metrics: RED export to xlsx shows the localized failure toast, not the chunk error", async () => {
        const messages = text.logsManagement.metrics;
        const { result } = renderHook(() => useMetrics({ messages, needs: ["snapshot"] }));
        await waitFor(() => expect(result.current.redRows.length).toBe(2));

        await act(() => result.current.handleExportRed("xlsx"));

        expect(errorTexts()).toEqual([messages.exportRedMetricsFailed]);
        expect(errorTexts().join(" ")).not.toMatch(/chunk|exceljs|_next/i);
        expect(toast.success).not.toHaveBeenCalled();
        expect(result.current.exportingRed).toBe(false);
        expect(click).not.toHaveBeenCalled();

        // CSV does not need exceljs and still downloads.
        await act(() => result.current.handleExportRed("csv"));
        expect(click).toHaveBeenCalledTimes(1);
        expect(toast.success).toHaveBeenCalledWith(messages.redMetricsExported.replace("{format}", "CSV"));
    });

    it("integrity: row export to xlsx shows the localized failure toast, not the chunk error", async () => {
        const messages = text.integrity.messages;
        const { result } = renderHook(() => useIntegrity(messages));
        expect(result.current.activeTab).toBe("T_AUDIT");

        await act(() => result.current.handleExportRows("xlsx"));

        expect(exportRows).toHaveBeenCalledTimes(1);
        expect(errorTexts()).toEqual([messages.exportFailed]);
        expect(errorTexts().join(" ")).not.toMatch(/chunk|exceljs|_next/i);
        expect(toast.success).not.toHaveBeenCalled();
        expect(result.current.exporting).toBe(false);
        expect(click).not.toHaveBeenCalled();

        await act(() => result.current.handleExportRows("csv"));
        expect(click).toHaveBeenCalledTimes(1);
        expect(toast.success).toHaveBeenCalledWith(messages.exportCompleted.replace("{format}", "CSV"));
    });
});
