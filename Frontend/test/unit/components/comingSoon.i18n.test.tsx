import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ComingSoon from "@/views/coming-soon/ComingSoon";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

function renderInLocale(locale: Locale, props: React.ComponentProps<typeof ComingSoon> = {}) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <ComingSoon {...props} />
        </LocaleProvider>,
    );
}

describe("Coming Soon localization", () => {
    it("localizes omitted defaults and retains the dynamic ETA, feature, and progress", () => {
        const enCopy = getDictionary("en").comingSoon;
        const { rerender } = renderInLocale("en", { eta: "Q4 2026", feature: "Reports", showProgress: true, progress: 42 });
        expect(screen.getByRole("heading", { name: enCopy.defaultTitle })).toBeInTheDocument();
        expect(screen.getByText(enCopy.defaultSubtitle)).toBeInTheDocument();
        expect(screen.getByText(enCopy.constructionProgress)).toBeInTheDocument();
        expect(screen.getByText(enCopy.expectedEta)).toBeInTheDocument();
        expect(screen.getByText("Q4 2026")).toBeInTheDocument();
        expect(screen.getByText("42%")).toBeInTheDocument();

        const esCopy = getDictionary("es").comingSoon;
        rerender(
            <LocaleProvider locale="es" dict={getDictionary("es")}>
                <ComingSoon eta="Q4 2026" feature="Reports" showProgress progress={42} onBack={vi.fn()} />
            </LocaleProvider>,
        );
        expect(screen.getByRole("heading", { name: esCopy.defaultTitle })).toBeInTheDocument();
        expect(screen.getByText(esCopy.defaultSubtitle)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: new RegExp(esCopy.backLabel) })).toBeInTheDocument();
        expect(screen.getByText(esCopy.constructionProgress)).toBeInTheDocument();
        expect(screen.getByText("Q4 2026")).toBeInTheDocument();
        expect(screen.getByText("Reports")).toBeInTheDocument();
        expect(screen.getByText("42%")).toBeInTheDocument();
    });

    it("preserves explicit title, subtitle, and back-label overrides and callback", () => {
        const onBack = vi.fn();
        renderInLocale("fr", { title: "Custom title", subtitle: "Custom subtitle", backLabel: "Return to reports", onBack });
        expect(screen.getByRole("heading", { name: "Custom title" })).toBeInTheDocument();
        expect(screen.getByText("Custom subtitle")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: /Return to reports/ }));
        expect(onBack).toHaveBeenCalledOnce();
    });
});
