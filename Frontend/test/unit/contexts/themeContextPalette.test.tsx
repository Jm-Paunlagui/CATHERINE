import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { applyPaletteVarsMock, loadPaletteModuleMock } = vi.hoisted(() => ({ applyPaletteVarsMock: vi.fn(), loadPaletteModuleMock: vi.fn() }));

vi.mock("@/features/personalize/personalize.palettes", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/features/personalize/personalize.palettes")>();
    return { ...actual, applyPaletteVars: applyPaletteVarsMock };
});

vi.mock("@/contexts/theme/themePaletteLoader", () => ({ loadPaletteModule: loadPaletteModuleMock }));

import { ThemeProvider } from "@/contexts/theme/ThemeContext";
import { useTheme } from "@/contexts/theme/useTheme";
import { _resetThemeStoreForTests, PERSONALIZE_KEY, writeThemePrefs } from "@/contexts/theme/themeStore";
import { toast } from "@/components/ui/toast.utils";

function ThemeProbe() {
    const theme = useTheme();
    return (
        <div>
            <output data-testid="appearance">{`${theme.mode}|${theme.theme}|${theme.transparency}|${theme.palette}|${theme.customColor ?? "none"}`}</output>
            <button onClick={() => theme.setPalette("the-divine")}>reject-named</button>
            <button onClick={() => theme.setCustomColor("#00ff00")}>reject-custom-color</button>
            <button onClick={() => theme.setPalette("custom")}>reject-custom-palette</button>
            <button onClick={() => theme.setPalette("aumovio-purple")}>accept-named</button>
            <button onClick={() => theme.setPalette("aumovio-orange")}>accept-orange</button>
        </div>
    );
}

