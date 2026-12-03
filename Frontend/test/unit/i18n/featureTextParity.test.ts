/**
 * Feature text source and German translation modules stay in lock-step.
 *
 * en-US.ts is the internal English source and de.ts is its translation. The completed feature
 * set also carries it/es/fr translations; other feature registries may still use English fallback.
 */
import { describe, expect, it } from "vitest";

import { getAuthText } from "@/features/auth/i18n";
import { getDashboardText } from "@/features/dashboard/i18n";
import { getHomeText } from "@/features/home/i18n";
import { getCORSSetupText } from "@/features/other/corssetup/i18n";
import { getDatabaseConnectionText } from "@/features/other/databaseconnection/i18n";
import { getGettingStartedText } from "@/features/other/gettingstarted/i18n";
import { getMiraOrmText } from "@/features/other/miraorm/i18n";
import { getMoneyText } from "@/features/other/money/i18n";
import { getChangelogText } from "@/features/support/changelog/i18n";
import { getArchitectureText } from "@/features/support/architecture/i18n";
import { getDevDocsText } from "@/features/support/devdocs/i18n";
import { getHelpText } from "@/features/support/help/i18n";
import { getRuntimeText } from "@/features/support/runtime/i18n";
import { getSystemAdminText } from "@/features/systemadmin/i18n";
import { getErrorServiceText } from "@/views/errors/i18n";
import type { Locale } from "@/i18n/config";

type Mod = { default: unknown };
type SourceLocale = "en-US" | "de";
const LOCALES: readonly SourceLocale[] = ["en-US", "de"];

const modules = import.meta.glob<Mod>("/src/{features,views}/**/i18n/{en-US,de}.ts", { eager: true });
const raws = import.meta.glob<string>("/src/{features,views}/**/i18n/{de,index}.ts", { eager: true, query: "?raw", import: "default" });
const completedModules = import.meta.glob<Mod>("/src/{features,views}/**/i18n/{en-US,it,es,fr,de}.ts", { eager: true });
const completedRaw = import.meta.glob<string>("/src/{features,views}/**/i18n/{it,es,fr,de}.ts", { eager: true, query: "?raw", import: "default" });

interface Group {
    dir: string;
    files: Partial<Record<SourceLocale, unknown>>;
}

type CompletedLocale = SourceLocale | "it" | "es" | "fr";

interface CompletedGroup {
    dir: string;
    files: Partial<Record<CompletedLocale, unknown>>;
}

const COMPLETED_DIRS = [
    "/src/features/auth/i18n",
    "/src/features/home/i18n",
    "/src/features/other/corssetup/i18n",
    "/src/features/other/databaseconnection/i18n",
    "/src/features/other/gettingstarted/i18n",
    "/src/features/other/miraorm/i18n",
    "/src/features/other/money/i18n",
    "/src/features/support/changelog/i18n",
    "/src/features/support/help/i18n",
    "/src/features/dashboard/i18n",
    "/src/features/support/architecture/i18n",
    "/src/features/support/devdocs/i18n",
    "/src/features/support/runtime/i18n",
    "/src/features/systemadmin/i18n",
    "/src/views/errors/i18n",
] as const;

const COMPLETED_LOCALES: readonly CompletedLocale[] = ["en-US", "it", "es", "fr", "de"];
const TRANSLATED_LOCALES = ["it", "es", "fr", "de"] as const;

function groupModules(mods: Record<string, Mod>): Group[] {
    const byDir = new Map<string, Group>();
    for (const [file, mod] of Object.entries(mods)) {
        const m = /^(.*\/i18n)\/(en-US|de)\.ts$/.exec(file);
        if (!m) continue;
        const dir = m[1] as string;
        const group = byDir.get(dir) ?? { dir, files: {} };
        group.files[m[2] as SourceLocale] = mod.default;
        byDir.set(dir, group);
    }
    return [...byDir.values()];
}

