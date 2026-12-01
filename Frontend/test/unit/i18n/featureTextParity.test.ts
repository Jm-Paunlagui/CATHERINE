/**
 * B1-0 — feature text modules (`<feature>/i18n/{en-US,en-PH,de,index}.ts`) stay in lock-step.
 *
 * en-US is the source. For every directory that has any locale file: all three exist; de/en-PH have
 * the same leaf-key shape; no empty strings; the {token} set per leaf is equal; de.ts carries the
 * machine-draft marker; the sibling index.ts starts with `import "server-only"`.
 * Zero modules is allowed (the units that add them come later).
 */
import { describe, expect, it } from "vitest";

type Mod = { default: unknown };
type Locale = "en-US" | "en-PH" | "de";
const LOCALES: readonly Locale[] = ["en-US", "en-PH", "de"];

const modules = import.meta.glob<Mod>("/src/{features,views}/**/i18n/{en-US,en-PH,de}.ts", { eager: true });
const raws = import.meta.glob<string>("/src/{features,views}/**/i18n/{de,index}.ts", { eager: true, query: "?raw", import: "default" });

interface Group {
    dir: string;
    files: Partial<Record<Locale, unknown>>;
}

function groupModules(mods: Record<string, Mod>): Group[] {
    const byDir = new Map<string, Group>();
    for (const [file, mod] of Object.entries(mods)) {
        const m = /^(.*\/i18n)\/(en-US|en-PH|de)\.ts$/.exec(file);
        if (!m) continue;
        const dir = m[1] as string;
        const group = byDir.get(dir) ?? { dir, files: {} };
        group.files[m[2] as Locale] = mod.default;
        byDir.set(dir, group);
    }
    return [...byDir.values()];
}

/**
 * Leaf descriptors: `a.b` → string, `a.list[]` → array of strings (union of tokens; length may differ
 * per locale), `a.items[0].name` → arrays of plain objects flatten index-wise, so every locale must
 * carry the same number of entries with the same key shape (e.g. the Help article corpus).
 */
interface Leaf {
    kind: "string" | "array";
    tokens: string[];
    ok: boolean;
    length?: number;
    empty: boolean;
}

function tokensOf(s: string): string[] {
    return [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] as string))].sort();
}

const isPlainObject = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

