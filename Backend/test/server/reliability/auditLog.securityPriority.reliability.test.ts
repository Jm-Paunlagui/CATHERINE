/**
 * S5 - CWE-778: when the audit buffer hits PENDING_MAX the OLDEST row used to go,
 * whatever it was, so an attacker (or plain noise) could push a sign-in / admin
 * row out of the record. Now the oldest NON-security row is dropped first; auth /
 * admin rows only when nothing else is left.
 */
import AuditLogService from "../../../src/services/AuditLogService";
import AuditLogModel from "../../../src/models/audit.log.model";
import { logger } from "../../../src/utils/logger";

type Rec = import("../../../src/models/audit.log.model").AuditRecord;
const row = (id: string, endpoint: string) => ({ REQUEST_ID: id, ENDPOINT: endpoint, METHOD: "POST", STATUS_CODE: 200 }) as unknown as Rec;
const sec = (id: string) => row(id, "/api/v1/auth/login");
const noise = (id: string) => row(id, "/api/v1/changelog/public");
const ids = () => AuditLogService._pending.map((r) => r.REQUEST_ID);
const CAP = () => AuditLogService.PENDING_MAX;

describe("audit buffer overflow keeps security rows", () => {
    let warn: ReturnType<typeof vi.spyOn>;
    beforeAll(() => {
        (AuditLogService.insertAsync as unknown as { mockRestore?: () => void }).mockRestore?.();
    });
    beforeEach(() => {
        vi.useFakeTimers();
        warn = vi.spyOn(logger, "warning").mockImplementation((async () => {}) as never);
        AuditLogService._pending = [];
        AuditLogService._flushing = new Promise(() => {}); // hold flushes: the buffer only overflows
        AuditLogService._stuckInsert = null;
        AuditLogService._droppedSinceLog = 0;
        AuditLogService._retryNotBefore = 0;
        if (AuditLogService._flushTimer) clearTimeout(AuditLogService._flushTimer);
        AuditLogService._flushTimer = null;
    });
    afterEach(() => {
        AuditLogService._flushing = null;
        AuditLogService._pending = [];
        if (AuditLogService._flushTimer) clearTimeout(AuditLogService._flushTimer);
        AuditLogService._flushTimer = null;
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("an old sign-in row survives a flood of ordinary rows past the cap", () => {
        void AuditLogService.insertAsync(sec("s0"));
        for (let i = 0; i < CAP() + 10; i++) void AuditLogService.insertAsync(noise(`n${i}`));
        expect(AuditLogService.pendingCount).toBe(CAP());
        expect(ids()).toContain("s0");
        expect(ids()[0]).toBe("s0");
        expect(ids()[1]).toBe("n11"); // n0..n10 (the 11 oldest ordinary rows) were dropped
        expect(AuditLogService._droppedSinceLog).toBe(11);
    });

    it("admin-management and data-purge rows count as security, health/other rows do not", () => {
        void AuditLogService.insertAsync(row("a", "/api/v1/admin-management/:username"));
        void AuditLogService.insertAsync(row("p", "/api/v1/data-purge/execute"));
        for (let i = 0; i < CAP(); i++) void AuditLogService.insertAsync(noise(`n${i}`));
        expect(ids().slice(0, 2)).toEqual(["a", "p"]);
    });

    it("keeps arrival order among survivors", () => {
        void AuditLogService.insertAsync(noise("n0"));
        void AuditLogService.insertAsync(sec("s1"));
        void AuditLogService.insertAsync(noise("n1"));
        void AuditLogService.insertAsync(sec("s2"));
        for (let i = 0; i < CAP() - 2; i++) void AuditLogService.insertAsync(noise(`m${i}`));
        expect(ids().slice(0, 3)).toEqual(["s1", "s2", "m0"]); // n0, n1 were the oldest ordinary rows
    });

    it("drops the oldest security row only when nothing else is left, and says so", async () => {
        for (let i = 0; i < CAP() + 3; i++) void AuditLogService.insertAsync(sec(`s${i}`));
        expect(AuditLogService.pendingCount).toBe(CAP());
        expect(ids()[0]).toBe("s3");
        expect(AuditLogService._securityDroppedSinceLog).toBe(3);
        AuditLogService._flushing = null;
        vi.spyOn(AuditLogModel, "insertBatch").mockResolvedValue({} as never);
        await AuditLogService.flushPending();
        expect(warn.mock.calls.some((c) => /3 security/i.test(String(c[0])))).toBe(true);
        expect(AuditLogService._securityDroppedSinceLog).toBe(0);
    });

    it("requeue after a failed flush also sheds ordinary rows first", async () => {
        AuditLogService._flushing = null;
        vi.spyOn(AuditLogModel, "insertBatch").mockRejectedValue(new Error("pool exhausted"));
        AuditLogService._pending = [sec("s0"), ...Array.from({ length: CAP() + 4 }, (_, i) => noise(`n${i}`))];
        await AuditLogService.flushPending();
        expect(AuditLogService._pending).toHaveLength(CAP());
        expect(ids()[0]).toBe("s0");
    });

    it("stays cheap under a flood with a full buffer of security rows plus noise", () => {
        for (let i = 0; i < 500; i++) void AuditLogService.insertAsync(sec(`s${i}`));
        const t0 = performance.now();
        for (let i = 0; i < 100_000; i++) void AuditLogService.insertAsync(noise(`n${i}`));
        expect(performance.now() - t0).toBeLessThan(1500);
        expect(AuditLogService.pendingCount).toBe(CAP());
        expect(ids().filter((x) => String(x).startsWith("s"))).toHaveLength(500);
    });
});
