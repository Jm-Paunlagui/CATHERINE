/**
 * Integration: ArchiveReaderTab feeding a 1000-row page into the shared <Table> is windowed, and its row
 * actions still work on visible rows.
 */
import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import ArchiveReaderTab from "@/features/systemadmin/logsmanagement/components/ArchiveReaderTab";
import type { ArchiveRow, UseArchiveReaderResult } from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import { renderWithProviders } from "@test/helpers/renderWithProviders";
import { installVirtualViewport } from "@test/helpers/virtualViewport";

const makeRows = (n: number): ArchiveRow[] =>
    Array.from({ length: n }, (_, i) => ({ CREATED_AT: "2026-11-01T08:00:00Z", REQUEST_ID: `req-${i}`, USERNAME: `user-${i}`, METHOD: "GET", ENDPOINT: "/api/v1/widgets", STATUS_CODE: 200, RESPONSE_TIME_MS: 12, CLIENT_IP: "10.0.0.1" }));

function archiveHook(rows: ArchiveRow[], overrides: Partial<UseArchiveReaderResult> = {}): UseArchiveReaderResult {
    const noop = (): void => {};
    const noopAsync = async (): Promise<void> => {};
    return {
        excelFileName: "audit.xlsx",
        excelRows: rows,
        excelLoading: false,
        excelError: "",
        handleExcelFile: noopAsync,
        clearExcel: noop,
        zipFileName: "logs.zip",
        logLines: ["line"],
        zipFileCount: 1,
        zipLoading: false,
        zipError: "",
        handleZipFile: noopAsync,
        clearZip: noop,
        search: "",
        handleSearchChange: noop,
        page: 1,
        setPage: noop,
        pageSize: 1000,
        setPageSize: noop,
        totalPages: 1,
        pageRows: rows,
        filteredCount: rows.length,
        handleViewRow: noop,
        modalHook: {
            logsModalOpen: false,
            handleCloseLogsModal: noop,
            selectedRow: null,
            requestLogsData: null,
            requestLogsLoading: false,
            handleExportTrace: noop,
            apiError: null,
            setApiError: noop,
        },
        ...overrides,
    };
}

const KEY_WARNING = /unique "key" prop|same key|Each child in a list/i;

let restore: () => void;
let errorSpy: MockInstance<(...args: unknown[]) => void> | undefined;
beforeEach(() => {
    restore = installVirtualViewport({ viewportPx: 600, rowPx: 37 });
});
afterEach(() => {
    restore();
    errorSpy?.mockRestore();
    errorSpy = undefined;
});

describe("ArchiveReaderTab with a 1000-row page", () => {
    it("windows the table and keeps the Trace action working", () => {
        errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        const rows = makeRows(1000);
        const handleViewRow = vi.fn();
        renderWithProviders(<ArchiveReaderTab hook={archiveHook(rows, { handleViewRow })} />);

        const body = document.querySelectorAll("tbody tr[data-index]");
        expect(document.querySelector("[data-table-scroller]")).not.toBeNull();
        expect(body.length).toBeGreaterThan(0);
        expect(body.length).toBeLessThan(50);

        const firstRow = body[0] as HTMLElement;
        fireEvent.click(within(firstRow).getByRole("button", { name: /trace/i }));
        expect(handleViewRow).toHaveBeenCalledTimes(1);
        expect(handleViewRow).toHaveBeenCalledWith(expect.objectContaining({ REQUEST_ID: "req-0" }));

        expect(screen.queryByText("user-999")).toBeNull();
        const warnings = errorSpy.mock.calls.map((args) => args.map(String).join(" ")).filter((m) => KEY_WARNING.test(m));
        expect(warnings).toEqual([]);
    });
});
