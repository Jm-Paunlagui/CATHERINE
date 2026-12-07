import { describe, expect, it } from "vitest";
import { toArchiveCell } from "@/features/systemadmin/logsmanagement/archiveReader.hook";

describe("toArchiveCell", () => {
    it.each([
        ["null", null, ""],
        ["undefined", undefined, ""],
        ["string", "abc", "abc"],
        ["number", 42, 42],
        ["boolean", true, "true"],
        ["date", new Date("2026-01-02T03:04:05.000Z"), "2026-01-02T03:04:05.000Z"],
        ["rich text", { richText: [{ text: "a" }, { text: "b" }, { font: {} }, null] }, "ab"],
        ["formula result", { formula: "A1+1", result: 7 }, 7],
        ["shared formula without result", { sharedFormula: "A1" }, ""],
        ["formula without result", { formula: "A1" }, ""],
        ["error", { error: "#DIV/0!" }, "#DIV/0!"],
        ["hyperlink", { text: "req-1", hyperlink: "http://x" }, "req-1"],
        ["hyperlink with rich text", { text: { richText: [{ text: "x" }, { text: "y" }] }, hyperlink: "h" }, "xy"],
        ["formula result rich text", { formula: "A1", result: { richText: [{ text: "r" }] } }, "r"],
        ["unknown object", { foo: 1 }, ""],
        ["symbol", Symbol("s"), ""],
    ])("%s", (_label, input, expected) => {
        expect(toArchiveCell(input)).toBe(expected);
    });

    it("stops at max depth instead of recursing forever", () => {
        let deep: unknown = "end";
        for (let i = 0; i < 10; i++) deep = { text: deep };
        expect(toArchiveCell(deep)).toBe("");
    });
});
