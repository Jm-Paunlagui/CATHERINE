/**
 * Stale-chunk recovery: the reload-once guard, and the error boundaries that must trigger it because
 * React does not re-dispatch boundary-caught errors (e.g. a failed `next/dynamic` chunk) to `window`.
 */
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LocaleError from "@/app/[lang]/error";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { reloadOnceForStaleChunk } from "@/utils/staleChunkReload";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

vi.mock("@/utils/clientLogger", () => ({ default: { error: vi.fn(() => Promise.resolve(null)) } }));
vi.mock("@/utils/staleChunkReload", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/utils/staleChunkReload")>()), reloadOnceForStaleChunk: vi.fn(() => true) }));

const actual = await vi.importActual<typeof import("@/utils/staleChunkReload")>("@/utils/staleChunkReload");
const reloadSpy = vi.mocked(reloadOnceForStaleChunk);

function chunkError(): Error {
    return Object.assign(new Error("Failed to load chunk /_next/static/chunks/abc.js from module 1"), { name: "ChunkLoadError" });
}

function Thrower({ error }: { error: Error }): never {
    throw error;
}

beforeEach(() => sessionStorage.clear());
afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe("reloadOnceForStaleChunk guard", () => {
    it("reloads once, then not again within the cooldown, then again after it", () => {
        vi.useFakeTimers({ now: 1_000_000 });
        const reload = vi.fn();
        expect(actual.reloadOnceForStaleChunk(reload)).toBe(true);
        expect(actual.reloadOnceForStaleChunk(reload)).toBe(false);
        expect(reload).toHaveBeenCalledTimes(1);

        vi.setSystemTime(1_000_000 + 60_001);
        expect(actual.reloadOnceForStaleChunk(reload)).toBe(true);
        expect(reload).toHaveBeenCalledTimes(2);
    });

    it("recognises Turbopack/webpack ChunkLoadError and failed dynamic imports only", () => {
        expect(actual.isChunkLoadError(chunkError())).toBe(true);
        expect(actual.isChunkLoadError(new TypeError("Failed to fetch dynamically imported module: /x.js"))).toBe(true);
        expect(actual.isChunkLoadError(new Error("boom"))).toBe(false);
        expect(actual.isChunkLoadError(null)).toBe(false);
    });

    it.each(["getItem", "setItem"] as const)("does not reload when storage %s fails", (method) => {
        vi.spyOn(Storage.prototype, method).mockImplementation(() => {
            throw new DOMException("Storage blocked", "SecurityError");
        });
        const reload = vi.fn();
        expect(actual.reloadOnceForStaleChunk(reload)).toBe(false);
        expect(reload).not.toHaveBeenCalled();
    });
});

describe("error boundaries reload once on a stale chunk", () => {
    it("[lang]/error.tsx", () => {
        renderWithProviders(<LocaleError error={chunkError()} reset={() => {}} />);
        expect(reloadSpy).toHaveBeenCalledTimes(1);
    });

    it("[lang]/error.tsx ignores ordinary errors", () => {
        renderWithProviders(<LocaleError error={new Error("boom")} reset={() => {}} />);
        expect(reloadSpy).not.toHaveBeenCalled();
    });

    it("ErrorBoundary", () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        // As in ClientProviderChain: the boundary sits under the [lang] layout's LocaleProvider.
        const renderBoundary = (error: Error) =>
            render(
                <LocaleProvider locale="en" dict={getDictionary("en")}>
                    <ErrorBoundary>
                        <Thrower error={error} />
                    </ErrorBoundary>
                </LocaleProvider>,
            );
        renderBoundary(chunkError());
        expect(reloadSpy).toHaveBeenCalledTimes(1);

        reloadSpy.mockClear();
        renderBoundary(new Error("boom"));
        expect(reloadSpy).not.toHaveBeenCalled();
        consoleError.mockRestore();
    });
});