function groupCompletedModules(mods: Record<string, Mod>): CompletedGroup[] {
    const byDir = new Map<string, CompletedGroup>();
    for (const [file, mod] of Object.entries(mods)) {
        const m = /^(.*\/i18n)\/(en-US|it|es|fr|de)\.ts$/.exec(file);
        if (!m) continue;
        const dir = m[1] as string;
        const group = byDir.get(dir) ?? { dir, files: {} };
        group.files[m[2] as CompletedLocale] = mod.default;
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

/** Structural and interpolation-token parity for one completed translation. */
function checkCompletedLocale(sourceValue: unknown, localeValue: unknown, locale: CompletedLocale): string[] {
    const problems: string[] = [];
    const source = flatten(sourceValue);
    const leaves = flatten(localeValue);

    for (const [key, leaf] of leaves) {
        if (!leaf.ok) problems.push(`${locale}:${key} is not a string / non-empty string[]`);
        if (leaf.empty) problems.push(`${locale}:${key} has an empty string`);
    }
    for (const key of source.keys()) if (!leaves.has(key)) problems.push(`${locale}: missing key ${key}`);
    for (const key of leaves.keys()) if (!source.has(key)) problems.push(`${locale}: extra key ${key}`);
    for (const [key, src] of source) {
        const leaf = leaves.get(key);
        if (!leaf) continue;
        if (leaf.kind !== src.kind) problems.push(`${locale}:${key} kind ${leaf.kind} != ${src.kind}`);
        if (leaf.tokens.join(",") !== src.tokens.join(",")) problems.push(`${locale}:${key} tokens [${leaf.tokens}] != [${src.tokens}]`);
    }
    return problems;
}

function checkCompletedGroup(group: CompletedGroup): string[] {
    const problems: string[] = [];
    for (const locale of COMPLETED_LOCALES) {
        if (group.files[locale] === undefined) problems.push(`${group.dir}: missing ${locale}.ts`);
    }
    if (problems.length) return problems;

    const source = group.files["en-US"];
    for (const locale of TRANSLATED_LOCALES) {
        problems.push(...checkCompletedLocale(source, group.files[locale], locale));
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

describe("completed feature text parity (real modules)", () => {
    const groups = new Map(groupCompletedModules(completedModules).map((group) => [group.dir, group]));
    const englishNames = { it: "Italian", es: "Spanish", fr: "French", de: "German" } as const;

    it.each(COMPLETED_DIRS)("%s: all five locale modules have matching keys and tokens", (dir) => {
        const group = groups.get(dir) ?? { dir, files: {} };
        expect(checkCompletedGroup(group)).toEqual([]);
    });

    it.each(COMPLETED_DIRS.flatMap((dir) => TRANSLATED_LOCALES.map((locale) => [dir, locale] as const)))(
        "%s/%s.ts: has the machine-drafted warning",
        (dir, locale) => {
            const source = completedRaw[`${dir}/${locale}.ts`];
            expect(source, `${locale}.ts source`).toBeDefined();
            expect(source?.split(/\r?\n/)[0]).toContain(`Machine-drafted ${englishNames[locale]}`);
        },
    );
});

describe("checkGroup (self-check, not vacuous)", () => {
    const en = { a: { title: "Hi {name}", list: ["x {n}", "y"] }, b: "Plain" };

    it("accepts a matching en-US/de group", () => {
        const de = { a: { title: "Hallo {name}", list: ["ein {n}"] }, b: "Schlicht" };
        expect(checkGroup({ dir: "d", files: { "en-US": en, de } })).toEqual([]);
    });

    it("reports a missing de file", () => {
        expect(checkGroup({ dir: "d", files: { "en-US": en } })).toEqual(["d: missing de.ts"]);
    });

    it("reports missing/extra keys, token drift, empty strings and bad arrays", () => {
        const bad = { a: { title: "Hallo", list: [] }, c: "", b: " " };
        const problems = checkGroup({ dir: "d", files: { "en-US": en, de: bad } });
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
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, de } })).toEqual([]);
        });

        it("reports a missing entry, a missing sub-key, token drift and empty strings per index", () => {
            const de = { items: [{ q: "Warum?", tags: ["a"], extra: "x" }] };
            const problems = checkGroup({ dir: "d", files: { "en-US": enObj, de } });
            expect(problems).toEqual(expect.arrayContaining(["de: missing key items[1].q", "de: missing key items[1].tags", "de: extra key items[0].extra", "de:items[0].q tokens [] != [x]"]));
            const blank = {
                items: [
                    { q: " ", tags: ["a"] },
                    { q: "Wie?", tags: ["c"] },
                ],
            };
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, de: blank } })).toEqual(expect.arrayContaining(["de:items[0].q has an empty string"]));
        });

        it("rejects mixed arrays and non-string leaves", () => {
            const de = { items: [{ q: "Warum {x}?", tags: ["a"] }, "Wie?"] };
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, de } })).toEqual(expect.arrayContaining(["de:items is not a string / non-empty string[]"]));
            const num = {
                items: [
                    { q: 1, tags: ["a"] },
                    { q: "Wie?", tags: ["c"] },
                ],
            };
            expect(checkGroup({ dir: "d", files: { "en-US": enObj, de: num } })).toEqual(expect.arrayContaining(["de:items[0].q is not a string / non-empty string[]"]));
        });
    });
});

describe("completed feature registries return localized text", () => {
    const getters: readonly ((locale: Locale) => unknown)[] = [
        getAuthText,
        getDashboardText,
        getHomeText,
        getCORSSetupText,
        getDatabaseConnectionText,
        getGettingStartedText,
        getMiraOrmText,
        getMoneyText,
        getChangelogText,
        getHelpText,
        getArchitectureText,
        getDevDocsText,
        getRuntimeText,
        getSystemAdminText,
    ];

    it.each(["it", "es", "fr"] as const)("%s has locale-specific copy across all completed features", (locale) => {
        for (const getText of getters) expect(getText(locale)).not.toEqual(getText("en"));
    });

    it("keeps the three newly completed translations distinct from one another", () => {
        for (const getText of getters) {
            expect(getText("it")).not.toEqual(getText("es"));
            expect(getText("it")).not.toEqual(getText("fr"));
            expect(getText("es")).not.toEqual(getText("fr"));
        }
    });
});

describe("localized system-map, Mermaid, and 422 error copy", () => {
    const copyFor = (locale: Locale) => ({
        architecture: getArchitectureText(locale).systemMap,
        runtime: getRuntimeText(locale).systemMap,
        mermaid: getDevDocsText(locale).mermaid,
        signatureMismatch: getErrorServiceText(locale).signatureMismatch,
    });

    it.each(["it", "es", "fr", "de"] as const)("%s has locale-native copy for every tested surface", (locale) => {
        expect(copyFor(locale)).not.toEqual(copyFor("en"));
    });
});

describe("System Admin registry returns localized text", () => {
    it.each(["it", "es", "fr"] as const)("%s selects locale-specific copy", (locale) => {
        expect(getSystemAdminText(locale)).not.toEqual(getSystemAdminText("en"));
    });

    it("keeps all translated locale modules distinct", () => {
        expect(getSystemAdminText("it")).not.toEqual(getSystemAdminText("es"));
        expect(getSystemAdminText("it")).not.toEqual(getSystemAdminText("fr"));
        expect(getSystemAdminText("es")).not.toEqual(getSystemAdminText("fr"));
    });
});
