import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PersonalizeModal from "@/features/personalize/PersonalizeModal";
import { PALETTES } from "@/features/personalize/personalize.palettes";
import { usePersonalize } from "@/features/personalize/personalize.hook";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

vi.mock("@/features/personalize/personalize.hook", () => ({ usePersonalize: vi.fn() }));

const setters = {
    setMode: vi.fn(),
    setTransparency: vi.fn(),
    setPalette: vi.fn(),
    setCustomColor: vi.fn(),
    setLayout: vi.fn(),
};

function renderModal(locale: Locale) {
    vi.mocked(usePersonalize).mockReturnValue({
        mode: "system",
        isDark: false,
        transparency: false,
        palette: "aumovio-orange",
        customColor: null,
        layout: "sidebar",
        ...setters,
    });
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <PersonalizeModal open onClose={vi.fn()} />
        </LocaleProvider>,
    );
}

describe("Personalize modal localization", () => {
    beforeEach(() => {
        Object.values(setters).forEach((setter) => setter.mockClear());
    });

    it("localizes modal labels and palette names without changing palette IDs or colour swatches", () => {
        const palette = PALETTES.find((entry) => entry.id === "aumovio-orange")!;
        const enCopy = getDictionary("en").personalize;
        const enPaletteName = enCopy.paletteNames[palette.id as keyof typeof enCopy.paletteNames];
        const { rerender } = renderModal("en");
        const paletteButton = screen.getByRole("button", { name: enPaletteName });
        expect(screen.getByRole("heading", { name: getDictionary("en").sharedControls.personalize })).toBeInTheDocument();
        expect(paletteButton).toHaveAttribute("aria-pressed", "true");
        const renderedColors = Array.from(paletteButton.querySelectorAll<HTMLElement>("[style*='background']"), (swatch) => swatch.style.background);
        const normalizeColor = (color: string) => {
            const probe = document.createElement("span");
            probe.style.background = color;
            return probe.style.background;
        };
        expect(renderedColors).toEqual([palette.colors!.primary, palette.colors!.secondary, palette.colors!.blue, palette.colors!.turquoise, palette.colors!.yellow].map(normalizeColor));

        const frCopy = getDictionary("fr").personalize;
        const frPaletteName = frCopy.paletteNames[palette.id as keyof typeof frCopy.paletteNames];
        rerender(
            <LocaleProvider locale="fr" dict={getDictionary("fr")}>
                <PersonalizeModal open onClose={vi.fn()} />
            </LocaleProvider>,
        );
        expect(screen.getByRole("heading", { name: getDictionary("fr").sharedControls.personalize })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: frPaletteName })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: frCopy.modes.system })).toBeInTheDocument();
        expect(PALETTES.map(({ id }) => id)).toContain("aumovio-orange");
    });

    it("selecting a palette keeps its stable ID and invokes the existing callback", () => {
        const palette = PALETTES.find((entry) => entry.id === "skydive")!;
        const paletteNames = getDictionary("en").personalize.paletteNames;
        const name = paletteNames[palette.id as keyof typeof paletteNames];
        renderModal("en");
        const button = screen.getByRole("button", { name });
        fireEvent.click(button);
        expect(setters.setPalette).toHaveBeenCalledOnce();
        expect(setters.setPalette).toHaveBeenCalledWith(palette.id);
        expect(within(button).getByText(name)).toBeInTheDocument();
    });
});
