/** A4: SuspiciousIpTracker keys on the /64, caps its records and never evicts a blocked one. */
const log = vi.hoisted(() => ({ notice: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn(), debug: vi.fn() }));
vi.mock("../../../../src/utils/logger", () => ({ logger: log }));

import { SuspiciousIpTracker } from "../../../../src/middleware/security/SuspiciousIpTracker";
import { SecurityFilterMiddleware } from "../../../../src/middleware/security/SecurityFilterMiddleware";
import { RATE_LIMIT_DEFAULTS } from "../../../../src/constants/rateLimits";

describe("SuspiciousIpTracker hardening", () => {
    let tr: SuspiciousIpTracker;
    afterEach(() => tr?.dispose());
    beforeEach(() => Object.values(log).forEach((f) => f.mockClear()));

    it("one /64 shares one record, whatever the interface id", () => {
        tr = new SuspiciousIpTracker({ threshold: 3 });
        tr.strike("2001:db8:0:1::1", 1000);
        tr.strike("2001:db8:0:1:ffff::2", 1000);
        const r = tr.strike("2001:0db8:0000:0001::3", 1000);
        expect(tr.records.size).toBe(1);
        expect(r.blocked).toBe(true);
        expect(tr.isBlocked("2001:db8:0:1:1234:5678:9abc:def0", 1001)).toBe(true);
        expect(tr.isBlocked("2001:db8:0:2::1", 1001)).toBe(false);
    });

    it("IPv4-mapped addresses share the IPv4 record", () => {
        tr = new SuspiciousIpTracker({ threshold: 2 });
        tr.strike("10.0.0.1", 1);
        expect(tr.strike("::ffff:10.0.0.1", 1).blocked).toBe(true);
    });

    it("unblock and applyBlock normalise the key too", () => {
        tr = new SuspiciousIpTracker();
        tr.applyBlock("2001:db8:0:9::5", 5000, 1000);
        expect(tr.isBlocked("2001:db8:0:9::99", 1001)).toBe(true);
        expect(tr.unblock("2001:db8:0:9::1")).toBe(true);
        expect(tr.records.size).toBe(0);
    });

    it("defaults to the shared cap", () => {
        tr = new SuspiciousIpTracker();
        expect(tr._maxKeys).toBe(RATE_LIMIT_DEFAULTS.SUSPICIOUS_IP_MAX_KEYS);
        const f = new SecurityFilterMiddleware();
        expect(f._tracker._maxKeys).toBe(RATE_LIMIT_DEFAULTS.SUSPICIOUS_IP_MAX_KEYS);
        f._tracker.dispose();
    });

    it("at the cap a new offender evicts the oldest NON-blocked record (LRU by strike)", () => {
        tr = new SuspiciousIpTracker({ threshold: 100, maxKeys: 3 });
        tr.strike("10.0.0.1", 1);
        tr.strike("10.0.0.2", 2);
        tr.strike("10.0.0.3", 3);
        tr.strike("10.0.0.1", 4); // refresh: .1 is now newest, .2 oldest
        tr.strike("10.0.0.4", 5);
        expect([...tr.records.keys()]).toEqual(["10.0.0.3", "10.0.0.1", "10.0.0.4"]);
        expect(tr.records.size).toBe(3);
    });

    it("blocked records survive eviction", () => {
        tr = new SuspiciousIpTracker({ threshold: 1, blockMs: 100_000, maxKeys: 3 });
        tr.strike("10.0.0.1", 1); // blocked
        tr.strike("10.0.0.2", 2); // blocked
        tr.applyBlock("10.0.0.3", 90_000, 3);
        const r = tr.strike("10.0.0.4", 4); // all blocked: not tracked
        expect(r).toEqual({ blocked: false, blockedUntil: 0, justBlocked: false });
        expect(tr.records.size).toBe(3);
        expect(tr.isBlocked("10.0.0.1", 5)).toBe(true);
        expect(tr.records.has("10.0.0.4")).toBe(false);
    });

    it("when every record is blocked it warns at most once per gap and does not rescan within 1 s", () => {
        tr = new SuspiciousIpTracker({ threshold: 1, blockMs: 10_000_000, maxKeys: 2 });
        tr.strike("10.0.0.1", 1_000);
        tr.strike("10.0.0.2", 1_000);
        for (let i = 0; i < 20; i++) tr.strike(`10.9.0.${i}`, 2_000 + i); // same second
        expect(log.warning.mock.calls.filter((c) => String(c[0]).includes("full"))).toHaveLength(1);
        expect(tr._lastFullScan).toBe(2_000); // one scan; the rest were skipped inside the 1 s gap
        // after the log gap another warning is allowed
        tr.strike("10.8.0.1", 2_000 + 61_000);
        expect(log.warning.mock.calls.filter((c) => String(c[0]).includes("full"))).toHaveLength(2);
    });

    it("D6: applyBlock at the cap evicts a lapsed record, else the soonest-expiring block, and always applies", () => {
        tr = new SuspiciousIpTracker({ threshold: 1, blockMs: 100, maxKeys: 2 });
        tr.strike("10.0.0.1", 1_000); // blocked until 1100
        tr.strike("10.0.0.2", 1_000);
        tr.applyBlock("10.0.0.3", 9_999_999, 5_000); // both lapsed -> room made
        expect(tr.records.has("10.0.0.3")).toBe(true);
        expect(tr.records.size).toBe(2);
        tr.applyBlock("10.0.0.4", 9_999_999, 5_001);
        // all blocked now (10.0.0.3 until 9_999_999, 10.0.0.4 until 9_999_999): a primary block still applies
        log.warning.mockClear();
        tr.applyBlock("10.0.0.5", 9_999_999, 5_002);
        expect(tr.records.has("10.0.0.5")).toBe(true);
        expect(tr.isBlocked("10.0.0.5", 5_003)).toBe(true);
        expect(tr.records.size).toBe(2);
        expect(log.warning.mock.calls.filter((c) => String(c[0]).includes("evicted"))).toHaveLength(1);
        // second forced eviction inside the throttle gap does not warn again
        tr.applyBlock("10.0.0.6", 9_999_999, 5_003);
        expect(tr.records.has("10.0.0.6")).toBe(true);
        expect(log.warning.mock.calls.filter((c) => String(c[0]).includes("evicted"))).toHaveLength(1);
    });

    it("D6: a zero-capacity tracker still applies a mirrored block (nothing to evict)", () => {
        tr = new SuspiciousIpTracker({ threshold: 1, maxKeys: 0 });
        tr.applyBlock("10.0.2.1", 900_000, 1_000);
        expect(tr.isBlocked("10.0.2.1", 1_001)).toBe(true);
    });

    it("D6: forced eviction removes the soonest-expiring block, not a later one", () => {
        tr = new SuspiciousIpTracker({ threshold: 1, blockMs: 1_000_000, maxKeys: 2 });
        tr.applyBlock("10.0.1.1", 900_000, 1_000);
        tr.applyBlock("10.0.1.2", 500_000, 1_000);
        tr.applyBlock("10.0.1.3", 700_000, 1_001);
        expect(tr.records.has("10.0.1.2")).toBe(false);
        expect(tr.records.has("10.0.1.1")).toBe(true);
        expect(tr.records.has("10.0.1.3")).toBe(true);
    });
});
