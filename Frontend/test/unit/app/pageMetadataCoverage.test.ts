/**
 * Every src/app/[lang] page registers localized metadata for exactly its own
 * route, and meta.pages has no stale or missing keys.
 */
import { describe, expect, it } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";

const INDEX = "/src/app/[lang]/page.tsx";

const sources = import.meta.glob<string>("/src/app/\\[lang\\]/**/page.tsx", {
    query: "?raw",
    import: "default",
    eager: true,
});

/** "/src/app/[lang]/(super-admin)/system/data-purge/page.tsx" → "/system/data-purge" */
function routeOf(file: string): string {
    const rel = file.slice("/src/app/[lang]".length, -"/page.tsx".length);
    const segs = rel.split("/").filter((s) => s !== "" && !(s.startsWith("(") && s.endsWith(")")));
    return "/" + segs.join("/");
}

const CALL = /export const generateMetadata = pageMetadata\("([^"]+)"\);/;
const pageFiles = Object.keys(sources).filter((f) => f !== INDEX);

describe("page metadata coverage", () => {
    it("finds the page files", () => {
        expect(pageFiles.length).toBeGreaterThan(0);
    });

    it.each(pageFiles)("%s exports generateMetadata for its own route", (file) => {
        const src = sources[file] ?? "";
        const match = CALL.exec(src);
        expect(match, `${file} has no pageMetadata export`).not.toBeNull();
        expect(match?.[1]).toBe(routeOf(file));
        expect(src).not.toMatch(/["']use client["']/);
    });

    it("keeps the index redirect a client component without metadata", () => {
        const src = sources[INDEX] ?? "";
        expect(src).toMatch(/["']use client["']/);
        expect(src).not.toContain("generateMetadata");
    });

    it("registered routes equal meta.pages keys", () => {
        const routes = pageFiles.map((f) => CALL.exec(sources[f] ?? "")?.[1] ?? "").sort();
        expect(routes).toEqual(Object.keys(getDictionary("en-US").meta.pages).sort());
    });
});
