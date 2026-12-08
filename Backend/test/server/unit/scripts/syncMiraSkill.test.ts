"use strict";

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import os from "os";
import path from "path";

const { runSync, listTree, diffTrees, isClean, syncTree, skillTargets, resolveSource, versionWarning } = require("../../../../scripts/sync-mira-skill.ts");

let root: string;

function write(file: string, text: string): void {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
}

beforeEach(() => {
    root = mkdtempSync(path.join(os.tmpdir(), "sync-mira-skill-"));
});

afterEach(() => {
    rmSync(root, { recursive: true, force: true });
});

describe("sync-mira-skill", () => {
    it("lists every file under a tree, sorted, and nothing for a missing folder", () => {
        write(path.join(root, "s", "SKILL.md"), "a");
        write(path.join(root, "s", "references", "b.md"), "b");
        expect(listTree(path.join(root, "s"))).toEqual(["SKILL.md", "references/b.md"]);
        expect(listTree(path.join(root, "nope"))).toEqual([]);
    });

    it("reports missing, extra and changed files byte for byte", () => {
        const src = path.join(root, "src");
        const dst = path.join(root, "dst");
        write(path.join(src, "SKILL.md"), "same");
        write(path.join(src, "references", "new.md"), "x");
        write(path.join(src, "VERSION"), "4.0.0");
        write(path.join(dst, "SKILL.md"), "same");
        write(path.join(dst, "VERSION"), "4.0.0\n");
        write(path.join(dst, "references", "stale.md"), "old");
        const d = diffTrees(src, dst);
        expect(d).toEqual({ missing: ["references/new.md"], extra: ["references/stale.md"], changed: ["VERSION"] });
        expect(isClean(d)).toBe(false);
    });

    it("syncs a copy exactly, removing files the source no longer has", () => {
        const src = path.join(root, "src");
        const dst = path.join(root, "dst");
        write(path.join(src, "SKILL.md"), "---\nname: mira\n---\n");
        write(path.join(src, "references", "a.md"), "a");
        write(path.join(dst, "references", "stale.md"), "old");
        syncTree(src, dst);
        expect(isClean(diffTrees(src, dst))).toBe(true);
        expect(readFileSync(path.join(dst, "SKILL.md"), "utf8")).toBe("---\nname: mira\n---\n");
    });

    it("targets the root, Backend and Frontend fleet trees", () => {
        expect(skillTargets("/repo")).toEqual([
            path.join("/repo", ".claude", "skills", "mira"),
            path.join("/repo", "Backend", ".claude", "skills", "mira"),
            path.join("/repo", "Frontend", ".claude", "skills", "mira"),
        ]);
    });

    it("takes --from or a plain argument, else the installed package's copy, else null", () => {
        const backend = path.join(root, "Backend");
        expect(resolveSource(["--from", "/x/skill"], backend)).toBe(path.resolve("/x/skill"));
        expect(resolveSource(["--check", "/y/skill"], backend)).toBe(path.resolve("/y/skill"));
        expect(resolveSource(["--check"], backend)).toBeNull();
        const installed = path.join(backend, "node_modules", "@paunlagui", "mira", ".claude", "skills", "mira");
        write(path.join(installed, "SKILL.md"), "x");
        expect(resolveSource(["--check"], backend)).toBe(installed);
    });

    it("warns, without failing, when the skill was written for another Mira version", () => {
        const skill = path.join(root, "skill");
        write(path.join(skill, "VERSION"), "4.0.0\n");
        expect(versionWarning(skill, "4.0.0")).toBeNull();
        expect(versionWarning(skill, "4.1.0")).toMatch(/skill is for Mira 4\.0\.0, installed Mira is 4\.1\.0/);
        expect(versionWarning(skill, null)).toMatch(/not installed/);
        expect(versionWarning(path.join(root, "none"), "4.0.0")).toMatch(/no VERSION file/);
    });

    describe("runSync", () => {
        let backendDir: string;
        let master: string;
        let logSpy: { mock: { calls: unknown[][] } };

        beforeEach(() => {
            backendDir = path.join(root, "Backend");
            master = path.join(root, "master");
            write(path.join(master, "SKILL.md"), "---\nname: mira\n---\n");
            write(path.join(master, "VERSION"), "4.0.0\n");
            write(path.join(backendDir, "node_modules", "@paunlagui", "mira", "package.json"), JSON.stringify({ name: "@paunlagui/mira", version: "4.1.0" }));
            logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
            vi.spyOn(console, "error").mockImplementation(() => undefined);
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it("fails --check when a copy has drifted", () => {
            expect(runSync(["--check", "--from", master], { backendDir, repoRoot: root })).toBe(1);
        });

        it("syncs every copy, then --check passes even though the installed Mira version differs (warning only)", () => {
            expect(runSync(["--from", master], { backendDir, repoRoot: root })).toBe(0);
            for (const target of skillTargets(root)) expect(isClean(diffTrees(master, target))).toBe(true);
            expect(runSync(["--check", "--from", master], { backendDir, repoRoot: root })).toBe(0);
            const logged = logSpy.mock.calls.map((c) => String(c[0])).join("\n");
            expect(logged).toMatch(/warn: skill is for Mira 4\.0\.0, installed Mira is 4\.1\.0/);
        });

        it("fails without a source when there are no copies to compare", () => {
            expect(runSync(["--check"], { backendDir, repoRoot: root })).toBe(1);
        });
    });
});
