/**
 * B1-HOME — the home page is a Server Component; only SecurityDemo.view is a client island.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import HomePage from "@/features/home/Home.page";
import { getHomeContent } from "@/features/home/home.content";
import { getHomeText } from "@/features/home/i18n";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HOME = path.resolve(HERE, "../../../src/features/home");

const read = (rel: string): string => fs.readFileSync(path.join(HOME, rel), "utf8");
const en = getHomeText("en");

const SERVER_FILES = [
    "Home.page.tsx",
    "home.content.ts",
    ...fs
        .readdirSync(path.join(HOME, "components"))
        .filter((f) => f.endsWith(".tsx") && f !== "LiveDemoPanel.tsx")
        .map((f) => `components/${f}`),
];

describe("home server boundary", () => {
    it.each(SERVER_FILES)("%s has no directive and no hook calls", (rel) => {
        const src = read(rel);
        expect(src).not.toMatch(/^\s*["']use client["']/m);
        expect(src).not.toMatch(/\buse[A-Z]\w*\(/);
    });

    it("SecurityDemo.view.tsx is the client island", () => {
        expect(read("SecurityDemo.view.tsx").trimStart().startsWith('"use client"')).toBe(true);
    });
});

describe("getHomeContent", () => {
    it("returns the expected shape and counts", () => {
        const c = getHomeContent(en);
        expect(Object.keys(c).sort()).toEqual(["announcement", "attackDemos", "defenseLayers", "faqItems", "middlewareSteps", "nextLinks", "roadmapItems", "sections", "threatStats"]);
        expect(c.sections).toHaveLength(10);
        expect(c.faqItems.length).toBeGreaterThan(0);
        expect(c.attackDemos.length).toBeGreaterThan(0);
    });

    it.each(["en", "it", "es", "fr", "de"] as const)("%s lists the 13 middleware steps of Backend/src/app.ts, CSRF before response capture", (locale) => {
        const text = getHomeText(locale);
        const ids = getHomeContent(text).middlewareSteps.map((step) => step.id);
        expect(ids).toHaveLength(13);
        expect(text.middlewareDescriptions).toHaveLength(ids.length);
        expect(ids.indexOf("csrf")).toBe(ids.indexOf("capture") - 1);
    });
});

describe("HomePage render", () => {
    it("renders the 10 rail sections and the live demo panel", () => {
        const { container } = renderWithProviders(<HomePage lang="en" />);
        for (const { id } of getHomeContent(en).sections) expect(container.querySelector(`section#${id}`), id).not.toBeNull();
        expect(screen.getByText("Live Security Demo")).toBeTruthy();
        expect(screen.getByRole("button", { name: /Fire Request/ })).toBeTruthy();
    });

    it("FAQ accordion toggles (interactive island works)", async () => {
        renderWithProviders(<HomePage lang="en" />);
        const first = getHomeContent(en).faqItems[0];
        if (!first) throw new Error("no faq items");
        const trigger = screen.getByText(first.title).closest("button");
        if (!trigger) throw new Error("no accordion trigger");
        const before = trigger.getAttribute("aria-expanded");
        await userEvent.click(trigger);
        expect(trigger.getAttribute("aria-expanded")).not.toBe(before);
    });
});
