/**
 * Security (CWE-409, decompression bomb): the Archive Reader must refuse an entry from its DECLARED
 * uncompressed size, before inflating anything, for both the log ZIP and the audit XLSX path. Real jszip /
 * exceljs buffers are used; the declared size is forged by patching the central-directory record so the
 * tests stay fast (the compressed payload is a few bytes).
 *
 * Proven off-suite: a 104 MB sheet XML (7.5 MB .xlsx) takes exceljs from 462 MB to 4.3 GB RSS.
 */
import { act, renderHook } from "@testing-library/react";
import JSZip from "jszip";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useArchiveReader, { ArchiveValidationError, declaredUncompressedSize, readEntryText } from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import text from "@/features/systemadmin/i18n/en-US";
import { loadExcelJS } from "@/utils/excelUtils";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast.utils", () => ({ toast: { error: toastError, success: vi.fn() } }));

const messages = text.logsManagement.archiveReader;
const MB = 1024 * 1024;

const toArrayBuffer = (u8: Uint8Array): ArrayBuffer => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
const fileOf = (buf: ArrayBuffer, name: string, size?: number): File => {
    const arrayBuffer = vi.fn(async (): Promise<ArrayBuffer> => buf);
    const file = Object.assign(new File([], name), { arrayBuffer });
    if (size !== undefined) Object.defineProperty(file, "size", { value: size });
    return file;
};

/** Rewrite the declared uncompressed size of `entryName` in the central directory (ZIP spec 4.3.12). */
function forgeDeclaredSize(buf: Uint8Array, entryName: string, declared: number): Uint8Array {
    const out = buf.slice();
    const view = new DataView(out.buffer);
    const decoder = new TextDecoder();
    let forged = false;
    for (let i = 0; i + 46 <= out.length; i++) {
        if (view.getUint32(i, true) !== 0x02014b50) continue;
        const nameLen = view.getUint16(i + 28, true);
        if (decoder.decode(out.subarray(i + 46, i + 46 + nameLen)) === entryName) {
            view.setUint32(i + 24, declared, true);
            forged = true;
        }
    }
    if (!forged) throw new Error(`entry ${entryName} not found`);
    return out;
}

beforeEach(() => toastError.mockClear());

describe("declared-size guard (log ZIP)", () => {
    it("refuses a .log entry that declares 400 MB before inflating it", async () => {
        const z = new JSZip();
        z.file("2026/01/01/info.log", "hello\n");
        const bomb = forgeDeclaredSize(await z.generateAsync({ type: "uint8array" }), "2026/01/01/info.log", 400 * MB);

        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(toArrayBuffer(bomb), "bomb.zip")));

        expect(result.current.zipError).toBe(messages.uncompressedLogLimit);
        expect(toastError).toHaveBeenCalledWith(messages.uncompressedLogLimit);
        expect(result.current.logLines).toEqual([]);
    });

    it("still reads an honest archive", async () => {
        const z = new JSZip();
        z.file("2026/01/01/info.log", "a\nb\n");
        const buf = toArrayBuffer(await z.generateAsync({ type: "uint8array" }));
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileOf(buf, "ok.zip")));
        expect(result.current.logLines).toEqual(["a", "b"]);
    });
});

async function xlsxWith(sheetName: string, header: string[]): Promise<Uint8Array> {
    const { Workbook } = await loadExcelJS();
    const wb = new Workbook();
    wb.addWorksheet(sheetName).addRow(header);
    return new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);
}

describe("size guards (audit XLSX)", () => {
    it("refuses an oversized .xlsx by file.size without reading it", async () => {
        const file = fileOf(new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer, "huge.xlsx", 26 * MB);
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(file));

        expect(result.current.excelError).toBe(messages.excelTooLarge);
        expect(file.arrayBuffer).not.toHaveBeenCalled();
    });

    it("refuses a sheet whose declared uncompressed size is 400 MB before exceljs loads it", async () => {
        const bomb = forgeDeclaredSize(await xlsxWith("Audit Records", ["Date"]), "xl/worksheets/sheet1.xml", 400 * MB);
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(toArrayBuffer(bomb), "bomb.xlsx")));

        expect(result.current.excelError).toBe(messages.excelTooLarge);
        expect(toastError).toHaveBeenCalledWith(messages.excelTooLarge);
    });

    it("refuses when the sum of sheets + sharedStrings passes the cap though each is under it", async () => {
        const forged = forgeDeclaredSize(await xlsxWith("Audit Records", ["Date"]), "xl/worksheets/sheet1.xml", 40 * MB);
        const sum = forgeDeclaredSize(forged, "xl/sharedStrings.xml", 40 * MB);
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(toArrayBuffer(sum), "sum.xlsx")));
        expect(result.current.excelError).toBe(messages.excelTooLarge);
    });

    it("does not map inherited Object.prototype names as audit headers", async () => {
        const buf = toArrayBuffer(await xlsxWith("Audit Records", ["constructor", "toString", "__proto__"]));
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileOf(buf, "proto.xlsx")));
        expect(result.current.excelError).toBe(messages.missingAuditColumns);
    });
});

describe("readEntryText (real jszip stream)", () => {
    it("aborts a real inflate shortly after the budget and stops producing chunks", async () => {
        const z = new JSZip();
        z.file("2026/01/01/info.log", "A".repeat(64 * MB)); // compresses to ~64 KB, inflates to 64 MB
        const loaded = await JSZip.loadAsync(await z.generateAsync({ type: "uint8array", compression: "DEFLATE" }));
        const entry = loaded.files["2026/01/01/info.log"];
        expect(declaredUncompressedSize(entry)).toBe(64 * MB);

        let chunks = 0;
        let chars = 0;
        const counted = {
            internalStream: (type: "string") => {
                const stream = (entry as unknown as { internalStream(t: "string"): { on(e: "data", f: (c: unknown) => void): unknown } }).internalStream(type);
                stream.on("data", (c) => {
                    chunks += 1;
                    chars += typeof c === "string" ? c.length : 0;
                });
                return stream;
            },
        };
        await expect(readEntryText(counted, 1 * MB, "too big")).rejects.toBeInstanceOf(ArchiveValidationError);
        const atReject = chunks;
        await new Promise((r) => setTimeout(r, 50));
        expect(chunks).toBe(atReject); // nothing more produced after abort
        expect(chars).toBeLessThan(32 * MB); // jszip inflates in bounded bursts (~16 MB observed); nowhere near 64 MB
    });

    it("rejects entries that are not streamable and tolerates missing/garbage declared sizes", async () => {
        await expect(readEntryText({}, 10, "x")).rejects.toThrow("not streamable");
        expect(declaredUncompressedSize(null)).toBeUndefined();
        expect(declaredUncompressedSize({ _data: null })).toBeUndefined();
        expect(declaredUncompressedSize({ _data: { uncompressedSize: -1 } })).toBeUndefined();
        expect(declaredUncompressedSize({ _data: { uncompressedSize: 7 } })).toBe(7);
    });
});
