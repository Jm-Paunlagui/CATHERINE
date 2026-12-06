import { ipBucket } from "../../../../src/utils/http/ipBucket";
import { isIp } from "../../../../src/utils/cluster/ipcSchemas";

describe("ipBucket", () => {
    it("returns IPv4 unchanged", () => {
        expect(ipBucket("203.0.113.9")).toBe("203.0.113.9");
    });

    it("unwraps IPv4-mapped IPv6 to the IPv4 string", () => {
        expect(ipBucket("::ffff:10.1.2.3")).toBe("10.1.2.3");
        expect(ipBucket("::FFFF:10.1.2.3")).toBe("10.1.2.3");
    });

    it("keys IPv6 on the /64: same /64 shares a bucket, different /64 does not", () => {
        const a = ipBucket("2001:db8:0:1::1");
        expect(ipBucket("2001:db8:0:1:ffff:ffff:ffff:ffff")).toBe(a);
        expect(ipBucket("2001:0db8:0000:0001:abcd::5")).toBe(a);
        expect(ipBucket("2001:db8:0:2::1")).not.toBe(a);
    });

    it("renders lower case, no leading zeros, and a trailing ::", () => {
        expect(ipBucket("2001:DB8:0:1::1")).toBe("2001:db8:0:1::");
        expect(ipBucket("2001:0db8:0000:0000:0000:0000:0000:0001")).toBe("2001:db8:0:0::");
    });

    it("handles :: at the start, the middle and a compressed first hextets", () => {
        expect(ipBucket("::1")).toBe("0:0:0:0::");
        expect(ipBucket("fe80::1")).toBe("fe80:0:0:0::");
        expect(ipBucket("2001:db8::")).toBe("2001:db8:0:0::");
    });

    it("strips a zone id", () => {
        expect(ipBucket("fe80::1%eth0")).toBe("fe80:0:0:0::");
    });

    it("handles an embedded IPv4 tail that is not ::ffff:", () => {
        expect(ipBucket("64:ff9b::1.2.3.4")).toBe("64:ff9b:0:0::");
    });

    it("returns non-IP values unchanged", () => {
        expect(ipBucket("unknown")).toBe("unknown");
        expect(ipBucket("")).toBe("");
        expect(ipBucket("not-an-ip")).toBe("not-an-ip");
        expect(ipBucket("1:2:3:4:5:6:7:8:9")).toBe("1:2:3:4:5:6:7:8:9");
    });

    it("produces a value the cluster IPC schema still accepts as an IP", () => {
        expect(isIp(ipBucket("2001:db8:0:1::1"))).toBe(true);
        expect(isIp(ipBucket("10.0.0.1"))).toBe(true);
    });

    it("is idempotent", () => {
        const b = ipBucket("2001:db8:0:1::1");
        expect(ipBucket(b)).toBe(b);
    });
});
