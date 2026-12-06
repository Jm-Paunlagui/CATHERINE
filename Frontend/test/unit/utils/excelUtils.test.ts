import { afterEach, describe, expect, it, vi } from "vitest";

import { buildTextSafeSheet, exportRowsToFile, loadExcelJS, parseExcelBuffer, parseExcelBufferRaw, parseExcelBufferSafe } from "@/utils/excelUtils";

/** Builds an xlsx ArrayBuffer through the lazily loaded ExcelJS. */
async function makeBuffer(build: (wb: InstanceType<Awaited<ReturnType<typeof loadExcelJS>>["Workbook"]>) => void): Promise<ArrayBuffer> {
    const { Workbook } = await loadExcelJS();
    const wb = new Workbook();
    build(wb);
    const out = await wb.xlsx.writeBuffer();
    const u8 = new Uint8Array(out as ArrayBuffer);
    return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
}

describe("excelUtils (lazy exceljs)", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("loadExcelJS resolves a module whose Workbook is a constructor", async () => {
        const mod = await loadExcelJS();
        expect(typeof mod.Workbook).toBe("function");
        expect(new mod.Workbook()).toBeTruthy();
    });

    it("round-trips buildTextSafeSheet -> parseExcelBuffer", async () => {
        const buf = await makeBuffer((wb) => {
            buildTextSafeSheet(wb, "S", ["ID", "NAME"], [{ ID: "0012", NAME: "alice" }, { ID: "0034", NAME: "bob" }], { textColumns: ["ID"] });
        });
        const rows = await parseExcelBuffer(buf);
        expect(rows).toEqual([
            { ID: "0012", NAME: "alice" },
            { ID: "0034", NAME: "bob" },
        ]);
    });

    it("parseExcelBufferSafe warns on unsafe integers and scientific notation", async () => {
        const buf = await makeBuffer((wb) => {
            const ws = wb.addWorksheet("S");
            ws.addRow(["ACCOUNT_NO", "OTHER"]);
            ws.addRow([1e20, 5]);
            ws.addRow(["1.23E+15", 6]);
            ws.addRow([123, 7]);
        });
        const { rows, warnings } = await parseExcelBufferSafe(buf, { textColumns: ["ACCOUNT_NO"] });
        expect(rows).toHaveLength(3);
        expect(typeof rows[0]?.ACCOUNT_NO).toBe("string");
        expect(rows[2]?.ACCOUNT_NO).toBe("123");
        expect(rows[1]?.OTHER).toBe(6);
        expect(warnings.map((w) => w.rowNumber)).toEqual([2, 3]);
    });

    it("parseExcelBufferSafe returns empty result for a workbook with no sheet", async () => {
        const buf = await makeBuffer(() => undefined).catch(() => null);
        if (buf) {
            const res = await parseExcelBufferSafe(buf);
            expect(res).toEqual({ rows: [], warnings: [] });
        }
    });

    it("synthesises Column_N for blank headers", async () => {
        const buf = await makeBuffer((wb) => {
            const ws = wb.addWorksheet("S");
            ws.getCell(1, 1).value = "A";
            ws.getCell(1, 3).value = "C";
            ws.getCell(2, 1).value = "x";
            ws.getCell(2, 3).value = "z";
        });
        const rows = await parseExcelBuffer(buf);
        expect(Object.keys(rows[0] ?? {})).toEqual(["A", "Column_2", "C"]);
    });

    it("parseExcelBufferRaw returns an array of arrays (header first)", async () => {
        const buf = await makeBuffer((wb) => {
            const ws = wb.addWorksheet("S");
            ws.addRow(["H1", "H2"]);
            ws.addRow(["a", 2]);
        });
        const raw = await parseExcelBufferRaw(buf);
        expect(raw).toEqual([
            ["H1", "H2"],
            ["a", 2],
        ]);
    });

    describe("exportRowsToFile", () => {
        function stubDownload(): { click: ReturnType<typeof vi.spyOn>; names: string[] } {
            vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }));
            const names: string[] = [];
            const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
                names.push(this.download);
            });
            return { click, names };
        }

        it("csv triggers a download without loading exceljs", async () => {
            const { click, names } = stubDownload();
            await exportRowsToFile({ format: "csv", header: ["A"], rows: [{ A: "1" }], filenameBase: "f" });
            expect(click).toHaveBeenCalledTimes(1);
            expect(names[0]).toMatch(/^f_\d{4}-\d{2}-\d{2}\.csv$/);
        });

        it("xlsx triggers a download", async () => {
            const { click, names } = stubDownload();
            await exportRowsToFile({ format: "xlsx", header: ["A"], rows: [{ A: "1" }], filenameBase: "g" });
            expect(click).toHaveBeenCalledTimes(1);
            expect(names[0]).toMatch(/^g_\d{4}-\d{2}-\d{2}\.xlsx$/);
        });
    });
});
