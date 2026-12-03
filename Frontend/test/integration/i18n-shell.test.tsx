/**
 * Integration — the real Next route tree (AppRouter) under a German URL:
 * locale-free route resolution, translated chrome, locale-prefixed links.
 */
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it } from "vitest";

import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import App from "@test/helpers/AppRouter";
import { apiUrl } from "@test/helpers/msw/api";
import { server } from "@test/helpers/msw/server";
import { renderWithProviders } from "@test/helpers/renderWithProviders";
import { vi } from "vitest";

vi.mock("@/features/home/Home.page", async () => ({ default: (await import("@test/helpers/routeViewStub")).makeStubView("home/Home") }));

beforeEach(() => {
    localStorage.setItem("aumovio-layout", "top");
    server.use(http.get(apiUrl("changelog/public/latest"), () => HttpResponse.json({ status: "success", code: 200, message: "ok", data: null })));
    if (typeof Element.prototype.scrollTo !== "function") Element.prototype.scrollTo = () => {};
});

const de = (ui: ReactNode) => (
    <LocaleProvider locale="de" dict={getDictionary("de")}>
        {ui}
    </LocaleProvider>
);

describe("i18n shell", () => {
    it("/de/home/ resolves the home page and renders German, /de/-prefixed public nav", async () => {
        renderWithProviders(de(<App />), { initialEntries: ["/de/home/"] });
        expect(await screen.findByText("view:home/Home")).toBeInTheDocument();
        const signIn = (await screen.findAllByRole("link", { name: "Anmelden" }))[0];
        expect(signIn).toHaveAttribute("href", "/de/auth/");
        expect(screen.getAllByRole("button", { name: "Sprache" })[0]).toHaveTextContent("Deutsch");
    });

    it("/de/ redirects to /de/home/", async () => {
        renderWithProviders(de(<App />), { initialEntries: ["/de/"] });
        expect(await screen.findByText("view:home/Home")).toBeInTheDocument();
    });
});
