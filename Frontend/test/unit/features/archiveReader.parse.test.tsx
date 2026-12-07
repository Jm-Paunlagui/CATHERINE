/**
 * useArchiveReader — every throw site, both success paths, and the generic-error fallback, driven by REAL
 * exceljs / jszip buffers (the parsing is what is under test, so the libraries are not mocked). Only the
 * toast side effect is replaced.
 */
import { act, renderHook } from "@testing-library/react";
import JSZip from "jszip";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useArchiveReader, { ArchiveValidationError, buildTrace, hasZipMagic, phaseRank, type ArchiveRow } from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import text from "@/features/systemadmin/i18n/en-US";
import { loadExcelJS } from "@/utils/excelUtils";

const toastError = vi.hoisted(() => vi.fn());
const toastSuccess = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast.utils", () => ({ toast: { error: toastError, success: toastSuccess } }));

const messages = text.logsManagement.archiveReader;
type Workbook = InstanceType<Awaited<ReturnType<typeof loadExcelJS>>["Workbook"]>;

const fileOf = (buf: ArrayBuffer, name: string): File => Object.assign(new File([], name), { arrayBuffer: async (): Promise<ArrayBuffer> => buf });
const toArrayBuffer = (u8: Uint8Array): ArrayBuffer => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;

async function xlsx(build: (wb: Workbook) => void): Promise<ArrayBuffer> {
    const { Workbook } = await loadExcelJS();
    const wb = new Workbook();
    build(wb);
    return toArrayBuffer(new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer));
}

async function zip(entries: Record<string, string>, dirs: string[] = []): Promise<ArrayBuffer> {
    const z = new JSZip();
    for (const d of dirs) z.folder(d);
    for (const [name, body] of Object.entries(entries)) z.file(name, body);
    return toArrayBuffer(await z.generateAsync({ type: "uint8array" }));
}

const AUDIT_HEADER = ["Date", "Request ID", "Username", "Method", "Endpoint", "Status Code", "Response Time (ms)", "Client IP", "Unmapped"];

beforeEach(() => {
    toastError.mockClear();
    toastSuccess.mockClear();
});

describe("pure helpers", () => {
    it("hasZipMagic rejects short and wrong-signature buffers", () => {
        expect(hasZipMagic(new Uint8Array([0x50, 0x4b, 0x03]).buffer)).toBe(false);
        expect(hasZipMagic(new Uint8Array([0x50, 0x4b, 0x05, 0x06]).buffer)).toBe(false);
        expect(hasZipMagic(new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0]).buffer)).toBe(true);
    });

    it("phaseRank orders Incoming < other < Complete", () => {
        expect(phaseRank("[Incoming Request] x")).toBe(0);
        expect(phaseRank("db query")).toBe(1);
        expect(phaseRank("[Request Complete] x")).toBe(2);
    });

    it("buildTrace returns [] for no id and sorts by padded timestamp then phase", () => {
        expect(buildTrace(["[r1] a"], null)).toEqual([]);
        expect(buildTrace(["[r1] a"], "")).toEqual([]);
        const lines = ["[2026-12-01 10:00:00.500] [r1] middle", "[2026-12-01 10:00:00] [r1] [Request Complete]", "[2026-12-01 10:00:00] [r1] [Incoming Request]", "[2026-12-01 09:00:00] [r2] other request", "no timestamp [r1]"];
        expect(buildTrace(lines, "r1")).toEqual(["no timestamp [r1]", "[2026-12-01 10:00:00] [r1] [Incoming Request]", "[2026-12-01 10:00:00] [r1] [Request Complete]", "[2026-12-01 10:00:00.500] [r1] middle"]);
    });

    it("ArchiveValidationError carries its name and message", () => {
        const e = new ArchiveValidationError("boom");
        expect(e).toBeInstanceOf(Error);
        expect(e.name).toBe("ArchiveValidationError");
        expect(e.message).toBe("boom");
    });
});

