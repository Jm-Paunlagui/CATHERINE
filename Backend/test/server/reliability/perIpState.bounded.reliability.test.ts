/**
 * A4 (CWE-770): per-IP state is bounded and IPv6 is keyed on the /64.
 * SuspiciousIpTracker used to keep one record per distinct source address.
 */
import { SuspiciousIpTracker } from "../../../src/middleware/security/SuspiciousIpTracker";
import { RATE_LIMIT_DEFAULTS } from "../../../src/constants/rateLimits";

describe("SuspiciousIpTracker is bounded", () => {
    let t: SuspiciousIpTracker;
    afterEach(() => t?.dispose());

    it("200k strikes inside one /64 keep exactly one record", () => {
        t = new SuspiciousIpTracker();
        for (let i = 0; i < 200_000; i++) t.strike(`2001:db8:0:1:${(i >>> 16).toString(16)}:${(i & 0xffff).toString(16)}::1`);
        expect(t.records.size).toBe(1);
    });

    it("150k distinct /64s never exceed maxKeys", () => {
        t = new SuspiciousIpTracker({ maxKeys: 10_000 });
        for (let i = 0; i < 150_000; i++) {
            t.strike(`2001:db8:${(i >>> 16).toString(16)}:${(i & 0xffff).toString(16)}::1`);
        }
        expect(t.records.size).toBeLessThanOrEqual(10_000);
    });

    it("the default cap is the shared constant", () => {
        t = new SuspiciousIpTracker();
        expect(t._maxKeys).toBe(RATE_LIMIT_DEFAULTS.SUSPICIOUS_IP_MAX_KEYS);
    });

    it("blocked records survive a flood of fresh addresses", () => {
        t = new SuspiciousIpTracker({ threshold: 1, blockMs: 3_600_000, maxKeys: 500 });
        const now = 1_000_000;
        for (let i = 0; i < 100; i++) t.strike(`10.1.0.${i}`, now); // 100 blocked
        // lower the threshold effect: further records are non-blocked only if never reaching threshold,
        // so use applyBlock-free fresh addresses that DO reach the threshold as well; they fill to the cap
        for (let i = 0; i < 20_000; i++) t.strike(`10.2.${i >> 8}.${i & 255}`, now + 1);
        expect(t.records.size).toBeLessThanOrEqual(500);
        for (let i = 0; i < 100; i++) expect(t.isBlocked(`10.1.0.${i}`, now + 2)).toBe(true);
    });

    it("non-blocked records are evicted before blocked ones", () => {
        t = new SuspiciousIpTracker({ threshold: 5, blockMs: 3_600_000, maxKeys: 300 });
        const now = 1_000_000;
        for (let i = 0; i < 100; i++) for (let k = 0; k < 5; k++) t.strike(`10.1.0.${i}`, now); // blocked
        for (let i = 0; i < 50_000; i++) t.strike(`10.3.${i >> 8}.${i & 255}`, now + 1); // 1 strike each, never blocked
        expect(t.records.size).toBeLessThanOrEqual(300);
        for (let i = 0; i < 100; i++) expect(t.isBlocked(`10.1.0.${i}`, now + 2)).toBe(true);
    });
});