function flatten(value: unknown, prefix = "", out: Map<string, Leaf> = new Map()): Map<string, Leaf> {
    if (typeof value === "string") {
        out.set(prefix, { kind: "string", tokens: tokensOf(value), ok: true, empty: value.trim() === "" });
    } else if (Array.isArray(value) && value.length >= 1 && value.every(isPlainObject)) {
        // Homogeneous array of structured objects → index-wise keys.
        value.forEach((v, i) => flatten(v, `${prefix}[${i}]`, out));
    } else if (Array.isArray(value)) {
        const strings = value.every((v) => typeof v === "string");
        const all = value.filter((v): v is string => typeof v === "string");
        out.set(prefix, {
            kind: "array",
            tokens: [...new Set(all.flatMap(tokensOf))].sort(),
            ok: value.length >= 1 && strings,
            length: value.length,
            empty: all.some((s) => s.trim() === ""),
        });
    } else if (value !== null && typeof value === "object") {
        for (const [k, v] of Object.entries(value)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
    } else {
        out.set(prefix, { kind: "string", tokens: [], ok: false, empty: true });
    }
    return out;
}

/** Human-readable problems for one group (empty = parity holds). */
export function checkGroup(group: Group): string[] {
    const problems: string[] = [];
    for (const l of LOCALES) if (group.files[l] === undefined) problems.push(`${group.dir}: missing ${l}.ts`);
    if (problems.length) return problems;

    const source = flatten(group.files["en-US"]);
    for (const l of LOCALES) {
        const leaves = flatten(group.files[l]);
        for (const [key, leaf] of leaves) {
            if (!leaf.ok) problems.push(`${l}:${key} is not a string / non-empty string[]`);
            if (leaf.empty) problems.push(`${l}:${key} has an empty string`);
        }
        if (l === "en-US") continue;
        for (const key of source.keys()) if (!leaves.has(key)) problems.push(`${l}: missing key ${key}`);
        for (const key of leaves.keys()) if (!source.has(key)) problems.push(`${l}: extra key ${key}`);
        for (const [key, src] of source) {
            const leaf = leaves.get(key);
            if (!leaf) continue;
            if (leaf.kind !== src.kind) problems.push(`${l}:${key} kind ${leaf.kind} != ${src.kind}`);
            if (leaf.tokens.join(",") !== src.tokens.join(",")) problems.push(`${l}:${key} tokens [${leaf.tokens}] != [${src.tokens}]`);
        }
    }
    return problems;
}

const FIRST_STATEMENT_COMMENTS = /^\s*(\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*/;

describe("feature text parity (real modules)", () => {
    const groups = groupModules(modules);

    it("passes with zero or more modules", () => {
        expect(groups.length).toBeGreaterThanOrEqual(0);
    });

    it.each(groups.map((g) => [g.dir, g] as const))("%s: locales are in parity", (_dir, group) => {
        expect(checkGroup(group)).toEqual([]);
    });

    it.each(groups.map((g) => [g.dir, g.dir] as const))("%s: de is flagged machine-drafted and index is server-only", (_dir, dir) => {
        const de = raws[`${dir}/de.ts`];
        expect(de, "de.ts source").toBeDefined();
        expect(de).toContain("⚠ Machine-drafted");
        const index = raws[`${dir}/index.ts`];
        expect(index, "index.ts exists").toBeDefined();
        expect((index ?? "").replace(FIRST_STATEMENT_COMMENTS, "").startsWith('import "server-only";')).toBe(true);
    });
});

describe("checkGroup (self-check, not vacuous)", () => {
    const en = { a: { title: "Hi {name}", list: ["x {n}", "y"] }, b: "Plain" };

    it("accepts a matching group", () => {
        const de = { a: { title: "Hallo {name}", list: ["ein {n}"] }, b: "Schlicht" };
        expect(checkGroup({ dir: "d", files: { "en-US": en, "en-PH": { ...en }, de } })).toEqual([]);
    });

    it("reports a missing locale file", () => {
        expect(checkGroup({ dir: "d", files: { "en-US": en, "en-PH": en } })).toEqual(["d: missing de.ts"]);
    });

    it("reports missing/extra keys, token drift, empty strings and bad arrays", () => {
        const bad = { a: { title: "Hallo", list: [] }, c: "", b: " " };
        const problems = checkGroup({ dir: "d", files: { "en-US": en, "en-PH": en, de: bad } });
        expect(problems).toEqual(expect.arrayContaining(["de:a.list is not a string / non-empty string[]", "de:b has an empty string", "de: extra key c", "de:a.title tokens [] != [name]", "de:c has an empty string"]));
    });

    describe("arrays of structured objects", () => {
        const enObj = {
            items: [
                { q: "Why {x}?", tags: ["a", "b"] },
                { q: "How?", tags: ["c"] },
            ],
        };

        it("accepts matching entries index-wise (string-array lengths may differ)", () => {
            const de = {
                items: [
                    { q: "Warum {x}?", tags: ["a"] },
                    { q: "Wie?", tags: ["c", "d", "e"] },
                ],
            };
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, "en-PH": enObj, de } })).toEqual([]);
        });

        it("reports a missing entry, a missing sub-key, token drift and empty strings per index", () => {
            const de = { items: [{ q: "Warum?", tags: ["a"], extra: "x" }] };
            const problems = checkGroup({ dir: "d", files: { "en-US": enObj, "en-PH": enObj, de } });
            expect(problems).toEqual(expect.arrayContaining(["de: missing key items[1].q", "de: missing key items[1].tags", "de: extra key items[0].extra", "de:items[0].q tokens [] != [x]"]));
            const blank = {
                items: [
                    { q: " ", tags: ["a"] },
                    { q: "Wie?", tags: ["c"] },
                ],
            };
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, "en-PH": enObj, de: blank } })).toEqual(expect.arrayContaining(["de:items[0].q has an empty string"]));
        });

        it("rejects mixed arrays and non-string leaves", () => {
            const de = { items: [{ q: "Warum {x}?", tags: ["a"] }, "Wie?"] };
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, "en-PH": enObj, de } })).toEqual(expect.arrayContaining(["de:items is not a string / non-empty string[]"]));
            const num = {
                items: [
                    { q: 1, tags: ["a"] },
                    { q: "Wie?", tags: ["c"] },
                ],
            };
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, "en-PH": enObj, de: num } })).toEqual(expect.arrayContaining(["de:items[0].q is not a string / non-empty string[]"]));
        });
    });
});
