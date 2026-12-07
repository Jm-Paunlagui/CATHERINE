import { parseTrustProxy } from "../../../../src/config/trustProxy";

describe("parseTrustProxy: accepted", () => {
    it.each([
        [undefined, false],
        ["", false],
        ["false", false],
        ["FALSE", false],
        ["0", false],
        ["1", 1],
        ["2", 2],
        ["10", 10],
    ])("%s -> %s", (raw, value) => {
        expect(parseTrustProxy(raw as string | undefined)).toEqual({ ok: true, value });
    });

    it("accepts named ranges, addresses and CIDRs at or above the floors", () => {
        const raw = "loopback, linklocal, uniquelocal, 10.0.0.0/8, 192.168.1.5, 192.0.2.0/24, 2001:db8::/32, ::1";
        expect(parseTrustProxy(raw)).toEqual({
            ok: true,
            value: ["loopback", "linklocal", "uniquelocal", "10.0.0.0/8", "192.168.1.5", "192.0.2.0/24", "2001:db8::/32", "::1"],
        });
    });
});

describe("parseTrustProxy: refused", () => {
    it.each(["true", "TRUE", " true "])("refuses %j (trusts every hop)", (raw) => {
        const r = parseTrustProxy(raw);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toMatch(/every hop/);
    });

    it.each([
        "0.0.0.0/0",
        "::/0",
        "10.0.0.0/7",
        "2001:db8::/31",
        "10.0.0.0/33",
        "2001:db8::/129",
        "10.0.0.0/",
        "10.0.0.0/abc",
        "11",
        "-1",
        "1.5",
        "loopback,,10.0.0.1",
        "loopback, bogus",
        "999.1.1.1",
        "hello",
    ])("refuses %j", (raw) => {
        expect(parseTrustProxy(raw).ok).toBe(false);
    });

    it("names the offending entry", () => {
        const r = parseTrustProxy("loopback, 0.0.0.0/0");
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.reason).toContain("0.0.0.0/0");
    });
});
