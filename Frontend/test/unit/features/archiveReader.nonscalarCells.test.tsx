/**
 * DEFECT PROBE (D1): ArchiveRow is typed as scalar (string | number) cells, but rich-text, formula and error
 * cells (what Excel writes once a user edits and re-saves the audit export) reach excelRows as raw objects.
 * The hook only unwraps Date and `{ text }` (hyperlink) values. The Archive Reader tab then renders the object.
 */
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ArchiveReaderTab from "@/features/systemadmin/logsmanagement/components/ArchiveReaderTab";
import useArchiveReader from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import text from "@/features/systemadmin/i18n/en-US";
import { loadExcelJS } from "@/utils/excelUtils";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

vi.mock("@/components/ui/toast.utils", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
const messages = text.logsManagement.archiveReader;
const fileOf = (buf: ArrayBuffer): File => Object.assign(new File([], "audit.xlsx"), { arrayBuffer: async (): Promise<ArrayBuffer> => buf });

async function editedWorkbook(): Promise<ArrayBuffer> {
    const { Workbook } = await loadExcelJS();
    const wb = new Workbook();
    const ws = wb.addWorksheet("Audit Records");
    ws.addRow(["Request ID", "Username", "Status Code"]);
    const r = ws.addRow(["x", "y", 1]);
    r.getCell(1).value = { richText: [{ text: "req-" }, { font: { bold: true }, text: "1" }] };
    r.getCell(2).value = { formula: 'CONCAT("al","ice")', result: "alice", date1904: false };
    r.getCell(3).value = { error: "#N/A" };
    const u8 = new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);
    return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
}

describe("archive reader non-scalar cells (E4)", () => {
    it("every parsed cell is a string or number", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(async () => result.current.handleExcelFile(fileOf(await editedWorkbook())));
        const row = result.current.excelRows[0] ?? {};
        expect(Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v]))).toEqual({ REQUEST_ID: "string", USERNAME: "string", STATUS_CODE: "string" });
    });

    it("the Archive Reader tab renders such a workbook without throwing", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(async () => result.current.handleExcelFile(fileOf(await editedWorkbook())));
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        expect(() => renderWithProviders(<ArchiveReaderTab hook={result.current} />)).not.toThrow();
        spy.mockRestore();
    });
});
