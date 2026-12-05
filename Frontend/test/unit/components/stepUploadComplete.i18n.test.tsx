import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StepUploadComplete } from "@/components/shared/ExcelUploadStepper/StepUploadComplete";
import { normalizeUploadOutcome, outcomeToJson } from "@/components/shared/ExcelUploadStepper/uploadOutcome";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";

function renderInLocale(locale: Locale, ui: React.ReactNode) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            {ui}
        </LocaleProvider>,
    );
}

function outcome(result: Record<string, unknown>, parsedRows: number) {
    return normalizeUploadOutcome(result, { parsedRows, feature: "people" });
}

describe("upload completion localization", () => {
    it("localizes all title variants, summary/bucket/detail copy while retaining the JSON ledger", () => {
        const success = outcome({ counts: { total: 2, inserted: 2 }, rows: {} }, 2);
        const warning = outcome({ counts: { total: 1, skipped: 1 }, rows: { skipped: [{ key: "U-1", label: "Ada", reason: "Already present", category: "ALREADY_EXISTS" }] } }, 1);
        const danger = outcome({ counts: { total: 1, inserted: 1, failed: 1 }, rows: { failed: [{ key: "U-2", label: "Lin", reason: "Constraint hit", category: "CONSTRAINT" }] } }, 2);
        const reset = vi.fn();
        const enCopy = getDictionary("en").excelUploadStepper;
        const { rerender } = renderInLocale(
            "en",
            <>
                <StepUploadComplete outcome={success} title="People" onReset={reset} />
                <StepUploadComplete outcome={warning} title="People" onReset={reset} />
                <StepUploadComplete outcome={danger} title="People" onReset={reset} />
            </>,
        );
        expect(screen.getByText(formatText(enCopy.headlines.success, { title: "People" }))).toBeInTheDocument();
        expect(screen.getByText(formatText(enCopy.headlines.nothingWritten, { title: "People" }))).toBeInTheDocument();
        expect(screen.getByText(formatText(enCopy.headlines.errors, { title: "People" }))).toBeInTheDocument();
        expect(screen.getByText(`${formatText(enCopy.summary.submittedMany, { parts: formatText(enCopy.summary.parts.inserted, { count: 2 }), count: 2 })}`)).toBeInTheDocument();

        const itCopy = getDictionary("it").excelUploadStepper;
        rerender(
            <LocaleProvider locale="it" dict={getDictionary("it")}>
                <>
                    <StepUploadComplete outcome={success} title="People" onReset={reset} />
                    <StepUploadComplete outcome={warning} title="People" onReset={reset} />
                    <StepUploadComplete outcome={danger} title="People" onReset={reset} />
                </>
            </LocaleProvider>,
        );
        expect(screen.getByText(formatText(itCopy.headlines.success, { title: "People" }))).toBeInTheDocument();
        expect(screen.getByText(formatText(itCopy.headlines.nothingWritten, { title: "People" }))).toBeInTheDocument();
        expect(screen.getByText(formatText(itCopy.headlines.errors, { title: "People" }))).toBeInTheDocument();
        const itSummary = formatText(itCopy.summary.submittedOne, { parts: formatText(itCopy.summary.parts.skipped, { count: 1 }), count: 1 });
        expect(screen.getByText(itSummary)).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: formatText(itCopy.detailHeaders.skipped, { count: 1 }) }));
        expect(screen.getByText("Ada")).toBeInTheDocument();
        expect(screen.getByText(itCopy.categories.ALREADY_EXISTS)).toBeInTheDocument();

        const jsonNodes = screen.getAllByText((_, element) => element?.tagName === "PRE" && element.hasAttribute("data-upload-json"));
        expect(jsonNodes.map((node) => JSON.parse(node.textContent ?? ""))).toEqual([success, warning, danger].map((item) => JSON.parse(outcomeToJson(item))));
        expect(screen.getAllByRole("button", { name: itCopy.resetButton })).toHaveLength(3);
    });

    it("gives explicit reset and column labels precedence and preserves reset callback", () => {
        const result = outcome({ counts: { total: 1, skipped: 1 }, rows: { skipped: [{ key: "X-7", label: "Mira", reason: "Not actionable", category: "NOT_ACTIONABLE" }] } }, 1);
        const onReset = vi.fn();
        const copy = getDictionary("de").excelUploadStepper;
        renderInLocale(
            "de",
            <StepUploadComplete outcome={result} title="Import" onReset={onReset} resetLabel="Start over" columnLabels={{ key: "Stable key", label: "Display name" }} />,
        );
        fireEvent.click(screen.getByRole("button", { name: formatText(copy.detailHeaders.skipped, { count: 1 }) }));
        expect(screen.getByText("Stable key")).toBeInTheDocument();
        expect(screen.getByText("Display name")).toBeInTheDocument();
        expect(screen.queryByText(copy.detailColumns.key)).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Start over" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Start over" }));
        expect(onReset).toHaveBeenCalledOnce();
    });

    it("localizes missing detail reasons without adding presentation copy to the outcome", () => {
        const result = outcome({
            counts: { total: 3, skipped: 1, failed: 1, pending: 1 },
            rows: {
                skipped: [{ key: "S-1" }],
                failed: [{ key: "F-1" }],
                pending: [{ key: "P-1" }],
            },
        }, 3);

        expect(result.rows.skipped[0]?.reason).toBe("");
        expect(result.rows.failed[0]?.reason).toBe("");
        expect(result.rows.pending[0]?.reason).toBe("");

        const copy = getDictionary("fr").excelUploadStepper;
        renderInLocale("fr", <StepUploadComplete outcome={result} title="Import" onReset={vi.fn()} />);

        for (const [bucket, fallback] of Object.entries(copy.detailFallbackReasons)) {
            fireEvent.click(screen.getByRole("button", { name: formatText(copy.detailHeaders[bucket as keyof typeof copy.detailHeaders], { count: 1 }) }));
            expect(screen.getByText(fallback)).toBeInTheDocument();
        }
    });
});
