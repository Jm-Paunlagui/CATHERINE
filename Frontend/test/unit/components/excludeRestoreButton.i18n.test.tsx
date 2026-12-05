import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ExcludeRestoreButton } from "@/components/shared/ExcelUploadStepper/ExcludeRestoreButton";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

function renderButton(locale: Locale, excluded: boolean, status: string, onToggle: () => void) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            <ExcludeRestoreButton excluded={excluded} status={status} onToggle={onToggle} />
        </LocaleProvider>,
    );
}

describe("Exclude/Restore button localization", () => {
    it("localizes the label while preserving eligibility, hidden state, and callback behavior", () => {
        const onToggle = vi.fn();
        const enCopy = getDictionary("en").excelUploadStepper.excludeRestore;
        const { rerender } = renderButton("en", false, "Create", onToggle);
        expect(screen.getByRole("button", { name: enCopy.excludeRow })).toHaveTextContent(enCopy.exclude);
        fireEvent.click(screen.getByRole("button", { name: enCopy.excludeRow }));
        expect(onToggle).toHaveBeenCalledOnce();

        const frCopy = getDictionary("fr").excelUploadStepper.excludeRestore;
        rerender(
            <LocaleProvider locale="fr" dict={getDictionary("fr")}>
                <ExcludeRestoreButton excluded status="Create" onToggle={onToggle} />
            </LocaleProvider>,
        );
        const restore = screen.getByRole("button");
        expect(restore).toHaveAttribute("aria-label", frCopy.restoreRow);
        expect(restore).toHaveTextContent(frCopy.restore);
        fireEvent.click(restore);
        expect(onToggle).toHaveBeenCalledTimes(2);

        rerender(
            <LocaleProvider locale="fr" dict={getDictionary("fr")}>
                <ExcludeRestoreButton excluded={false} status="Retain" onToggle={onToggle} />
            </LocaleProvider>,
        );
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        expect(onToggle).toHaveBeenCalledTimes(2);
    });
});
