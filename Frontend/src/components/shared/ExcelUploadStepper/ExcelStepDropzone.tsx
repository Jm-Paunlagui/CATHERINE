/**
 * ExcelStepDropzone.tsx — Shared Step 1 component for all Excel upload steppers.
 *
 * Renders the requirements info panel, react-dropzone area, file-type/size
 * error banner, file info card (with optional intra-file duplicate warning),
 * and the Proceed button.
 *
 * Receives all data via props. Never imports any feature hook or API file.
 * One dropzone for every import feature — each previously carried its own
 * near-identical copy.
 */

import { faCheck, faCheckCircle, faExclamationCircle, faExclamationTriangle, faFileExcel, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { CloudArrowUpIcon } from "@heroicons/react/24/outline";
import { useCallback, type AnimationEventHandler } from "react";
import { useDropzone } from "react-dropzone";
import { ANIMATE_FADE_IN_UP, ANIMATE_SHAKE, TITLE_COLOR_TEXT, TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import type { ExcelPrecisionWarning } from "@/utils/excelUtils";
import { useDictionary } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";

/**
 * Step 1 dropzone component for any 3-step Excel upload stepper.
 *
 * @param {object}        props
 * @param {File|null}     props.uploadFile           - Currently selected file, or null.
 * @param {Array<object>} [props.parsedRows=[]]      - SheetJS-parsed rows for row-count display.
 * @param {Array<object>|null} [props.parsedDuplicates=null] - Intra-file duplicates, for features that detect them. null = feature does not use.
 * @param {string|null}   [props.parseError=null]    - Client-side header or parse error message.
 * @param {string[]}      [props.headersMissing=[]]  - Missing required column names.
 * @param {Array<{ rowNumber: number, column: string, issue: string }>} [props.parseWarnings=[]] -
 *   Non-blocking precision warnings from parseExcelBufferSafe (e.g. a credential
 *   value beyond Number.MAX_SAFE_INTEGER). Never blocks Proceed — the server-side
 *   guard is authoritative and rejects the affected row at /verify.
 * @param {string|null}   props.fileError            - File type or size validation error.
 * @param {boolean}       props.shaking              - When true, applies ANIMATE_SHAKE to the dropzone.
 * @param {boolean}       props.verifying            - True while the verify request is in flight.
 * @param {number}        props.maxFileSize          - Maximum accepted file size in bytes.
 * @param {Function}      props.onShakingEnd         - Resets the shaking flag (onAnimationEnd handler).
 * @param {Function}      props.onFile               - Called with the dropped or selected File object.
 * @param {Function}      props.onRemoveFile         - Clears the selected file.
 * @param {Function}      props.onProceed            - Triggers the verify step.
 * @param {Function}      props.onDownloadTemplate   - Generates and downloads the sample .xlsx template.
 * @param {Function}      props.formatFileSize       - Formats a byte count to a human-readable string.
 * @param {string[]}      [props.requiredHeaders=[]] - Required header names shown in the info panel.
 * @param {string}        [props.dropzoneLabel]      - Idle label inside the dropzone.
 * @param {string}        [props.proceedLabel]       - Text on the Proceed button.
 */
/** One intra-file duplicate group reported by a feature's parser. */
export interface ParsedDuplicate {
    field: string;
    value: unknown;
    /** Zero-based row indices that share `value`. */
    rowIndices: number[];
}

export interface ExcelStepDropzoneProps {
    /** Currently selected file, or null. */
    uploadFile: File | null;
    /** Parsed rows, for the row-count display. */
    parsedRows?: ReadonlyArray<unknown>;
    /** Intra-file duplicates; null = feature does not detect them. */
    parsedDuplicates?: ParsedDuplicate[] | null;
    /** Client-side header or parse error message. */
    parseError?: string | null;
    /** Missing required column names. */
    headersMissing?: ReadonlyArray<string>;
    /** Non-blocking precision warnings from `parseExcelBufferSafe`. */
    parseWarnings?: ReadonlyArray<ExcelPrecisionWarning>;
    /** File type / size validation error. */
    fileError?: string | null;
    /** When true, applies ANIMATE_SHAKE to the dropzone. */
    shaking?: boolean;
    /** True while the verify request is in flight. */
    verifying?: boolean;
    /** Maximum accepted file size in bytes. */
    maxFileSize: number;
    /** Resets the shaking flag (onAnimationEnd handler). */
    onShakingEnd: AnimationEventHandler<HTMLDivElement>;
    /** Called with the dropped or selected File. */
    onFile: (file: File) => void;
    /** Clears the selected file. */
    onRemoveFile: () => void;
    /** Triggers the verify step. */
    onProceed: () => void;
    /** Generates and downloads the sample .xlsx template. */
    onDownloadTemplate: () => void;
    /** Formats a byte count to a human-readable string. */
    formatFileSize: (bytes: number) => string;
    /** Required header names shown in the info panel. */
    requiredHeaders?: ReadonlyArray<string>;
    /** Idle label inside the dropzone. */
    dropzoneLabel?: string;
    /** Text on the Proceed button. */
    proceedLabel?: string;
}

export function ExcelStepDropzone({
    uploadFile,
    parsedRows = [],
    parsedDuplicates = null,
    parseError = null,
    headersMissing = [],
    parseWarnings = [],
    fileError,
    shaking,
    verifying,
    maxFileSize,
    onShakingEnd,
    onFile,
    onRemoveFile,
    onProceed,
    onDownloadTemplate,
    formatFileSize,
    requiredHeaders = [],
    dropzoneLabel,
    proceedLabel,
}: ExcelStepDropzoneProps) {
    const copy = useDictionary().excelUploadStepper;
    const resolvedDropzoneLabel = dropzoneLabel ?? copy.dropzone.dropzoneLabel;
    const resolvedProceedLabel = proceedLabel ?? copy.dropzone.proceedLabel;
    const rowsRead = formatText(parsedRows.length === 1 ? copy.dropzone.rowsReadOne : copy.dropzone.rowsReadMany, { count: parsedRows.length });
    const duplicateCount = parsedDuplicates?.length ?? 0;
    const duplicatesDetected = formatText(duplicateCount === 1 ? copy.dropzone.duplicatesDetectedOne : copy.dropzone.duplicatesDetectedMany, { count: duplicateCount });
    const precisionWarningTitle = formatText(parseWarnings.length === 1 ? copy.dropzone.precisionWarningTitleOne : copy.dropzone.precisionWarningTitleMany, { count: parseWarnings.length });
    const onDrop = useCallback(
        (accepted: File[]) => {
            const f = accepted[0];
            if (f) onFile(f);
        },
        [onFile],
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
            "application/vnd.ms-excel": [".xls"],
        },
        maxSize: maxFileSize,
        multiple: false,
    });

    const hasDuplicates = Array.isArray(parsedDuplicates) && parsedDuplicates.length > 0;
    const canProceed = !!uploadFile && parsedRows.length > 0 && !parseError && headersMissing.length === 0 && !hasDuplicates && !fileError;

    return (
        <div className={`space-y-6 ${ANIMATE_FADE_IN_UP}`}>
            {/* Requirements info panel */}
            <div className="p-4 rounded-surface bg-blue-50 dark:bg-blue-400/10 border border-blue-400/30 flex items-start gap-3">
                <FontAwesomeIcon icon={faFileExcel} className="text-(--blue-foreground) text-xl mt-1 shrink-0" />
                <div className="flex-1 min-w-0">
                    <p className="font-aumovio-bold text-(--blue-foreground) mb-1">{copy.dropzone.requiredColumns}</p>
                    {requiredHeaders.length > 0 && (
                        <p className="text-sm text-(--blue-foreground)">
                            {copy.dropzone.mustContain} <span className="font-aumovio-bold font-mono">{requiredHeaders.join(", ")}</span>
                        </p>
                    )}
                    <div className="mt-2">
                        <Button size="xs" variant="ghost" onClick={onDownloadTemplate} type="button">
                            <FontAwesomeIcon icon={faFileExcel} className="mr-1" />
                            {copy.dropzone.downloadTemplate}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Drop zone */}
            <div
                {...getRootProps()}
                onAnimationEnd={onShakingEnd}
                aria-label={copy.dropzone.fileUploadArea}
                className={`border-2 border-dashed rounded-surface p-16 text-center cursor-pointer select-none
                    ${TRANSITION_COLORS}
                    ${shaking ? `${ANIMATE_SHAKE} border-danger-400 bg-danger-100/10 dark:bg-danger-400/5` : ""}
                    ${isDragActive && !shaking ? "border-(--secondary-foreground) dark:border-orange-400 bg-orange-50 dark:bg-orange-400/5 scale-[1.01] shadow-lg" : ""}
                    ${!isDragActive && !shaking ? "border-(--secondary-foreground) dark:border-orange-400/30 hover:border-(--secondary-foreground) dark:hover:border-orange-400 hover:bg-orange-50 dark:hover:bg-orange-400/5" : ""}`}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center gap-3">
                    <div className={`p-4 rounded-full ${isDragActive ? "bg-orange-100 dark:bg-orange-400/20" : "bg-grey-100 dark:bg-(--bg-surface-3)"} ${TRANSITION_COLORS}`}>
                        <CloudArrowUpIcon className={`w-8 h-8 ${isDragActive ? "text-(--accent-icon)" : "text-grey-400"} ${TRANSITION_COLORS}`} />
                    </div>
                    {isDragActive ? (
                        <p className="text-lg font-aumovio-bold text-(--accent-foreground)">{copy.dropzone.dropActive}</p>
                    ) : (
                        <div className="space-y-1">
                            <p className={`text-lg ${TITLE_COLOR_TEXT}`}>{resolvedDropzoneLabel}</p>
                            <p className="text-black/50 dark:text-white/50">
                                {copy.dropzone.or} <span className="text-(--accent-foreground) font-aumovio-bold hover:underline">{copy.dropzone.clickToSelect}</span>
                            </p>
                            <p className="text-black/40 dark:text-white/40 text-sm">{formatText(copy.dropzone.supports, { size: formatFileSize(maxFileSize) })}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* File type / size error */}
            {fileError && (
                <div className="flex items-center gap-2 p-3 rounded-surface bg-danger-100 dark:bg-danger-400/10 border border-danger-400/30 text-(--danger-foreground) text-sm">
                    <FontAwesomeIcon icon={faExclamationTriangle} className="shrink-0" />
                    {fileError}
                </div>
            )}

            {/* File info card */}
            {uploadFile && (
                <div className="p-4 rounded-surface bg-success-100/20 dark:bg-success-400/10 border border-success-400/30 flex items-start gap-4">
                    <FontAwesomeIcon icon={faFileExcel} className="text-2xl text-(--success-icon) mt-1 shrink-0" />
                    <div className="flex-1 min-w-0">
                        <p className="font-aumovio-bold text-black/85 dark:text-white/85 truncate">{uploadFile.name}</p>
                        <p className="text-sm text-black/50 dark:text-white/50 mt-1">
                            {formatFileSize(uploadFile.size)} · {copy.dropzone.modified}: {new Date(uploadFile.lastModified).toLocaleString()}
                        </p>

                        {parseError && (
                            <p className="mt-2 text-sm text-(--danger-foreground)">
                                <FontAwesomeIcon icon={faExclamationTriangle} className="mr-1" />
                                {parseError}
                            </p>
                        )}

                        {headersMissing.length > 0 && (
                            <div className="mt-2 p-3 bg-danger-100 dark:bg-danger-400/10 rounded border border-danger-400/30">
                                <p className="text-sm font-aumovio-bold text-(--danger-foreground)">{copy.dropzone.missingColumns}</p>
                                <p className="text-sm text-(--danger-foreground)">{headersMissing.join(", ")}</p>
                            </div>
                        )}

                        {!parseError && !headersMissing.length && parsedRows.length > 0 && (
                            <div className="mt-2 flex items-center gap-2">
                                <FontAwesomeIcon icon={hasDuplicates ? faExclamationTriangle : faCheckCircle} className={hasDuplicates ? "text-(--warn-icon)" : "text-(--success-icon)"} />
                                <span className={`text-sm font-aumovio-bold ${hasDuplicates ? "text-(--warn-foreground)" : "text-(--success-foreground)"}`}>
                                    {rowsRead}
                                    {hasDuplicates ? ` · ${duplicatesDetected}` : ` · ${copy.dropzone.noDuplicates}`}
                                </span>
                            </div>
                        )}

                        {!parseError && !headersMissing.length && parsedRows.length === 0 && !fileError && uploadFile && (
                            <div className="mt-2 flex items-center gap-2">
                                <FontAwesomeIcon icon={faCheckCircle} className="text-(--success-icon)" />
                                <span className="text-sm font-aumovio-bold text-(--success-foreground)">{copy.dropzone.fileReady}</span>
                            </div>
                        )}
                    </div>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onRemoveFile();
                        }}
                        type="button"
                        aria-label={copy.dropzone.removeFile}
                        className={`text-grey-400 hover:text-(--danger-icon) ${TRANSITION_COLORS} p-1 rounded`}
                    >
                        <FontAwesomeIcon icon={faXmark} className="text-lg" />
                    </button>
                </div>
            )}

            {/* Precision warnings — non-blocking. The server-side guard is authoritative;
                this only helps the user fix the file before it gets rejected at /verify. */}
            {parseWarnings.length > 0 && !parseError && !headersMissing.length && (
                <Alert variant="warning" title={precisionWarningTitle}>
                    <ul className="text-sm space-y-1 mt-1">
                        {parseWarnings.slice(0, 5).map((w, i) => (
                            <li key={`${w.rowNumber}-${w.column}-${i}`}>
                                {formatText(copy.dropzone.precisionWarningRow, { row: w.rowNumber, column: w.column, issue: w.issue })}
                            </li>
                        ))}
                    </ul>
                    {parseWarnings.length > 5 && <p className="text-xs mt-1 opacity-80">{formatText(copy.dropzone.moreWarnings, { count: parseWarnings.length - 5 })}</p>}
                </Alert>
            )}

            {/* Intra-file duplicate warning — only when parsedDuplicates is non-null */}
            {parsedDuplicates !== null && !parseError && !headersMissing.length && hasDuplicates && (
                <div className="p-4 rounded-surface bg-warn-100/50 dark:bg-warn-400/10 border border-warn-400/30">
                    <div className="flex items-start gap-3">
                        <FontAwesomeIcon icon={faExclamationTriangle} className="text-(--warn-foreground) text-lg shrink-0 mt-1" />
                        <div className="flex-1 min-w-0">
                            <p className="font-aumovio-bold text-(--warn-foreground) mb-1">
                                {formatText(parsedDuplicates.length === 1 ? copy.dropzone.duplicateHeadingOne : copy.dropzone.duplicateHeadingMany, { count: parsedDuplicates.length })}
                            </p>
                            <p className="text-sm text-(--warn-foreground) mb-3">{copy.dropzone.duplicateInstructions}</p>
                            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                                {parsedDuplicates.map(({ field, value, rowIndices }) => (
                                    <div key={`${field}-${value}`} className="flex items-start gap-2 text-sm text-(--warn-foreground)">
                                        <FontAwesomeIcon icon={faExclamationCircle} className="text-xs mt-1 shrink-0 opacity-70" />
                                        <span>
                                            {formatText(copy.dropzone.duplicateRows, { rows: rowIndices.map((i) => i + 1).join(", "), field, value: String(value) })}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Proceed button */}
            {(canProceed || verifying) && (
                <div className="flex justify-end">
                    <Button variant="primary" onClick={onProceed} disabled={!canProceed || verifying} loading={verifying} type="button" size="md">
                        {!verifying && <FontAwesomeIcon icon={faCheck} />}
                        {verifying ? copy.dropzone.verifying : resolvedProceedLabel}
                    </Button>
                </div>
            )}
        </div>
    );
}

export default ExcelStepDropzone;
