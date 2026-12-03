/**
 * tableRowKeys.test.tsx — a feature tab that feeds <Table> gives every row an
 * `id`, so React never warns about missing or duplicate list keys.
 *
 * `<Table>` keys each row by `row.id` (falling back to the index). The metrics
 * and logs tabs were migrated to map their rows to `{ ...row, id }`; this pins
 * that with the Archive Reader tab, whose hook is a plain typed object — no
 * network, no workbook parsing — so the only variable is the row data.
 *
 * Console hygiene: `console.error` is spied for the duration of the render and
 * asserted against React's key warnings specifically, then restored.
 */
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, type MockInstance } from "vitest";

import ArchiveReaderTab from "@/features/systemadmin/logsmanagement/components/ArchiveReaderTab";
import type { ArchiveRow, UseArchiveReaderResult } from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const ROWS: ArchiveRow[] = [
    { CREATED_AT: "2026-11-01T08:00:00Z", REQUEST_ID: "req-aaa", USERNAME: "ada", METHOD: "GET", ENDPOINT: "/api/v1/widgets", STATUS_CODE: 200, RESPONSE_TIME_MS: 12, CLIENT_IP: "10.0.0.1" },
    { CREATED_AT: "2026-11-01T08:00:01Z", REQUEST_ID: "req-bbb", USERNAME: "bob", METHOD: "POST", ENDPOINT: "/api/v1/widgets", STATUS_CODE: 201, RESPONSE_TIME_MS: 30, CLIENT_IP: "10.0.0.2" },
    // Same REQUEST_ID as the first row: keys must not be derived from row content.
    { CREATED_AT: "2026-11-01T08:00:02Z", REQUEST_ID: "req-aaa", USERNAME: "ada", METHOD: "GET", ENDPOINT: "/api/v1/widgets", STATUS_CODE: 304, RESPONSE_TIME_MS: 4, CLIENT_IP: "10.0.0.1" },
];

function archiveHook(rows: ArchiveRow[]): UseArchiveReaderResult {
    const noop = (): void => {};
    const noopAsync = async (): Promise<void> => {};
    return {
        excelFileName: "audit.xlsx",
        excelRows: rows,
        excelLoading: false,
        excelError: "",
        handleExcelFile: noopAsync,
        clearExcel: noop,
        zipFileName: "",
        logLines: [],
        zipFileCount: 0,
        zipLoading: false,
        zipError: "",
        handleZipFile: noopAsync,
        clearZip: noop,
        search: "",
        handleSearchChange: noop,
        page: 1,
        setPage: noop,
        pageSize: 25,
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
    };
}

/** React's list-key warnings ("unique \"key\" prop", "two children with the same key"). */
const KEY_WARNING = /unique "key" prop|same key|Each child in a list/i;

function keyWarnings(spy: MockInstance<(...args: unknown[]) => void>): string[] {
    return spy.mock.calls.map((args) => args.map(String).join(" ")).filter((msg) => KEY_WARNING.test(msg));
}

let errorSpy: MockInstance<(...args: unknown[]) => void> | undefined;
afterEach(() => {
    errorSpy?.mockRestore();
    errorSpy = undefined;
});

describe("Table row keys — ArchiveReaderTab", () => {
    it("renders every row (precondition: the table really has >= 2 rows)", () => {
        renderWithProviders(<ArchiveReaderTab hook={archiveHook(ROWS)} />);
        expect(screen.getByText("bob")).toBeInTheDocument();
        expect(screen.getAllByText("ada")).toHaveLength(2);
    });

    it("emits no React missing/duplicate key warning for multiple rows", () => {
        errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        renderWithProviders(<ArchiveReaderTab hook={archiveHook(ROWS)} />);
        expect(screen.getAllByRole("row").length).toBeGreaterThanOrEqual(ROWS.length + 1); // header + body rows
        expect(keyWarnings(errorSpy)).toEqual([]);
    });

    it("emits no key warning when the rows change (re-keyed list re-render)", () => {
        errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        const { rerender } = renderWithProviders(<ArchiveReaderTab hook={archiveHook(ROWS)} />);
        rerender(<ArchiveReaderTab hook={archiveHook([...ROWS].reverse())} />);
        expect(keyWarnings(errorSpy)).toEqual([]);
    });
});
