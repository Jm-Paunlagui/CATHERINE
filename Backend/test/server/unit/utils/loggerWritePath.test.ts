/** A8: logger write path - cached file target, rollover, ENOENT retry, date change, level probe. */
import fs from "fs";
import os from "os";
import path from "path";
import { promises as fsp } from "fs";
import { Logger } from "../../../../src/utils/logger";

const KEYS = ["LOG_BASE_DIR", "CURRENT_LEVEL", "CONSOLE_OUTPUT", "MAX_FILE_SIZE", "FILE_RESYNC_MS"] as const;
const saved: Record<string, unknown> = {};
let dir: string;

function make(level = "DEBUG") {
    Logger.CONFIG.CURRENT_LEVEL = level;
    return new Logger();
}
function lines(file: string): string[] {
    return fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
}
function find(name: string): string[] {
    const out: string[] = [];
    const walk = (d: string) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p);
            else if (e.name === name) out.push(p);
        }
    };
    walk(dir);
    return out;
}

beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "logger-wp-"));
    for (const k of KEYS) saved[k] = (Logger.CONFIG as Record<string, unknown>)[k];
    Logger.CONFIG.LOG_BASE_DIR = dir;
    Logger.CONFIG.CONSOLE_OUTPUT = false;
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    for (const k of KEYS) (Logger.CONFIG as Record<string, unknown>)[k] = saved[k];
    fs.rmSync(dir, { recursive: true, force: true });
});

describe("Logger.isLevelEnabled", () => {
    it("mirrors the level filter", () => {
        const lg = make("WARNING");
        expect(lg.isLevelEnabled("ERROR")).toBe(true);
        expect(lg.isLevelEnabled("WARNING")).toBe(true);
        expect(lg.isLevelEnabled("INFO")).toBe(false);
        expect(lg.isLevelEnabled("DEBUG")).toBe(false);
        expect(lg.isLevelEnabled("NOT_A_LEVEL")).toBe(false);
    });
});

describe("cached file target", () => {
    it("costs one appendFile per line and one stat/mkdir for the whole burst", async () => {
        const lg = make("INFO");
        const stat = vi.spyOn(fsp, "stat");
        const mkdir = vi.spyOn(fsp, "mkdir");
        const append = vi.spyOn(fsp, "appendFile");
        for (let i = 0; i < 40; i++) lg.info(`line ${i}`);
        await lg.flush(5000);
        expect(append).toHaveBeenCalledTimes(40);
        expect(stat).toHaveBeenCalledTimes(1);
        expect(mkdir).toHaveBeenCalledTimes(1);
        const [file] = find("info.log");
        expect(lines(file)).toHaveLength(40);
    });

    it("never splits or truncates a line", async () => {
        const lg = make("INFO");
        const big = "x".repeat(50_000);
        lg.info(big);
        lg.info("tail");
        await lg.flush(5000);
        const [file] = find("info.log");
        const l = lines(file);
        expect(l).toHaveLength(2);
        expect(l[0]).toContain(big);
    });

    it("rolls over to level_N.log when the cached size reaches the limit and loses no line", async () => {
        Logger.CONFIG.MAX_FILE_SIZE = 600;
        const lg = make("INFO");
        for (let i = 0; i < 12; i++) lg.info(`rollover line number ${i} ${"y".repeat(60)}`);
        await lg.flush(5000);
        const files: string[] = [];
        const walk = (d: string) => {
            for (const e of fs.readdirSync(d, { withFileTypes: true })) {
                const p = path.join(d, e.name);
                if (e.isDirectory()) walk(p);
                else if (/^info(_\d+)?\.log$/.test(e.name)) files.push(p);
            }
        };
        walk(dir);
        expect(files.length).toBeGreaterThanOrEqual(2);
        const total = files.reduce((n, f) => n + lines(f).length, 0);
        expect(total).toBe(12);
    });

    it("resyncs the size every FILE_RESYNC_MS (sees bytes another process wrote)", async () => {
        Logger.CONFIG.MAX_FILE_SIZE = 1000;
        Logger.CONFIG.FILE_RESYNC_MS = 50;
        const lg = make("INFO");
        lg.info("first");
        await lg.flush(2000);
        const [file] = find("info.log");
        fs.appendFileSync(file, "z".repeat(2000)); // another worker filled the file
        await new Promise((r) => setTimeout(r, 70));
        const stat = vi.spyOn(fsp, "stat");
        lg.info("after resync");
        await lg.flush(2000);
        expect(stat).toHaveBeenCalled();
        expect(find("info_1.log")).toHaveLength(1);
        expect(lines(find("info_1.log")[0])).toHaveLength(1);
    });

    it("recreates a vanished directory and retries once (ENOENT)", async () => {
        const lg = make("INFO");
        lg.info("one");
        await lg.flush(2000);
        fs.rmSync(dir, { recursive: true, force: true });
        lg.info("two");
        await lg.flush(2000);
        const [file] = find("info.log");
        expect(lines(file).join("\n")).toContain("two");
    });

    it("starts a new directory and file when the date changes", async () => {
        vi.useFakeTimers({ now: new Date("2026-03-01T04:00:00Z"), toFake: ["Date"] });
        const lg = make("INFO");
        lg.info("day one");
        await lg.flush(2000);
        vi.setSystemTime(new Date("2026-03-02T04:00:00Z"));
        lg.info("day two");
        await lg.flush(2000);
        const files = find("info.log");
        expect(files).toHaveLength(2);
        expect(new Set(files.map((f) => path.dirname(f))).size).toBe(2);
    });

    it("keeps caches separate per level", async () => {
        const lg = make("DEBUG");
        const stat = vi.spyOn(fsp, "stat");
        lg.info("a");
        lg.error("b");
        lg.info("c");
        await lg.flush(2000);
        expect(stat).toHaveBeenCalledTimes(2); // one per level
    });

    it("re-resolves when LOG_BASE_DIR changes under a live instance", async () => {
        const lg = make("INFO");
        lg.info("first dir");
        await lg.flush(2000);
        const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), "logger-wp2-"));
        try {
            Logger.CONFIG.LOG_BASE_DIR = dir2;
            lg.info("second dir");
            await lg.flush(2000);
            expect(fs.readdirSync(dir2).length).toBeGreaterThan(0);
        } finally {
            fs.rmSync(dir2, { recursive: true, force: true });
        }
    });

    it("constructs the Intl formatter once per process", async () => {
        const spy = vi.spyOn(Intl, "DateTimeFormat");
        const lg = make("INFO");
        for (let i = 0; i < 50; i++) lg.info(`f${i}`);
        await lg.flush(5000);
        expect(spy.mock.calls.length).toBeLessThanOrEqual(1);
    });
});
