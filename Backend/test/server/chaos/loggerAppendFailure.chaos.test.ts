/** A8 chaos: an append that fails once is retried (ENOENT) or reported, and the queue still drains. */
import fs from "fs";
import os from "os";
import path from "path";
import { promises as fsp } from "fs";
import { Logger } from "../../../src/utils/logger";

let dir: string;
const saved: Record<string, unknown> = {};
beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "logger-chaos-"));
    for (const k of ["LOG_BASE_DIR", "CURRENT_LEVEL", "CONSOLE_OUTPUT"]) saved[k] = (Logger.CONFIG as Record<string, unknown>)[k];
    Logger.CONFIG.LOG_BASE_DIR = dir;
    Logger.CONFIG.CONSOLE_OUTPUT = false;
    Logger.CONFIG.CURRENT_LEVEL = "INFO";
});
afterEach(() => {
    vi.restoreAllMocks();
    for (const k of Object.keys(saved)) (Logger.CONFIG as Record<string, unknown>)[k] = saved[k];
    fs.rmSync(dir, { recursive: true, force: true });
});

const readAll = () => {
    const out: string[] = [];
    const walk = (d: string) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p);
            else out.push(...fs.readFileSync(p, "utf8").split("\n").filter(Boolean));
        }
    };
    walk(dir);
    return out;
};

describe("logger append failures", () => {
    it("an ENOENT on appendFile is retried once and the line lands", async () => {
        const lg = new Logger();
        const real = fsp.appendFile.bind(fsp);
        let failed = false;
        vi.spyOn(fsp, "appendFile").mockImplementation(async (...a: Parameters<typeof real>) => {
            if (!failed) {
                failed = true;
                throw Object.assign(new Error("gone"), { code: "ENOENT" });
            }
            return real(...a);
        });
        lg.info("survives");
        await lg.flush(3000);
        expect(failed).toBe(true);
        expect(readAll().some((l) => l.includes("survives"))).toBe(true);
    });

    it("a non-ENOENT failure drops only that line and the queue drains", async () => {
        const lg = new Logger();
        const err = vi.spyOn(console, "error").mockImplementation(() => {});
        const real = fsp.appendFile.bind(fsp);
        let n = 0;
        vi.spyOn(fsp, "appendFile").mockImplementation(async (...a: Parameters<typeof real>) => {
            if (++n === 2) throw Object.assign(new Error("EIO"), { code: "EIO" });
            return real(...a);
        });
        for (let i = 0; i < 5; i++) lg.info(`msg ${i}`);
        await lg.flush(3000);
        const all = readAll().join("\n");
        expect(all).toContain("msg 0");
        expect(all).not.toContain("msg 1");
        expect(all).toContain("msg 4");
        expect(err).toHaveBeenCalled();
    });

    it("a persistent ENOENT fails after one retry (no loop)", async () => {
        const lg = new Logger();
        vi.spyOn(console, "error").mockImplementation(() => {});
        const append = vi.spyOn(fsp, "appendFile").mockRejectedValue(Object.assign(new Error("gone"), { code: "ENOENT" }));
        lg.info("never lands");
        await lg.flush(3000);
        expect(append).toHaveBeenCalledTimes(2);
    });
});