describe("Excel slot", () => {
    it("ignores a null/undefined file", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(null));
        await act(() => result.current.handleExcelFile(undefined));
        expect(result.current.excelLoading).toBe(false);
        expect(toastError).not.toHaveBeenCalled();
        expect(toastSuccess).not.toHaveBeenCalled();
    });

    it("throw site 1 — bad signature: localized validation message, slot reset", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(new TextEncoder().encode("not a zip").buffer as ArrayBuffer, "a.xlsx")));
        expect(result.current.excelError).toBe(messages.excelBadSignature);
        expect(result.current.excelFileName).toBe("");
        expect(result.current.excelLoading).toBe(false);
        expect(toastError).toHaveBeenCalledWith(messages.excelBadSignature);
    });

    it("a plain log ZIP (no workbook parts) parses as an empty workbook and reports the missing sheet", async () => {
        const buf = await zip({ "2026/12/01/info.log": "x" });
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(buf, "logs.zip")));
        expect(result.current.excelError).toBe(messages.missingAuditSheet);
    });

    it("throw site 2 — workbook without an 'Audit Records' sheet", async () => {
        const buf = await xlsx((wb) => wb.addWorksheet("Other").addRow(["Date"]));
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(buf, "wrong.xlsx")));
        expect(result.current.excelError).toBe(messages.missingAuditSheet);
        expect(toastError).toHaveBeenCalledWith(messages.missingAuditSheet);
    });

    it("throw site 3 — sheet whose header row has no recognised audit column", async () => {
        const buf = await xlsx((wb) => {
            const ws = wb.addWorksheet("Audit Records");
            ws.addRow(["Foo", "Bar"]);
            ws.addRow([1, 2]);
        });
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(buf, "cols.xlsx")));
        expect(result.current.excelError).toBe(messages.missingAuditColumns);
        expect(result.current.excelRows).toEqual([]);
    });

    it("generic fallback — a PK-signed buffer exceljs cannot parse shows excelReadFailed, not the library text", async () => {
        const corrupt = new Uint8Array(64);
        corrupt.set([0x50, 0x4b, 0x03, 0x04]);
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(corrupt.buffer, "corrupt.xlsx")));
        expect(result.current.excelError).toBe(messages.excelReadFailed);
        expect(toastError).toHaveBeenCalledTimes(1);
        expect(toastError).toHaveBeenCalledWith(messages.excelReadFailed);
    });

    it("an ArchiveValidationError with an empty localized message falls back to the generic text", async () => {
        const { result } = renderHook(() => useArchiveReader({ ...messages, excelBadSignature: "" }));
        await act(() => result.current.handleExcelFile(fileOf(new Uint8Array([1, 2, 3, 4]).buffer, "a.xlsx")));
        expect(result.current.excelError).toBe(messages.excelReadFailed);
    });

    it("success — maps known headers, converts Date and {text} cells, blanks empty cells, ignores unmapped columns", async () => {
        const when = new Date("2026-11-30T08:15:00.000Z");
        const buf = await xlsx((wb) => {
            const ws = wb.addWorksheet("Audit Records");
            ws.addRow(AUDIT_HEADER);
            ws.addRow([when, "req-1", "alice", "GET", "/api/v1/a", 200, 12, "10.0.0.1", "ignored"]);
            const r = ws.addRow([when, "req-2", null, "POST", "/api/v1/b", 500, 30, "10.0.0.2"]);
            r.getCell(2).value = { text: "req-2", hyperlink: "https://example.invalid/req-2" };
        });
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(buf, "audit.xlsx")));

        expect(result.current.excelError).toBe("");
        expect(result.current.excelFileName).toBe("audit.xlsx");
        expect(result.current.excelLoading).toBe(false);
        const rows: ArchiveRow[] = result.current.excelRows;
        expect(rows).toHaveLength(2);
        expect(rows[0]).toEqual({ CREATED_AT: when.toISOString(), REQUEST_ID: "req-1", USERNAME: "alice", METHOD: "GET", ENDPOINT: "/api/v1/a", STATUS_CODE: 200, RESPONSE_TIME_MS: 12, CLIENT_IP: "10.0.0.1" });
        expect(rows[1]?.REQUEST_ID).toBe("req-2");
        expect(rows[1]?.USERNAME).toBe("");
        expect(Object.keys(rows[0] ?? {})).not.toContain("Unmapped");
        expect(toastSuccess).toHaveBeenCalledWith(messages.loadedAuditRecords.replace("{count}", "2").replace("{file}", "audit.xlsx"));

        act(() => result.current.clearExcel());
        expect(result.current.excelRows).toEqual([]);
        expect(result.current.excelFileName).toBe("");
        expect(result.current.page).toBe(1);
    });
});

