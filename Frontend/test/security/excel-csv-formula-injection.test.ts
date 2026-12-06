import { describe, expect, it } from "vitest";

import { buildCsvContent } from "@/utils/excelUtils";

const BOM = String.fromCharCode(0xfeff);

/** CWE-1236: CSV formula injection. */
describe("buildCsvContent formula-injection guard (CWE-1236)", () => {
    it.each(["=1+1", "+SUM(A1)", "-2+3", "@cmd"])("prefixes %s with an apostrophe", (payload) => {
        const csv = buildCsvContent(["V"], [{ V: payload }]);
        expect(csv.split("\r\n")[1]).toBe(`'${payload}`);
    });

    it("leaves pure-digit values untouched", () => {
        expect(buildCsvContent(["V"], [{ V: "12345" }]).split("\r\n")[1]).toBe("12345");
    });

    it("quotes fields with comma, quote, or newline per RFC 4180 (after the guard)", () => {
        const csv = buildCsvContent(["V"], [{ V: 'a,"b"' }, { V: "line1\nline2" }, { V: '=a,"x"' }]);
        const [, r1, ...rest] = csv.split("\r\n");
        expect(r1).toBe('"a,""b"""');
        expect(rest.join("\r\n")).toContain('"line1\nline2"');
        expect(rest.join("\r\n")).toContain(`"'=a,""x"""`);
    });

    it("starts with a UTF-8 BOM and joins with CRLF", () => {
        const csv = buildCsvContent(["A", "B"], [{ A: "1", B: "2" }]);
        expect(csv.startsWith(BOM)).toBe(true);
        expect(csv).toBe(`${BOM}A,B\r\n1,2`);
    });
});
