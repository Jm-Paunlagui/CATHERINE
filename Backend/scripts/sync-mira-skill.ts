/**
 * sync-mira-skill.ts — copies the `mira` skill (the @paunlagui/mira usage reference) into the
 * three agent-fleet trees, or checks that the copies have not drifted.
 *
 * The master copy lives in the Mira repo at .claude/skills/mira/ and ships in the npm package.
 * Each tree here gets a byte-identical copy under skills/mira:
 *   <repo>/.claude/skills/mira
 *   <repo>/Backend/.claude/skills/mira
 *   <repo>/Frontend/.claude/skills/mira
 * Never edit those copies: change the master in Mira and sync again.
 *
 * Source: --from <dir> (or the first plain argument), else the installed package's
 * node_modules/@paunlagui/mira/.claude/skills/mira when it carries the skill.
 *
 * Usage (from Backend/):
 *   bun scripts/sync-mira-skill.ts [--from <dir>]           copy (stale files are removed)
 *   bun scripts/sync-mira-skill.ts --check [--from <dir>]   report drift, change nothing
 *   bun run skill:mira [-- --check]
 *
 * Exit: 0 in sync (or copied); 1 a copy is missing, has extra or changed files, or no source
 * was found for a copy. A skill VERSION that differs from the installed Mira version is a
 * warning only (re-verify the skill against that version).
 */

import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync } from "fs";
import path from "path";

const SKILL_SUBPATH = path.join(".claude", "skills", "mira");
const PACKAGE_DIR = path.join("node_modules", "@paunlagui", "mira");

/** What differs between a source tree and one copy (paths relative to the tree root). */
interface TreeDiff {
    missing: string[];
    extra: string[];
    changed: string[];
}

/** Every file under `dir`, as sorted paths relative to it ("/" separated). */
function listTree(dir: string): string[] {
    if (!existsSync(dir)) return [];
    const out: string[] = [];
    const walk = (rel: string): void => {
        for (const entry of readdirSync(path.join(dir, rel))) {
            const child = rel ? `${rel}/${entry}` : entry;
            if (statSync(path.join(dir, child)).isDirectory()) walk(child);
            else out.push(child);
        }
    };
    walk("");
    return out.sort();
}

/** Compares a copy with its source byte for byte. */
function diffTrees(source: string, target: string): TreeDiff {
    const src = listTree(source);
    const dst = new Set(listTree(target));
    const missing: string[] = [];
    const changed: string[] = [];
    for (const file of src) {
        if (!dst.has(file)) missing.push(file);
        else if (!readFileSync(path.join(source, file)).equals(readFileSync(path.join(target, file)))) changed.push(file);
        dst.delete(file);
    }
    return { missing, extra: [...dst].sort(), changed };
}

function isClean(d: TreeDiff): boolean {
    return d.missing.length === 0 && d.extra.length === 0 && d.changed.length === 0;
}

/** Replaces `target` with an exact copy of `source` (files the source no longer has are removed). */
function syncTree(source: string, target: string): void {
    rmSync(target, { recursive: true, force: true });
    cpSync(source, target, { recursive: true });
}

/** The three copies, given the repo root (the folder that holds Backend/ and Frontend/). */
function skillTargets(repoRoot: string): string[] {
    return [path.join(repoRoot, SKILL_SUBPATH), path.join(repoRoot, "Backend", SKILL_SUBPATH), path.join(repoRoot, "Frontend", SKILL_SUBPATH)];
}

/** --from <dir> or the first plain argument; else the installed package's copy when it has SKILL.md; else null. */
function resolveSource(args: string[], backendDir: string): string | null {
    const i = args.indexOf("--from");
    const explicit = i >= 0 ? args[i + 1] : args.find((a) => !a.startsWith("--"));
    if (explicit) return path.resolve(explicit);
    const installed = path.join(backendDir, PACKAGE_DIR, SKILL_SUBPATH);
    return existsSync(path.join(installed, "SKILL.md")) ? installed : null;
}

