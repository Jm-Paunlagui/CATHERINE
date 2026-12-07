import { SlidingWindowCounter } from "../../../../src/middleware/security/SlidingWindowCounter";

describe("SlidingWindowCounter.clearKey (A6)", () => {
    const W = 60_000;
    const now = 1_700_000_080_000; // 40 s into a window (not on a boundary)

    it("frees a client by BASE key: both live window keys are deleted", () => {
        const c = new SlidingWindowCounter();
        c.hit("rl:ip:1.1.1.1", 1, W, now - W); // previous window
        c.hit("rl:ip:1.1.1.1", 1, W, now); // current window
        expect(c.size).toBe(2);
        expect(c.clearKey("rl:ip:1.1.1.1", W, now)).toBe(2);
        expect(c.size).toBe(0);
        expect(c.hit("rl:ip:1.1.1.1", 1, W, now).allowed).toBe(true);
        c.close();
    });

    it("returns 0 and touches nothing for an unknown key, and leaves other clients alone", () => {
        const c = new SlidingWindowCounter();
        c.hit("rl:ip:2.2.2.2", 5, W, now);
        expect(c.clearKey("rl:ip:9.9.9.9", W, now)).toBe(0);
        expect(c.size).toBe(1);
        c.close();
    });

    it("`del` with a base key deletes nothing (the reason clearKey exists)", () => {
        const c = new SlidingWindowCounter();
        c.hit("rl:ip:3.3.3.3", 5, W, now);
        expect(c.del("rl:ip:3.3.3.3")).toBe(0);
        expect(c.size).toBe(1);
        c.close();
    });

    it("defaults `now` to the clock", () => {
        const c = new SlidingWindowCounter();
        c.hit("k", 5, W);
        expect(c.clearKey("k", W)).toBe(1);
        c.close();
    });
});
