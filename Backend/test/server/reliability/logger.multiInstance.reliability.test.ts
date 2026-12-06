/**
 * A8: several Logger instances (one per cluster worker) appending to one real
 * directory never lose or split a line, even across a rollover.
 */
import fs from "fs";
import os from "os";
import path from "path";
import { Logger } from "../../../src/utils/logger";

describe("multi-instance appends", () => {
    let dir: string;
    const saved: Record<string, unknown> = {};
    beforeEach(() => {
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "logger-multi-"));
        for (const k of ["LOG_BASE_DIR", "CURRENT_LEVEL", "CONSOLE_OUTPUT", "MAX_FILE_SIZE", "FILE_RESYNC_MS"]) saved[k] = (Logger.CONFIG as Record<string, unknown>)[k];
        Logger.CONFIG.LOG_BASE_DIR = dir;
        Logger.CONFIG.CONSOLE_OUTPUT = false;
        Logger.CONFIG.CURRENT_LEVEL = "INFO";
    });
    afterEach(() => {
        for (const k of Object.keys(saved)) (Logger.CONFIG as Record<string, unknown>)[k] = saved[k];
        fs.rmSync(dir, { recursive: true, force: true });
    });

    it("loses no lines across 4 instances and a forced rollover", async () => {
        Logger.CONFIG.MAX_FILE_SIZE = 4000;
        Logger.CONFIG.FILE_RESYNC_MS = 20;
        const loggers = [new Logger(), new Logger(), new Logger(), new Logger()];
        const PER = 150;
        loggers.forEach((lg, w) => {
            for (let i = 0; i < PER; i++) lg.info(`worker=${w} seq=${i} ${"p".repeat(40)} END`);
        });
        await Promise.all(loggers.map((l) => l.flush(10_000)));

        const all: string[] = [];
        const walk = (d: string) => {
            for (const e of fs.readdirSync(d, { withFileTypes: true })) {
                const p = path.join(d, e.name);
                if (e.isDirectory()) walk(p);
                else all.push(...fs.readFileSync(p, "utf8").split("\n").filter(Boolean));
            }
        };
        walk(dir);
        const seen = new Set<string>();
        for (const line of all) {
            const m = /worker=(\d+) seq=(\d+) p{40} END$/.exec(line);
            expect(m, `line was split or truncated: ${line.slice(0, 80)}`).not.toBeNull();
            seen.add(`${m![1]}:${m![2]}`);
        }
        expect(seen.size).toBe(4 * PER);
        expect(all).toHaveLength(4 * PER);
    });
});