function readTrimmed(file: string): string | null {
    return existsSync(file) ? readFileSync(file, "utf8").trim() : null;
}

/** The installed @paunlagui/mira version, or null when it is not installed. */
function installedMiraVersion(backendDir: string): string | null {
    const text = readTrimmed(path.join(backendDir, PACKAGE_DIR, "package.json"));
    if (text === null) return null;
    const pkg: unknown = JSON.parse(text);
    return typeof pkg === "object" && pkg !== null && "version" in pkg && typeof pkg.version === "string" ? pkg.version : null;
}

/** A warning when the skill was written for another Mira version than the one installed; else null. */
function versionWarning(skillDir: string, installed: string | null): string | null {
    const skill = readTrimmed(path.join(skillDir, "VERSION"));
    if (skill === null) return `${skillDir} has no VERSION file`;
    if (installed === null) return "@paunlagui/mira is not installed; skill version not compared";
    return skill === installed ? null : `skill is for Mira ${skill}, installed Mira is ${installed}: re-verify the skill against ${installed}`;
}

function describe(d: TreeDiff): string[] {
    return [...d.missing.map((f) => `missing ${f}`), ...d.extra.map((f) => `extra   ${f}`), ...d.changed.map((f) => `changed ${f}`)];
}

/** Where the script works: Backend/ (for node_modules) and the repo root (for the three trees). */
interface SyncDirs {
    backendDir: string;
    repoRoot: string;
}

/** The whole command, given its arguments (no program name). Returns the exit code. */
function runSync(args: string[], { backendDir, repoRoot }: SyncDirs): number {
    const check = args.includes("--check");
    const targets = skillTargets(repoRoot);
    const source = resolveSource(args, backendDir);
    const rel = (p: string): string => path.relative(repoRoot, p) || ".";

    if (source !== null && !existsSync(path.join(source, "SKILL.md"))) {
        console.error(`No SKILL.md in ${source}: not a mira skill folder.`);
        return 1;
    }

    // Without a source, --check still compares the copies with the first one.
    const reference = source ?? (check && existsSync(path.join(targets[0], "SKILL.md")) ? targets[0] : null);
    if (reference === null) {
        console.error(`The installed @paunlagui/mira does not ship the skill. Pass the master copy: bun scripts/sync-mira-skill.ts --from <Mira repo>/${SKILL_SUBPATH.split(path.sep).join("/")}`);
        return 1;
    }
    if (source === null) console.log(`warn: no source found (installed package has no skill); comparing the copies with ${rel(reference)}`);

    const warning = versionWarning(reference, installedMiraVersion(backendDir));
    if (warning) console.log(`warn: ${warning}`);

    let drift = 0;
    for (const target of targets) {
        if (target === reference) continue;
        const d = diffTrees(reference, target);
        if (isClean(d)) {
            console.log(`ok      ${rel(target)}`);
            continue;
        }
        if (check) {
            drift++;
            console.log(`DRIFT   ${rel(target)}\n   - ${describe(d).join("\n   - ")}`);
        } else {
            syncTree(reference, target);
            console.log(`synced  ${rel(target)} (${describe(d).length} file change(s))`);
        }
    }
    if (drift) console.log(`\n${drift} copy(ies) drifted. Run: bun run skill:mira -- --from <Mira repo>/.claude/skills/mira`);
    return drift ? 1 : 0;
}

function main(argv: string[]): number {
    const backendDir = path.resolve(import.meta.dir, "..");
    return runSync(argv.slice(2), { backendDir, repoRoot: path.resolve(backendDir, "..") });
}

export { runSync, listTree, diffTrees, isClean, syncTree, skillTargets, resolveSource, versionWarning };
export type { TreeDiff, SyncDirs };

if (import.meta.main) process.exit(main(process.argv));
