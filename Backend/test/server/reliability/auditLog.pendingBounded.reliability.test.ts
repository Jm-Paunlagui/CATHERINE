/**
 * A5: AuditLogService._pending is bounded on EVERY path (not only after a failed
 * flush), the interval timer re-arms after it fires, and a hung insert is
 * abandoned without requeue (no duplicate rows) while still blocking new DB calls.
 */
import AuditLogService from "../../../src/services/AuditLogService";
import AuditLogModel from "../../../src/models/audit.log.model";
import { logger } from "../../../src/utils/logger";

type Rec = import("../../../src/models/audit.log.model").AuditRecord;
const rec = (n: number) => ({ REQUEST_ID: `r${n}`, URL: "/api/v1/x", PARAMS: "x".repeat(200) }) as unknown as Rec;

describe("audit buffer is bounded while a flush is slow", () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeAll(() => {
        (AuditLogService.insertAsync as unknown as { mockRestore?: () => void }).mockRestore?.();
    });
    beforeEach(() => {
        vi.useFakeTimers();
        warn = vi.spyOn(logger, "warning").mockImplementation((async () => {}) as never);
        AuditLogService._pending = [];
        AuditLogService._flushing = null;
        AuditLogService._stuckInsert = null;
        AuditLogService._droppedSinceLog = 0;
        AuditLogService._retryNotBefore = 0;
        if (AuditLogService._flushTimer) clearTimeout(AuditLogService._flushTimer);
        AuditLogService._flushTimer = null;
    });
    afterEach(() => {
        if (AuditLogService._flushTimer) clearTimeout(AuditLogService._flushTimer);
        AuditLogService._flushTimer = null;
        AuditLogService._flushing = null;
        AuditLogService._stuckInsert = null;
        AuditLogService._pending = [];
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("never buffers more than PENDING_MAX rows while the DB insert hangs", async () => {
        let release!: () => void;
        const hung = new Promise<void>((r) => (release = r));
        const batchSizes: number[] = [];
        vi.spyOn(AuditLogModel, "insertBatch").mockImplementation((async (rows: Rec[]) => {
            batchSizes.push(rows.length);
            if (batchSizes.length === 1) await hung;
            return {};
        }) as never);
        vi.spyOn(AuditLogModel, "insert").mockResolvedValue({} as never);

        for (let i = 0; i < 50_000; i++) {
            void AuditLogService.insertAsync(rec(i));
            if (i % 5_000 === 0) await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS);
            expect(AuditLogService.pendingCount).toBeLessThanOrEqual(AuditLogService.PENDING_MAX);
        }
        const buffered = AuditLogService._pending.length;
        release();
        await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS * 2);
        expect(buffered).toBeLessThanOrEqual(AuditLogService.PENDING_MAX);
        expect(Math.max(...batchSizes)).toBeLessThanOrEqual(AuditLogService.PENDING_MAX);
    });

    it("drops the OLDEST rows, counts them, and logs one overflow line on the next flush", async () => {
        vi.spyOn(AuditLogModel, "insertBatch").mockImplementation((async () => ({})) as never);
        // hold the flush so the buffer overflows without draining
        AuditLogService._flushing = new Promise(() => {});
        const cap = AuditLogService.PENDING_MAX;
        for (let i = 0; i < cap + 10; i++) void AuditLogService.insertAsync(rec(i));
        expect(AuditLogService.pendingCount).toBe(cap);
        expect(AuditLogService._pending[0].REQUEST_ID).toBe("r10"); // r0..r9 dropped
        expect(AuditLogService._droppedSinceLog).toBe(10);
        AuditLogService._flushing = null;
        await AuditLogService.flushPending();
        expect(warn.mock.calls.some((c) => String(c[0]).includes("10 oldest"))).toBe(true);
        expect(AuditLogService._droppedSinceLog).toBe(0);
    });

    it("drains the backlog through the interval timer after the slow flush ends, in batches <= PENDING_MAX", async () => {
        let release!: () => void;
        const hung = new Promise<void>((r) => (release = r));
        const batchSizes: number[] = [];
        vi.spyOn(AuditLogModel, "insertBatch").mockImplementation((async (rows: Rec[]) => {
            batchSizes.push(rows.length);
            if (batchSizes.length === 1) await hung;
            return {};
        }) as never);
        vi.spyOn(AuditLogModel, "insert").mockResolvedValue({} as never);

        for (let i = 0; i < 5_000; i++) void AuditLogService.insertAsync(rec(i));
        await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS); // timer fires DURING the slow flush
        release();
        await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS * 10);
        expect(AuditLogService._pending.length).toBe(0);
        void AuditLogService.insertAsync(rec(99_999));
        await vi.advanceTimersByTimeAsync(1);
        expect(Math.max(...batchSizes)).toBeLessThanOrEqual(AuditLogService.PENDING_MAX);
    });

    it("re-arms the flush timer after it fires (the fired handle is cleared)", async () => {
        const insert = vi.spyOn(AuditLogModel, "insert").mockResolvedValue({} as never);
        void AuditLogService.insertAsync(rec(1));
        expect(AuditLogService._flushTimer).not.toBeNull();
        await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS + 1);
        expect(insert).toHaveBeenCalledTimes(1);
        expect(AuditLogService._flushTimer).toBeNull();
        void AuditLogService.insertAsync(rec(2));
        expect(AuditLogService._flushTimer).not.toBeNull();
        await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS + 1);
        expect(insert).toHaveBeenCalledTimes(2);
    });

    /** insertBatch: the first call returns `first`, every later call succeeds. */
    function firstCallReturns(first: Promise<unknown>) {
        let n = 0;
        return vi.spyOn(AuditLogModel, "insertBatch").mockImplementation((() => (++n === 1 ? first : Promise.resolve({}))) as never);
    }

    describe("timeout semantics", () => {
        it("a hung insert times out, is NOT requeued, and blocks new inserts until it settles", async () => {
            let rejectHung!: (e: Error) => void;
            const hung = new Promise((_, rej) => (rejectHung = rej));
            const insert = firstCallReturns(hung);
            vi.spyOn(AuditLogModel, "insert").mockResolvedValue({} as never);
            for (let i = 0; i < 30; i++) void AuditLogService.insertAsync(rec(i)); // size trigger flushes 25
            await vi.advanceTimersByTimeAsync(0);
            await vi.advanceTimersByTimeAsync(AuditLogService.AUDIT_INSERT_TIMEOUT_MS + 1);

            expect(AuditLogService._stuckInsert).not.toBeNull();
            expect(warn.mock.calls.some((c) => String(c[0]).includes("did not finish"))).toBe(true);
            expect(AuditLogService._pending.map((r) => r.REQUEST_ID)).not.toContain("r0"); // no requeue
            const pendingNow = AuditLogService.pendingCount;

            // more traffic: still buffered, no new DB call while stuck
            const second = insert;
            for (let i = 100; i < 140; i++) void AuditLogService.insertAsync(rec(i));
            await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS * 3);
            expect(second).toHaveBeenCalledTimes(1);
            expect(insert).toHaveBeenCalledTimes(1);
            expect(AuditLogService.pendingCount).toBeGreaterThanOrEqual(pendingNow);

            // the late rejection is logged as lost, the guard lifts, and buffering drains
            warn.mockClear();
            rejectHung(new Error("ORA-03113"));
            await vi.advanceTimersByTimeAsync(0);
            expect(warn.mock.calls.some((c) => String(c[0]).includes("later failed") && String(c[0]).includes("ORA-03113"))).toBe(true);
            expect(AuditLogService._stuckInsert).toBeNull();
            await vi.advanceTimersByTimeAsync(AuditLogService.FLUSH_INTERVAL_MS * 2);
            expect(AuditLogService.pendingCount).toBe(0);
        });

        it("a late SUCCESS of the timed-out insert just releases the guard", async () => {
            let resolveHung!: () => void;
            const hung = new Promise<void>((r) => (resolveHung = r));
            firstCallReturns(hung);
            for (let i = 0; i < 25; i++) void AuditLogService.insertAsync(rec(i));
            await vi.advanceTimersByTimeAsync(AuditLogService.AUDIT_INSERT_TIMEOUT_MS + 1);
            expect(AuditLogService._stuckInsert).not.toBeNull();
            warn.mockClear();
            resolveHung();
            await vi.advanceTimersByTimeAsync(0);
            expect(AuditLogService._stuckInsert).toBeNull();
            expect(warn.mock.calls.some((c) => String(c[0]).includes("later failed"))).toBe(false);
        });

        it("shutdown (final) flush still attempts its own insert while one is stuck", async () => {
            firstCallReturns(new Promise(() => {}));
            for (let i = 0; i < 25; i++) void AuditLogService.insertAsync(rec(i));
            await vi.advanceTimersByTimeAsync(AuditLogService.AUDIT_INSERT_TIMEOUT_MS + 1);
            expect(AuditLogService._stuckInsert).not.toBeNull();
            const direct = vi.spyOn(AuditLogModel, "insert").mockResolvedValue({} as never);
            void AuditLogService.insertAsync(rec(500));
            await AuditLogService.flushPending({ final: true });
            expect(direct).toHaveBeenCalledTimes(1);
        });

        it("a failed (not timed-out) insert still requeues, capped at PENDING_MAX", async () => {
            vi.spyOn(AuditLogModel, "insertBatch").mockRejectedValue(new Error("pool exhausted"));
            vi.spyOn(AuditLogModel, "insert").mockRejectedValue(new Error("pool exhausted"));
            for (let i = 0; i < 25; i++) void AuditLogService.insertAsync(rec(i));
            await vi.advanceTimersByTimeAsync(0);
            expect(AuditLogService.pendingCount).toBe(25);
            expect(AuditLogService._stuckInsert).toBeNull();
        });
    });
});
