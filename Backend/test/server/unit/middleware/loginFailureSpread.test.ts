import { LoginFailureSpread } from "../../../../src/middleware/authentication/LoginFailureSpread";

const mk = (o = {}) => new LoginFailureSpread({ windowMs: 60_000, freeFailures: 3, baseMs: 250, maxMs: 3000, alertDistinctIps: 3, ipsPerUserMax: 5, maxKeys: 4, ...o });

describe("LoginFailureSpread delay curve", () => {
    it("is 0 for an unseen user and for the free failures", () => {
        const s = mk();
        expect(s.delayMs("u", 0)).toBe(0);
        for (let i = 0; i < 3; i++) s.recordFailure("u", "1.1.1.1", i);
        expect(s.delayMs("u", 10)).toBe(0);
    });

    it("then base x 2^(failures - free), capped at maxMs", () => {
        const s = mk();
        const seen: number[] = [];
        for (let i = 1; i <= 10; i++) {
            s.recordFailure("u", "1.1.1.1", i);
            seen.push(s.delayMs("u", i));
        }
        expect(seen).toEqual([0, 0, 0, 500, 1000, 2000, 3000, 3000, 3000, 3000]);
    });

    it("never exceeds the 5 s ceiling even when configured higher", () => {
        const s = mk({ maxMs: 999_999, freeFailures: 0, baseMs: 1000 });
        for (let i = 0; i < 40; i++) s.recordFailure("u", "1.1.1.1", i);
        expect(s.delayMs("u", 41)).toBe(5000);
    });

    it("applies per username, not per address", () => {
        const s = mk();
        for (let i = 0; i < 6; i++) s.recordFailure("victim", `10.0.0.${i}`, i);
        expect(s.delayMs("victim", 10)).toBeGreaterThan(0);
        expect(s.delayMs("someone-else", 10)).toBe(0);
    });

    it("lapses with the window", () => {
        const s = mk();
        for (let i = 0; i < 6; i++) s.recordFailure("u", "1.1.1.1", i);
        expect(s.delayMs("u", 59_999)).toBeGreaterThan(0);
        expect(s.delayMs("u", 60_000)).toBe(0);
        const r = s.recordFailure("u", "1.1.1.1", 70_000); // new window starts fresh
        expect(r.failures).toBe(1);
    });
});

describe("LoginFailureSpread alert", () => {
    it("fires once on the first crossing of the distinct-bucket threshold", () => {
        const s = mk();
        expect(s.recordFailure("u", "a", 1)).toMatchObject({ distinctIps: 1, alert: false });
        expect(s.recordFailure("u", "a", 2)).toMatchObject({ distinctIps: 1, alert: false });
        expect(s.recordFailure("u", "b", 3)).toMatchObject({ distinctIps: 2, alert: false });
        expect(s.recordFailure("u", "c", 4)).toMatchObject({ distinctIps: 3, alert: true });
        expect(s.recordFailure("u", "d", 5)).toMatchObject({ distinctIps: 4, alert: false }); // once per window
        expect(s.recordFailure("u", "e", 6).alert).toBe(false);
    });

    it("re-arms in the next window", () => {
        const s = mk();
        for (const ip of ["a", "b", "c"]) s.recordFailure("u", ip, 1);
        const again = ["a", "b", "c"].map((ip, i) => s.recordFailure("u", ip, 61_000 + i));
        expect(again.map((r) => r.alert)).toEqual([false, false, true]);
    });

    it("one noisy address never reaches the distinct-networks threshold (account budget raised out of the way)", () => {
        const s = mk({ accountBudget: 1000 });
        for (let i = 0; i < 50; i++) expect(s.recordFailure("u", "same", i).alert).toBe(false);
    });

    it("caps the buckets remembered per user", () => {
        const s = mk({ ipsPerUserMax: 5, alertDistinctIps: 99 });
        let last = { distinctIps: 0 };
        for (let i = 0; i < 30; i++) last = s.recordFailure("u", `ip${i}`, i);
        expect(last.distinctIps).toBe(5);
        // an already-known bucket is still accepted at the cap
        expect(s.recordFailure("u", "ip0", 40).distinctIps).toBe(5);
    });
});

describe("LoginFailureSpread LRU", () => {
    it("evicts the least-recently-written user past maxKeys", () => {
        const s = mk({ maxKeys: 3 });
        s.recordFailure("a", "x", 1);
        s.recordFailure("b", "x", 2);
        s.recordFailure("c", "x", 3);
        s.recordFailure("a", "x", 4); // a refreshed; b is oldest
        s.recordFailure("d", "x", 5);
        expect(s.size).toBe(3);
        expect(s.delayMs("b", 6)).toBe(0);
        expect(s.recordFailure("b", "x", 7).failures).toBe(1); // b was forgotten
    });

    it("stays bounded under a flood of distinct usernames", () => {
        const s = mk({ maxKeys: 1000 });
        for (let i = 0; i < 20_000; i++) s.recordFailure(`user${i}`, "x", i);
        expect(s.size).toBe(1000);
    });

    it("uses the production defaults when constructed bare (the test env caps the delay at LOGIN_SOFT_DELAY_MAX_MS=20)", () => {
        const s = new LoginFailureSpread();
        for (let i = 0; i < 3; i++) s.recordFailure("u", "x", i);
        expect(s.delayMs("u", 10)).toBe(0); // 3 free failures
        s.recordFailure("u", "x", 4);
        expect(s.delayMs("u", 10)).toBe(20);
    });
});
