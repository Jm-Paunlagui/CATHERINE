import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { VerifyStatusBadge } from "@/components/shared/VerifyStatusBadge";
import { VerifyStatusSummary } from "@/components/shared/VerifyStatusSummary";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";

function renderInLocale(locale: Locale, children: React.ReactNode) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            {children}
        </LocaleProvider>,
    );
}

function summaryLabel(locale: Locale, status: string): string {
    const labels = getDictionary(locale).verifyStatus.summary as unknown as Record<string, string>;
    const label = labels[status] ?? labels[status.toLowerCase()];
    if (!label) throw new Error(`Missing localized summary label for status: ${status}`);
    return label;
}

function expectSummaryChip(count: number, label: string) {
    expect(screen.getByText((_, element) => element?.tagName === "DIV" && element.textContent?.trim() === `${count} ${label}`)).toBeInTheDocument();
}

describe("verify status localization", () => {
    it("localizes standard and subtype labels while preserving detail, tooltip precedence, and unknown fallback", () => {
        const en = getDictionary("en").verifyStatus.badge;
        const { rerender } = renderInLocale(
            "en",
            <>
                <VerifyStatusBadge status="Create" />
                <VerifyStatusBadge status="DuplicateRow" reason="verbose reason" />
                <VerifyStatusBadge status="Conflict" conflictReason="short detail" reason="verbose detail" />
                <VerifyStatusBadge status="Unknown" />
            </>,
        );
        expect(screen.getByText(en.create)).toBeInTheDocument();
        expect(screen.getByText(en.subtypeLabels.DuplicateRow)).toBeInTheDocument();
        expect(screen.getByText("short detail")).toBeInTheDocument();
        expect(screen.getByText(en.subtypeLabels.DuplicateRow).closest("span")).toHaveAttribute("title", "verbose reason");
        expect(screen.getByText("short detail").closest("span")).toHaveAttribute("title", "verbose detail");
        expect(screen.getByText("—")).toBeInTheDocument();

        const de = getDictionary("de").verifyStatus.badge;
        rerender(
            <LocaleProvider locale="de" dict={getDictionary("de")}>
                <VerifyStatusBadge status="Create" />
                <VerifyStatusBadge status="DuplicateRow" />
                <VerifyStatusBadge status="Conflict" conflictReason="detail kept verbatim" />
            </LocaleProvider>,
        );
        expect(screen.getByText(de.create)).toBeInTheDocument();
        expect(screen.getByText(de.subtypeLabels.DuplicateRow)).toBeInTheDocument();
        expect(screen.getByText("detail kept verbatim")).toBeInTheDocument();
    });

    it("keeps conflict grouping, counts, excluded override, and IDs stable while localizing summary labels", () => {
        const rows = [
            { status: "Create" },
            { status: "DuplicateRow" },
            { status: "OutOfPeriod" },
            { status: "Retain" },
            { status: "Create", excluded: true },
        ];
        const { rerender } = renderInLocale(
            "en",
            <>
                <VerifyStatusBadge status="Create" excluded />
                <VerifyStatusSummary rows={rows} statuses={["Create", "Retain", "Conflict"]} />
            </>,
        );
        expectSummaryChip(1, summaryLabel("en", "Create"));
        expectSummaryChip(1, summaryLabel("en", "Retain"));
        expectSummaryChip(2, summaryLabel("en", "Conflict"));
        expect(screen.getByText(getDictionary("en").verifyStatus.badge.excluded)).toBeInTheDocument();

        rerender(
            <LocaleProvider locale="it" dict={getDictionary("it")}>
                <VerifyStatusBadge status="Create" excluded />
                <VerifyStatusSummary rows={rows} statuses={["Create", "Retain", "Conflict"]} />
            </LocaleProvider>,
        );
        expectSummaryChip(1, summaryLabel("it", "Create"));
        expectSummaryChip(1, summaryLabel("it", "Retain"));
        expectSummaryChip(2, summaryLabel("it", "Conflict"));
        expect(screen.getByText(getDictionary("it").verifyStatus.badge.excluded)).toBeInTheDocument();
        expect(rows.map((row) => row.status)).toEqual(["Create", "DuplicateRow", "OutOfPeriod", "Retain", "Create"]);
    });
});
