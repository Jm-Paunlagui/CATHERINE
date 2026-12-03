import { readFileSync } from "node:fs";
import path from "node:path";

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import LoginPage from "@/features/auth/Login.page";
import { getAuthText } from "@/features/auth/i18n";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const PAGE_FILE = path.resolve(__dirname, "../../../src/features/auth/Login.page.tsx");

describe("Login.page (server shell)", () => {
    it("renders English copy and shakes on empty username submit", async () => {
        const user = userEvent.setup();
        const { container } = renderWithProviders(<LoginPage lang="en" />, {
            route: "/auth",
            withVersion: false,
        });

        expect(screen.getByRole("heading", { name: /^Sign in to / })).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Sign In" }));
        expect(await screen.findByText("Username is required")).toBeInTheDocument();
        expect(container.querySelector(".animate-shake")).not.toBeNull();
    });

    it("renders German labels", () => {
        renderWithProviders(<LoginPage lang="de" />, {
            route: "/auth",
            locale: "de",
            withVersion: false,
        });

        expect(screen.getByRole("heading", { name: "Anmelden bei App" })).toBeInTheDocument();
        expect(screen.getByLabelText("Benutzername")).toBeInTheDocument();
        expect(screen.getByLabelText("Passwort")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Anmelden" })).toBeInTheDocument();
    });

    it("keeps every locale subtitle pool at a single length", () => {
        for (const locale of ["en", "it", "es", "fr", "de"] as const) {
            const lengths = new Set(getAuthText(locale).login.subtitles.map((subtitle) => subtitle.length));
            expect(lengths.size, locale).toBe(1);
        }
    });

    it("static: keeps credentials and auth logic out of the server shell", () => {
        const source = readFileSync(PAGE_FILE, "utf8");
        expect(source).not.toMatch(/^\s*["']use client["']/m);
        expect(source).not.toMatch(/\buseAuth\b|\bhttpClient\b|useState[^\n]*password/i);
    });
});
