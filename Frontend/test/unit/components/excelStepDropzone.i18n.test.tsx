import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ExcelStepDropzone } from "@/components/shared/ExcelUploadStepper/ExcelStepDropzone";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";

function renderInLocale(locale: Locale, children: React.ReactNode) {
    return render(
        <LocaleProvider locale={locale} dict={getDictionary(locale)}>
            {children}
        </LocaleProvider>,
    );
}

const dropzoneProps = {
    uploadFile: new File(["rows"], "people.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    parsedRows: [{ id: 1 }, { id: 2 }],
    parsedDuplicates: null,
    maxFileSize: 1024,
    onShakingEnd: vi.fn(),
    onFile: vi.fn(),
    onRemoveFile: vi.fn(),
    onProceed: vi.fn(),
    onDownloadTemplate: vi.fn(),
    formatFileSize: (bytes: number) => `${bytes} bytes`,
    requiredHeaders: ["Employee ID"],
};

describe("Excel upload controls localization", () => {
    it("localizes dropzone labels and counts while preserving parser data and explicit overrides", () => {
        const enCopy = getDictionary("en").excelUploadStepper.dropzone;
        const { rerender } = renderInLocale("en", <ExcelStepDropzone {...dropzoneProps} />);
        expect(screen.getByText(`${formatText(enCopy.rowsReadMany, { count: 2 })} · ${enCopy.noDuplicates}`)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: enCopy.proceedLabel })).toBeInTheDocument();
        expect(screen.getByText("Employee ID")).toBeInTheDocument();

        const esCopy = getDictionary("es").excelUploadStepper.dropzone;
        rerender(
            <LocaleProvider locale="es" dict={getDictionary("es")}>
                <ExcelStepDropzone {...dropzoneProps} dropzoneLabel="Drop the workbook" proceedLabel="Review rows" />
            </LocaleProvider>,
        );
        expect(screen.getByText("Drop the workbook")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Review rows" })).toBeInTheDocument();
        expect(screen.getByText(`${formatText(esCopy.rowsReadMany, { count: 2 })} · ${esCopy.noDuplicates}`)).toBeInTheDocument();
        expect(screen.getByText("people.xlsx")).toBeInTheDocument();
        expect(screen.getByText("Employee ID")).toBeInTheDocument();
    });

    it("localizes dynamic parser diagnostics without changing their supplied values", () => {
        const copy = getDictionary("de").excelUploadStepper.dropzone;
        renderInLocale(
            "de",
            <ExcelStepDropzone
                {...dropzoneProps}
                parsedDuplicates={[{ field: "Employee ID", value: "E-22", rowIndices: [0, 3] }]}
                parseWarnings={[{ rowNumber: 8, column: "Balance", issue: "precision reduced" }]}
            />,
        );
        expect(screen.getByText(formatText(copy.duplicateHeadingOne, { count: 1 }))).toBeInTheDocument();
        expect(screen.getByText(formatText(copy.duplicateRows, { rows: "1, 4", field: "Employee ID", value: "E-22" }))).toBeInTheDocument();
        expect(screen.getByText(formatText(copy.precisionWarningRow, { row: 8, column: "Balance", issue: "precision reduced" }))).toBeInTheDocument();
    });
});