function storedPrefs() {
    const raw = localStorage.getItem(PERSONALIZE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
}

describe("ThemeProvider palette rejection rollback", () => {
    beforeEach(() => {
        localStorage.clear();
        _resetThemeStoreForTests();
        document.documentElement.style.cssText = "";
        document.documentElement.removeAttribute("data-theme");
        document.documentElement.removeAttribute("data-transparency");
        vi.clearAllMocks();
        vi.spyOn(toast, "error").mockImplementation(() => undefined as never);
        loadPaletteModuleMock.mockImplementation(async () => import("@/features/personalize/personalize.palettes"));
        applyPaletteVarsMock.mockImplementation((colors: { primary?: string }, _isDark: boolean, paletteId: string | null) => {
            if (paletteId === "the-divine" || (paletteId === "custom" && colors.primary === "#00ff00")) return false;
            document.documentElement.style.setProperty("--test-accepted-palette", paletteId ?? "unnamed");
            document.documentElement.style.setProperty("--test-accepted-semantic", "#112233");
            return true;
        });
    });

    it("restores accepted mode/palette, DOM theme, vars, transparency, storage and visible toast after named rejection", async () => {
        writeThemePrefs({ mode: "dark", transparency: false, palette: "aumovio-purple", customColor: "#123456" });
        render(
            <ThemeProvider>
                <ThemeProbe />
            </ThemeProvider>,
        );
        await waitFor(() => expect(applyPaletteVarsMock).toHaveBeenCalledWith(expect.objectContaining({ primary: "#4827af" }), true, "aumovio-purple"));
        expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
        const beforeVars = document.documentElement.style.cssText;

        fireEvent.click(screen.getByRole("button", { name: "reject-named" }));

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Palette could not be applied. Your previous appearance was restored."));
        expect(screen.getByTestId("appearance")).toHaveTextContent("dark|dark|false|aumovio-purple|#123456");
        expect(storedPrefs()).toEqual({ mode: "dark", transparency: false, palette: "aumovio-purple", customColor: "#123456" });
        expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
        expect(document.documentElement.getAttribute("data-transparency")).toBe("off");
        expect(document.documentElement.style.cssText).toBe(beforeVars);
    });

    it("restores the accepted custom color when applying rejected custom colors", async () => {
        writeThemePrefs({ mode: "light", transparency: true, palette: "custom", customColor: "#123456" });
        render(
            <ThemeProvider>
                <ThemeProbe />
            </ThemeProvider>,
        );
        await waitFor(() => expect(applyPaletteVarsMock).toHaveBeenCalledWith(expect.anything(), false, "custom"));
        expect(document.documentElement.getAttribute("data-theme")).toBe("light");
        const beforeVars = document.documentElement.style.cssText;

        fireEvent.click(screen.getByRole("button", { name: "reject-custom-color" }));

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Palette could not be applied. Your previous appearance was restored."));
        expect(screen.getByTestId("appearance")).toHaveTextContent("light|light|true|custom|#123456");
        expect(storedPrefs()).toEqual({ mode: "light", transparency: true, palette: "custom", customColor: "#123456" });
        expect(document.documentElement.getAttribute("data-theme")).toBe("light");
        expect(document.documentElement.getAttribute("data-transparency")).toBe("on");
        expect(document.documentElement.style.cssText).toBe(beforeVars);
    });

    it("falls back from an invalid initial preference while retaining mode and transparency", async () => {
        writeThemePrefs({ mode: "dark", transparency: false, palette: "the-divine", customColor: null });
        render(
            <ThemeProvider>
                <ThemeProbe />
            </ThemeProvider>,
        );

        await waitFor(() => expect(screen.getByTestId("appearance")).toHaveTextContent("dark|dark|false|aumovio-orange|none"));
        expect(storedPrefs()).toEqual({ mode: "dark", transparency: false, palette: "aumovio-orange", customColor: null });
        expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
        expect(document.documentElement.getAttribute("data-transparency")).toBe("off");
        expect(toast.error).toHaveBeenCalledWith("Palette could not be applied. Your previous appearance was restored.");
    });

    it("keeps accepted appearance usable after custom palette rejection", async () => {
        writeThemePrefs({ mode: "dark", transparency: true, palette: "aumovio-purple", customColor: "#00ff00" });
        render(
            <ThemeProvider>
                <ThemeProbe />
            </ThemeProvider>,
        );
        await waitFor(() => expect(applyPaletteVarsMock).toHaveBeenCalledWith(expect.objectContaining({ primary: "#4827af" }), true, "aumovio-purple"));
        expect(screen.getByTestId("appearance")).toHaveTextContent("dark|dark|true|aumovio-purple|#00ff00");
        const beforeVars = document.documentElement.style.cssText;

        await act(async () => fireEvent.click(screen.getByRole("button", { name: "reject-custom-palette" })));

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Palette could not be applied. Your previous appearance was restored."));
        expect(screen.getByTestId("appearance")).toHaveTextContent("dark|dark|true|aumovio-purple|#00ff00");
        expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
        expect(document.documentElement.getAttribute("data-transparency")).toBe("on");
        expect(document.documentElement.style.cssText).toBe(beforeVars);
    });

    it("applies theme mode before loading saved palette, then applies the palette", async () => {
        let resolvePalette!: (palette: typeof import("@/features/personalize/personalize.palettes")) => void;
        const pending = new Promise<typeof import("@/features/personalize/personalize.palettes")>((resolve) => {
            resolvePalette = resolve;
        });
        loadPaletteModuleMock.mockReturnValue(pending);
        writeThemePrefs({ mode: "dark", transparency: false, palette: "aumovio-purple", customColor: null });
        render(
            <ThemeProvider>
                <ThemeProbe />
            </ThemeProvider>,
        );

        await waitFor(() => expect(loadPaletteModuleMock).toHaveBeenCalledOnce());
        expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
        expect(document.documentElement.getAttribute("data-transparency")).toBe("off");
        expect(applyPaletteVarsMock).not.toHaveBeenCalled();

        await act(async () => resolvePalette(await import("@/features/personalize/personalize.palettes")));

        await waitFor(() => expect(applyPaletteVarsMock).toHaveBeenCalledWith(expect.objectContaining({ primary: "#4827af" }), true, "aumovio-purple"));
        expect(screen.getByTestId("appearance")).toHaveTextContent("dark|dark|false|aumovio-purple|none");
    });

    it("keeps saved mode and palette when the deferred module fails", async () => {
        loadPaletteModuleMock.mockRejectedValueOnce(new Error("chunk unavailable"));
        writeThemePrefs({ mode: "dark", transparency: false, palette: "aumovio-purple", customColor: null });
        render(
            <ThemeProvider>
                <ThemeProbe />
            </ThemeProvider>,
        );

        await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Palette could not be loaded. Your previous appearance was kept."));
        expect(screen.getByTestId("appearance")).toHaveTextContent("dark|dark|false|aumovio-purple|none");
        expect(storedPrefs()).toEqual({ mode: "dark", transparency: false, palette: "aumovio-purple", customColor: null });
        expect(applyPaletteVarsMock).not.toHaveBeenCalled();
    });

    it("ignores an older deferred palette after a newer palette choice", async () => {
        let resolvePalette!: (palette: typeof import("@/features/personalize/personalize.palettes")) => void;
        const pending = new Promise<typeof import("@/features/personalize/personalize.palettes")>((resolve) => {
            resolvePalette = resolve;
        });
        loadPaletteModuleMock.mockReturnValue(pending);
        writeThemePrefs({ mode: "dark", transparency: true, palette: "aumovio-purple", customColor: null });
        render(
            <ThemeProvider>
                <ThemeProbe />
            </ThemeProvider>,
        );

        await waitFor(() => expect(loadPaletteModuleMock).toHaveBeenCalledOnce());
        fireEvent.click(screen.getByRole("button", { name: "accept-orange" }));
        await waitFor(() => expect(screen.getByTestId("appearance")).toHaveTextContent("dark|dark|true|aumovio-orange|none"));
        await act(async () => resolvePalette(await import("@/features/personalize/personalize.palettes")));

        expect(applyPaletteVarsMock).not.toHaveBeenCalled();
        expect(storedPrefs()).toEqual({ mode: "dark", transparency: true, palette: "aumovio-orange", customColor: null });
    });
});
