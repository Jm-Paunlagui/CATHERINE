/**
 * B1-0 — shared components that server files (`*.page.tsx`) import.
 *
 * SERVER_SAFE: hook-free and handler-closure-free, so they render in a Server Component without a directive.
 * CLIENT_LEAVES: stateful leaves that carry their own `"use client"` (first statement) so a server
 * page can import them and pass only serializable props.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, "../../../src");

const SERVER_SAFE = ["components/shared/DocsPage/Callout.tsx", "components/shared/DocsPage/DefRow.tsx", "components/shared/DocsPage/WhereToGoNext.tsx", "components/ui/Card.tsx", "components/ui/Stepper.tsx", "components/ui/Timeline.tsx", "components/ui/Skeleton.tsx", "components/ui/Spinner.tsx"];

const TYPOGRAPHY_DIR = path.join(SRC, "components/ui/typography");

/**
 * These shared controls consume LocaleProvider via useDictionary() for
 * accessible/display copy. React context hooks are client-only, so keep them
 * in the client-leaf contract instead of pretending they remain server-safe.
 */
const CLIENT_LEAVES = ["components/shared/DocsPage/DocShell.tsx", "components/shared/DocsPage/CodeBlock.tsx", "components/ui/Tabs.tsx", "components/ui/Accordion.tsx", "components/ui/Banner.tsx", "components/ui/Badge.tsx", "components/ui/Progress.tsx", "components/ui/VersionBadge.tsx"];

function read(abs: string): string {
    return fs.readFileSync(abs, "utf8");
}

function firstStatement(text: string): string {
    return text.replace(/^\s*(\/\*[\s\S]*?\*\/\s*|\/\/.*\n\s*)*/, "");
}

/** Source without comments, so prose like "useState" in a docblock does not trip the hook scan. */
function code(text: string): string {
    return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

const typographyFiles = fs
    .readdirSync(TYPOGRAPHY_DIR)
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => path.join("components/ui/typography", f));

describe("server-safe shared components", () => {
    it("typography directory is non-empty", () => {
        expect(typographyFiles.length).toBeGreaterThan(0);
    });

    it.each([...SERVER_SAFE, ...typographyFiles])("%s has no directive, hooks or handler closures", (rel) => {
        const abs = path.join(SRC, rel);
        expect(fs.existsSync(abs), `${rel} exists`).toBe(true);
        const text = read(abs);
        expect(/^["']use client["']/.test(firstStatement(text))).toBe(false);
        const body = code(text);
        expect(body).not.toMatch(/\buse[A-Z]\w*\(/);
        expect(body).not.toMatch(/on[A-Z]\w*=\{\s*\(/);
    });
});

describe("client leaves imported by server pages", () => {
    it.each(CLIENT_LEAVES)('%s starts with "use client"', (rel) => {
        expect(/^["']use client["'];?/.test(firstStatement(read(path.join(SRC, rel))))).toBe(true);
    });
});