describe("ZIP slot", () => {
    it("ignores a null file", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(null));
        expect(toastError).not.toHaveBeenCalled();
    });

    it("throw site 1 — bad signature", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(new Uint8Array([0, 1, 2, 3]).buffer, "x.zip")));
        expect(result.current.zipError).toBe(messages.zipBadSignature);
        expect(result.current.zipFileName).toBe("");
        expect(result.current.zipLoading).toBe(false);
    });

    it("throw site 2 — an Office document ([Content_Types].xml) is rejected", async () => {
        const buf = await xlsx((wb) => wb.addWorksheet("Audit Records").addRow(["Date"]));
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(buf, "audit.xlsx")));
        expect(result.current.zipError).toBe(messages.officeFileInsteadOfZip);
        expect(toastError).toHaveBeenCalledWith(messages.officeFileInsteadOfZip);
    });

    it("throw site 3 — more than 2000 file entries trips the entry cap (directories not counted)", async () => {
        const entries: Record<string, string> = {};
        for (let i = 0; i < 2001; i++) entries[`2026/12/01/f${i}.log`] = "";
        const buf = await zip(entries, ["2026", "2026/12"]);
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(buf, "many.zip")));
        expect(result.current.zipError).toBe(messages.zipEntryLimit.replace("{count}", "2001").replace("{max}", "2000"));
    }, 30_000);

    it("throw site 4 — no YYYY/MM/DD/<name>.log entries", async () => {
        const buf = await zip({ "readme.txt": "hi", "2026/12/01/nested/deep.log": "x", "logs/info.log": "y" });
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(buf, "wrong.zip")));
        expect(result.current.zipError).toBe(messages.missingLogEntries);
    });

    it("generic fallback — PK signature but a corrupt archive shows zipReadFailed", async () => {
        const corrupt = new Uint8Array(64);
        corrupt.set([0x50, 0x4b, 0x03, 0x04]);
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(corrupt.buffer, "corrupt.zip")));
        expect(result.current.zipError).toBe(messages.zipReadFailed);
        expect(toastError).toHaveBeenCalledWith(messages.zipReadFailed);
    });

    it("success — reads only .log entries, trims lines, drops blanks, counts files", async () => {
        const buf = await zip(
            {
                "2026/12/01/info.log": "[2026-12-01 10:00:00] [r1] [Incoming Request]\n\n  [2026-12-01 10:00:01] [r1] [Request Complete]  \n",
                "2026/12/01/error.log": "[2026-12-01 10:00:00.200] [r1] db error\n",
                "2026/12/01/notes.txt": "must not be read",
            },
            ["2026/12/01"],
        );
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(buf, "logs.zip")));

        expect(result.current.zipError).toBe("");
        expect(result.current.zipFileName).toBe("logs.zip");
        expect(result.current.zipFileCount).toBe(2);
        expect(result.current.logLines).toHaveLength(3);
        expect(result.current.logLines).toContain("[2026-12-01 10:00:01] [r1] [Request Complete]");
        expect(result.current.logLines.some((l) => l.includes("must not be read"))).toBe(false);
        expect(toastSuccess).toHaveBeenCalledWith(messages.loadedLogLines.replace("{count}", "3").replace("{countFiles}", "2"));

        // Trace modal built from the loaded lines.
        act(() => result.current.handleViewRow({ REQUEST_ID: "r1" }));
        expect(result.current.modalHook.logsModalOpen).toBe(true);
        expect(result.current.modalHook.selectedRow).toEqual({ REQUEST_ID: "r1" });
        expect(result.current.modalHook.requestLogsData?.data.lines).toEqual(["[2026-12-01 10:00:00] [r1] [Incoming Request]", "[2026-12-01 10:00:00.200] [r1] db error", "[2026-12-01 10:00:01] [r1] [Request Complete]"]);
        act(() => result.current.modalHook.handleCloseLogsModal());
        expect(result.current.modalHook.logsModalOpen).toBe(false);
        expect(result.current.modalHook.selectedRow).toBeNull();
        expect(result.current.modalHook.requestLogsData?.data.lines).toEqual([]);

        // A row with no request id opens an empty trace.
        act(() => result.current.handleViewRow({ USERNAME: "x" }));
        expect(result.current.modalHook.requestLogsData?.data.lines).toEqual([]);

        // Offline modal: export/apiError setters are inert.
        expect(() => {
            void result.current.modalHook.handleExportTrace(null, "2026-12-01");
            result.current.modalHook.setApiError(null);
        }).not.toThrow();
        expect(result.current.modalHook.apiError).toBeNull();

        act(() => result.current.clearZip());
        expect(result.current.logLines).toEqual([]);
        expect(result.current.zipFileName).toBe("");
        expect(result.current.zipFileCount).toBe(0);
    });
});

