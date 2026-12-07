/**
 * A8 - per-line cost of the logger write path.
 *
 * Every request writes >= 2 INFO lines. Before: a new Intl.DateTimeFormat per
 * date lookup (2-3 per line), plus mkdir + O(k) stat calls per line where k is
 * the number of files already rolled today. Now: one cached formatter, a cached
 * file target (stat only on a new date/level, a full file, or every
 * FILE_RESYNC_MS) and mkdir only when the date directory changes.
 *
 * Disk is never touched: fs.promises is stubbed at the adapter boundary.
 */
import { promises as fsp } from "fs";
import path from "path";
import { Logger, logger } from "../../../src/utils/logger";

type LoggerInternals = { currentLevel: number };

describe("logger per-line overhead", () => {
    const L = logger as unknown as LoggerInternals;
    const savedLevel = L.currentLevel;
    afterAll(() => {
        L.currentLevel = savedLevel;
        vi.restoreAllMocks();
    });

    it.each([0, 5, 20])("syscalls per line do not grow with files already rolled today (rolled=%i)", async (rolled) => {
        vi.restoreAllMocks();
        const MAX = Logger.CONFIG.MAX_FILE_SIZE;
        let stats = 0;
        let mkdirs = 0;
        let appends = 0;
        vi.spyOn(fsp, "mkdir").mockImplementation(async () => {
            mkdirs++;
            return undefined;
        });
        vi.spyOn(fsp, "appendFile").mockImplementation(async () => {
            appends++;
        });
        vi.spyOn(fsp, "stat").mockImplementation(async (p) => {
            stats++;
            const m = path.basename(String(p)).match(/_(\d+)\.log$/);
            const idx = m ? Number(m[1]) : 0;
            return { size: idx < rolled ? MAX : 10 } as unknown as Awaited<ReturnType<typeof fsp.stat>>;
        });
        const saved = Logger.CONFIG.CURRENT_LEVEL;
        Logger.CONFIG.CURRENT_LEVEL = "INFO";
        const lg = new Logger(); // fresh instance: empty file-state cache
        Logger.CONFIG.CURRENT_LEVEL = saved;
        const LINES = 50;
        for (let i = 0; i < LINES; i++) lg.info(`perf line ${i}`);
        await lg.flush(5000);
        expect(appends).toBe(LINES);
        expect(stats).toBeLessThanOrEqual(rolled + 2);
        expect(mkdirs).toBeLessThanOrEqual(2);
    });

    it("a cached Intl.DateTimeFormat is far cheaper than constructing one per call", () => {
        const opts = Logger.CONFIG.DATE_OPTIONS;
        const N = 3000;
        const d = new Date();
        const med = (f: () => number) => [f(), f(), f()].sort((a, b) => a - b)[1];
        const construct = med(() => {
            const s = performance.now();
            for (let i = 0; i < N; i++) new Intl.DateTimeFormat("en-CA", opts).formatToParts(d);
            return performance.now() - s;
        });
        const cachedFmt = new Intl.DateTimeFormat("en-CA", opts);
        const cached = med(() => {
            const s = performance.now();
            for (let i = 0; i < N; i++) cachedFmt.formatToParts(d);
            return performance.now() - s;
        });
        expect(construct).toBeGreaterThan(2 * cached); // the reason the logger caches it
    });

    it("the logger constructs at most one DateTimeFormat across many lines", async () => {
        vi.restoreAllMocks();
        vi.spyOn(fsp, "mkdir").mockResolvedValue(undefined);
        vi.spyOn(fsp, "appendFile").mockResolvedValue(undefined);
        vi.spyOn(fsp, "stat").mockResolvedValue({ size: 0 } as unknown as Awaited<ReturnType<typeof fsp.stat>>);
        const ctor = vi.spyOn(Intl, "DateTimeFormat");
        const lg = new Logger();
        lg.currentLevel = 6;
        for (let i = 0; i < 200; i++) lg.info(`line ${i}`);
        await lg.flush(10_000);
        expect(ctor.mock.calls.length).toBeLessThanOrEqual(1);
    });

    it("CPU per line stays flat as the burst grows (enqueue + drain, zero-latency fs stub)", async () => {
        vi.restoreAllMocks();
        vi.spyOn(fsp, "mkdir").mockResolvedValue(undefined);
        vi.spyOn(fsp, "appendFile").mockResolvedValue(undefined);
        vi.spyOn(fsp, "stat").mockResolvedValue({ size: 0 } as unknown as Awaited<ReturnType<typeof fsp.stat>>);
        L.currentLevel = 6;
        const perLine = async (n: number) => {
            const c0 = process.cpuUsage();
            for (let i = 0; i < n; i++) logger.info(`[GET @ /api/v1/x?i=${i}]`, { _isHttpRequest: true, method: "GET" });
            await logger.flush(30_000);
            const c = process.cpuUsage(c0);
            return (c.user + c.system) / n;
        };
        await perLine(300); // warm-up
        const small = await perLine(500);
        const large = await perLine(2000);
        expect(large).toBeLessThan(3 * small + 200);
    });
});
