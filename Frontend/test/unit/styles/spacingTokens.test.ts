/**
 * spacingTokens.test.ts — rule-encoding spacing stays on semantic tokens (WU-7).
 *
 * Source scans: label->field = mb-stack-sm, help/error = mt-stack-xs (forms), no stacked
 * icon margin inside Buttons (Button gap-inline-sm owns it), page gutters use PAGE_GUTTER.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { PAGE_GUTTER } from "@/assets/styles/pre-set-styles";

const SRC = path.resolve(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
}

const read = (rel: string): string => fs.readFileSync(path.join(SRC, rel), "utf8");
const rel = (f: string): string => path.relative(SRC, f).split(path.sep).join("/");

function grep(files: string[], re: RegExp): string[] {
    const hits: string[] = [];
    for (const f of files) {
        fs.readFileSync(f, "utf8")
            .split("\n")
            .forEach((line, i) => {
                if (re.test(line)) hits.push(`${rel(f)}:${i + 1}: ${line.trim().slice(0, 100)}`);
            });
    }
    return hits;
}

const formFiles = walk(path.join(SRC, "components/forms"));

describe("form spacing tokens", () => {
    it("label -> field gap is mb-stack-sm, never mb-1.5", () => {
        expect(grep(formFiles, /\bmb-1\.5\b/)).toEqual([]);
    });

    it("error / helper text sits mt-stack-xs below its field, never mt-2", () => {
        expect(grep(formFiles, /<p[^>]*className="mt-2 text-xs/)).toEqual([]);
        expect(read("components/forms/Input.tsx")).toContain('className="mt-stack-xs text-xs text-(--danger-foreground)');
    });
});

describe("Button icon spacing (P8)", () => {
    it("no icon inside a Button carries a leftover mr-1.5 (Button gap-inline-sm owns the 8 px)", () => {
        expect(grep(walk(SRC), /\bmr-1\.5\b/)).toEqual([]);
    });
});

describe("page gutter", () => {
    it("PAGE_GUTTER is the 16/24/32 responsive gutter", () => {
        expect(PAGE_GUTTER).toBe("px-4 sm:px-6 lg:px-8");
    });

    it.each([
        "features/systemadmin/datapurge/DataPurge.view.tsx",
        "features/systemadmin/adminmanagement/AdminManagement.view.tsx",
        "features/systemadmin/logsmanagement/LogsManagement.view.tsx",
        "features/systemadmin/integrity/IntegrityCenter.view.tsx",
        "features/support/changelog/Changelog.view.tsx",
        "features/support/changelog/components/ChangelogFallback.tsx",
        "features/support/devdocs/DevDocs.view.tsx",
        "components/shared/systemMap/SystemMapView.tsx",
        "components/shared/DocsPage/DocShell.tsx",
        "components/layout/Footer.tsx",
        "features/support/help/Help.page.tsx",
        "features/home/Home.page.tsx",
    ])("%s uses PAGE_GUTTER and no literal gutter", (file) => {
        const text = read(file);
        expect(text).toContain("PAGE_GUTTER");
        expect(text).not.toContain("px-4 sm:px-6 lg:px-8");
        expect(text).not.toMatch(/className="p-6 flex flex-col gap-4 h-full/);
    });
});