describe("search and pagination", () => {
    async function loaded(n: number, withStatus = true) {
        const buf = await xlsx((wb) => {
            const ws = wb.addWorksheet("Audit Records");
            ws.addRow(withStatus ? ["Request ID", "Username", "Status Code"] : ["Request ID", "Username"]);
            for (let i = 0; i < n; i++) ws.addRow(withStatus ? [`req-${i}`, i % 2 ? "bob" : "alice", i === 0 ? 404 : 200] : [`req-${i}`, "alice"]);
        });
        const hook = renderHook(() => useArchiveReader(messages));
        await act(() => hook.result.current.handleExcelFile(fileOf(buf, "audit.xlsx")));
        return hook;
    }

    it("paginates at 20 by default and setPageSize resets to page 1", async () => {
        const { result } = await loaded(45);
        expect(result.current.pageSize).toBe(20);
        expect(result.current.totalPages).toBe(3);
        expect(result.current.pageRows).toHaveLength(20);
        act(() => result.current.setPage(3));
        expect(result.current.pageRows).toHaveLength(5);
        act(() => result.current.setPageSize(50));
        expect(result.current.page).toBe(1);
        expect(result.current.totalPages).toBe(1);
        expect(result.current.pageRows).toHaveLength(45);
    });

    it("search filters case-insensitively (numeric status too) and resets the page", async () => {
        const { result } = await loaded(45);
        act(() => result.current.setPage(2));
        act(() => result.current.handleSearchChange("  BOB "));
        expect(result.current.page).toBe(1);
        expect(result.current.filteredCount).toBe(22);
        act(() => result.current.handleSearchChange("404"));
        expect(result.current.filteredCount).toBe(1);
        expect(result.current.pageRows[0]?.REQUEST_ID).toBe("req-0");
        act(() => result.current.handleSearchChange(""));
        expect(result.current.filteredCount).toBe(45);
    });

    it("a workbook without a Status Code column never matches the text 'undefined'", async () => {
        const { result } = await loaded(3, false);
        act(() => result.current.handleSearchChange("undef"));
        expect(result.current.filteredCount).toBe(0);
        expect(result.current.totalPages).toBe(1);
    });
});
