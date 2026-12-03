import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import HomePage from "@/features/home/Home.page";
import { getHomeContent } from "@/features/home/home.content";
import { getHomeText } from "@/features/home/i18n";
import { ok } from "@test/helpers/fixtures/contract";
import { apiUrl } from "@test/helpers/msw/api";
import { renderWithProviders } from "@test/helpers/renderWithProviders";
import { server } from "@test/helpers/msw/server";

beforeEach(() => {
    server.use(http.get(apiUrl("changelog/public/latest"), () => HttpResponse.json(ok("ok", null))));
});

describe("home page localization", () => {
    it("renders localized German copy while retaining structural content", () => {
        const text = getHomeText("de");
        const { container } = renderWithProviders(<HomePage lang="de" />);

        expect(screen.getByText(text.banner)).toBeTruthy();
        expect(screen.getByRole("heading", { level: 2, name: "Cybersicherheit im Zeitalter der KI" })).toBeTruthy();
        expect(screen.getByRole("heading", { level: 2, name: "Häufig gestellte Fragen" })).toBeTruthy();
        expect(container.querySelectorAll("section[id]")).toHaveLength(10);
        expect(container.querySelector('a[href*="/about/getting-started"]')).not.toBeNull();
        expect(container.querySelector('a[href="https://nvd.nist.gov/general/nvd-dashboard"]')).not.toBeNull();
        expect(screen.getByRole("button", { name: "Mitteilung schließen" })).toBeTruthy();
    });

    it("keeps English source copy and uses it for the new locales", () => {
        const english = getHomeText("en");
        const source = getHomeContent(english);
        expect(english.banner).toBe("Project Catherine — An open-source cybersecurity-hardened web application template for the AI era.");

        for (const locale of ["it", "es", "fr"] as const) {
            const text = getHomeText(locale);
            const content = getHomeContent(text);
            expect(text).toEqual(english);
            expect(content.sections).toEqual(source.sections);
            expect(content.roadmapItems.map(({ id, date, badgeStatus }) => ({ id, date, badgeStatus }))).toEqual(source.roadmapItems.map(({ id, date, badgeStatus }) => ({ id, date, badgeStatus })));
            expect(content.nextLinks.map(({ to, code }) => ({ to, code }))).toEqual(source.nextLinks.map(({ to, code }) => ({ to, code })));
        }
    });
});
