/** L9: chunk-load / unknown failures show the localized fallback; the hook's own validation messages stay verbatim. */
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useArchiveReader from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import text from "@/features/systemadmin/i18n/en-US";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast.utils", () => ({ toast: { error: toastError, success: vi.fn() } }));
vi.mock("@/utils/excelUtils", () => ({
    loadExcelJS: async () => {
        throw new Error("ChunkLoadError: Loading chunk 123 failed");
    },
}));
vi.mock("jszip", () => {
    throw new Error("ChunkLoadError: Loading chunk 456 failed");
});

const messages = text.logsManagement.archiveReader;
const fileWith = (bytes: number[]): File => Object.assign(new File([], "x"), { arrayBuffer: async () => new Uint8Array(bytes).buffer });
const PK = [0x50, 0x4b, 0x03, 0x04];

beforeEach(() => toastError.mockClear());

describe("archive reader error text", () => {
    it("excel chunk failure shows localized fallback, not the raw message", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleExcelFile(fileWith(PK)));
        expect(result.current.excelError).toBe(messages.excelReadFailed);
        expect(toastError).toHaveBeenCalledWith(messages.excelReadFailed);
    });

    it("zip chunk failure shows localized fallback, not the raw message", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileWith(PK)));
        expect(result.current.zipError).toBe(messages.zipReadFailed);
        expect(toastError).toHaveBeenCalledWith(messages.zipReadFailed);
    });

    it("own validation messages are kept verbatim", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(fileWith([1, 2, 3, 4])));
        expect(result.current.zipError).toBe(messages.zipBadSignature);
        await act(() => result.current.handleExcelFile(fileWith([1, 2, 3, 4])));
        expect(result.current.excelError).toBe(messages.excelBadSignature);
    });
});
