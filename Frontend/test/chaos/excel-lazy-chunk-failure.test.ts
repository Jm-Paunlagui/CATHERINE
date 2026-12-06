import { afterEach, describe, expect, it, vi } from "vitest";

describe("chaos: exceljs lazy chunk fails to load", () => {
    afterEach(() => {
        vi.doUnmock("exceljs");
        vi.resetModules();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("xlsx export rejects while csv export still works", async () => {
        vi.resetModules();
        vi.doMock("exceljs", () => {
            throw new Error("ChunkLoadError");
        });
        vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:x"), revokeObjectURL: vi.fn() }));
        const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

        const { exportRowsToFile } = await import("@/utils/excelUtils");

        await expect(exportRowsToFile({ format: "xlsx", header: ["A"], rows: [{ A: "1" }], filenameBase: "x" })).rejects.toThrow();
        expect(click).not.toHaveBeenCalled();

        await expect(exportRowsToFile({ format: "csv", header: ["A"], rows: [{ A: "1" }], filenameBase: "x" })).resolves.toBeUndefined();
        expect(click).toHaveBeenCalledTimes(1);
    });
});
