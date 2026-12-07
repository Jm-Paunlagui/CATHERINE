/**
 * Security (CWE-409, decompression bomb): the Archive Reader stops reading log entries as soon as the
 * uncompressed total passes the 200 MB cap, before splitting the over-limit entry into lines.
 *
 * jszip is replaced by an in-memory archive here because a real 200 MB archive is too slow for a unit run;
 * the entry-count cap and every other throw site run against the real library in
 * test/unit/features/archiveReader.parse.test.tsx.
 */
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useArchiveReader from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import text from "@/features/systemadmin/i18n/en-US";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast.utils", () => ({ toast: { error: toastError, success: vi.fn() } }));

const reads = vi.hoisted(() => ({ names: [] as string[] }));
vi.mock("jszip", () => {
    const HALF_CAP = 100 * 1024 * 1024 + 1; // two entries -> 200 MB + 2 chars
    let big: string | undefined;
    const entry = (name: string) => ({
        name,
        dir: false,
        internalStream: () => {
            const listeners: { data: Array<(c: unknown) => void>; end: Array<() => void> } = { data: [], end: [] };
            const stream = {
                on(evt: "data" | "end" | "error", fn: (arg?: never) => void) {
                    if (evt !== "error") (listeners[evt] as Array<(arg?: never) => void>).push(fn);
                    return stream;
                },
                pause: () => stream,
                resume() {
                    setTimeout(() => {
                        reads.names.push(name);
                        big ??= "x".repeat(HALF_CAP);
                        listeners.data.forEach((fn) => fn(big));
                        listeners.end.forEach((fn) => fn());
                    }, 0);
                    return stream;
                },
            };
            return stream;
        },
    });
    const files = { a: entry("2026/12/01/a.log"), b: entry("2026/12/01/b.log"), c: entry("2026/12/01/c.log") };
    return { default: { loadAsync: async () => ({ files, file: () => null }) } };
});

const messages = text.logsManagement.archiveReader;
const PK = new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer;
const file = Object.assign(new File([], "bomb.zip"), { arrayBuffer: async (): Promise<ArrayBuffer> => PK });

beforeEach(() => {
    toastError.mockClear();
    reads.names = [];
});

describe("archive reader uncompressed-size cap", () => {
    it("rejects once the running total passes 200 MB and reads no further entries", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(file));

        expect(result.current.zipError).toBe(messages.uncompressedLogLimit);
        expect(toastError).toHaveBeenCalledWith(messages.uncompressedLogLimit);
        expect(reads.names).toEqual(["2026/12/01/a.log", "2026/12/01/b.log"]);
        expect(result.current.logLines).toEqual([]);
        expect(result.current.zipFileCount).toBe(0);
        expect(result.current.zipFileName).toBe("");
    }, 30_000);
});
