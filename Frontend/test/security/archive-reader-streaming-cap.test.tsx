/**
 * Security (CWE-409): a LYING header (declares a few bytes, inflates to far more) must not get past the cap.
 * The hook counts characters as chunks arrive and aborts the stream once the running total passes 200 MB.
 * jszip is replaced by a counting stream so no real 200 MB is allocated by the archive itself.
 */
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useArchiveReader from "@/features/systemadmin/logsmanagement/archiveReader.hook";
import text from "@/features/systemadmin/i18n/en-US";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast.utils", () => ({ toast: { error: toastError, success: vi.fn() } }));

const probe = vi.hoisted(() => ({ emitted: 0, paused: false, asyncCalled: false }));
vi.mock("jszip", () => {
    const CHUNK = "x".repeat(1024 * 1024);
    const TOTAL_CHUNKS = 2000; // 2000 MB if never aborted
    const makeStream = () => {
        const listeners: Record<string, Array<(arg?: unknown) => void>> = { data: [], end: [], error: [] };
        let timer: ReturnType<typeof setTimeout> | undefined;
        const stream = {
            on(evt: string, fn: (arg?: unknown) => void) {
                listeners[evt]?.push(fn);
                return stream;
            },
            pause() {
                probe.paused = true;
                if (timer) clearTimeout(timer);
                return stream;
            },
            resume() {
                const tick = (): void => {
                    if (probe.paused) return;
                    if (probe.emitted >= TOTAL_CHUNKS) {
                        listeners.end?.forEach((fn) => fn());
                        return;
                    }
                    probe.emitted += 1;
                    listeners.data?.forEach((fn) => fn(CHUNK));
                    timer = setTimeout(tick, 0);
                };
                timer = setTimeout(tick, 0);
                return stream;
            },
        };
        return stream;
    };
    const entry = {
        name: "2026/12/01/a.log",
        dir: false,
        _data: { uncompressedSize: 10 }, // lying header
        internalStream: makeStream,
        async: async (): Promise<string> => {
            probe.asyncCalled = true;
            return "x".repeat(300 * 1024 * 1024);
        },
    };
    return { default: { loadAsync: async () => ({ files: { a: entry }, file: () => null }) } };
});

const messages = text.logsManagement.archiveReader;
const PK = new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer;
const file = Object.assign(new File([], "liar.zip"), { arrayBuffer: async (): Promise<ArrayBuffer> => PK });

beforeEach(() => {
    toastError.mockClear();
    probe.emitted = 0;
    probe.paused = false;
    probe.asyncCalled = false;
});

describe("streaming cap (lying header)", () => {
    it("aborts the stream shortly after 200 MB and rejects with the localized limit message", async () => {
        const { result } = renderHook(() => useArchiveReader(messages));
        await act(() => result.current.handleZipFile(file));

        expect(result.current.zipError).toBe(messages.uncompressedLogLimit);
        expect(probe.asyncCalled).toBe(false);
        expect(probe.paused).toBe(true);
        expect(probe.emitted).toBe(201); // 200 MB allowed, chunk 201 trips the cap, then nothing more
        await new Promise((r) => setTimeout(r, 20));
        expect(probe.emitted).toBe(201); // abort really stopped the producer
        expect(result.current.logLines).toEqual([]);
    }, 30_000);
});
