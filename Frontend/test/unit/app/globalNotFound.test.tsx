/**
 * NotFoundScreen — localized, chrome-free 404 body for app/global-not-found.tsx.
 */
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NotFoundScreen } from "@/app/providers/NotFoundScreen";
import { getAllDictionaries } from "@/i18n/dictionaries";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.lang = "";
    document.title = "";
});

describe("NotFoundScreen", () => {
    it("renders the German 404 for a /de/ URL", () => {
        renderWithProviders(<NotFoundScreen dictionaries={getAllDictionaries()} />, { initialEntries: ["/de/nope/"] });
        expect(screen.getByText("Im Nirgendwo verloren.")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: /404/ })).toBeInTheDocument();
        expect(document.documentElement.lang).toBe("de");
        expect(document.title).toBe("Seite nicht gefunden · CATHERINE");
        expect(document.querySelector("[data-client-error-page]")).not.toBeNull();
        expect(screen.queryByRole("navigation")).toBeNull();
        expect(screen.getByRole("link", { name: getAllDictionaries().de.errors[404].cta }).getAttribute("href")).toMatch(/^\/de\//);
    });

    it("renders en-PH copy for an /en-PH/ URL", () => {
        renderWithProviders(<NotFoundScreen dictionaries={getAllDictionaries()} />, { initialEntries: ["/en-PH/x/"] });
        expect(document.documentElement.lang).toBe("en-PH");
        expect(screen.getByText("Lost in the void.")).toBeInTheDocument();
    });

    it("falls back to navigator.languages when the URL has no locale", () => {
        vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-AT"]);
        renderWithProviders(<NotFoundScreen dictionaries={getAllDictionaries()} />, { initialEntries: ["/nope/"] });
        expect(document.documentElement.lang).toBe("de");
    });

    it("falls back to en-US for an unsupported browser language", () => {
        vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR"]);
        renderWithProviders(<NotFoundScreen dictionaries={getAllDictionaries()} />, { initialEntries: ["/nope/"] });
        expect(document.documentElement.lang).toBe("en-US");
    });
});
