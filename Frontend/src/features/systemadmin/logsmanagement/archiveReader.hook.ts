/**
 * @fileoverview useArchiveReader — hook for the "Archive Reader" tab.
 *
 * DELIBERATE DEVIATION from the three-layer api/hook/view pattern: this feature
 * has NO .api.ts file because it makes ZERO HTTP calls. It reads previously
 * exported artifacts (the audit Excel from GET /audit-logs/export/excel and the
 * log ZIP from GET /audit-logs/export/logs) entirely in the browser, so the
 * hook owns only local parsing, search/pagination state, and the trace modal.
 */

import { useMemo, useState } from "react";
import { toast } from "@/components/ui/toast.utils";
import { loadExcelJS } from "@/utils/excelUtils";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";
import type { RequestLogsModalHook, TraceRow } from "@/features/systemadmin/logsmanagement/logmanagement.hook";

// ─── Guards (zip-bomb / wrong-file protection) ─────────────────────────────────

const MAX_ZIP_ENTRIES = 2000;
const MAX_UNCOMPRESSED_BYTES = 200 * 1024 * 1024; // 200 MB
const MAX_XLSX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB compressed
const MAX_XLSX_UNCOMPRESSED_BYTES = 64 * 1024 * 1024; // 64 MB declared XML (sheets + sharedStrings)
const XLSX_PARSED_PARTS_RE = /^xl\/(?:worksheets\/[^/]+\.xml|sharedStrings\.xml)$/;
const DEFAULT_PAGE_SIZE = 20;

/**
 * Marks the hook's OWN validation failures (bad signature, missing sheet, size caps...) whose localized
 * message is safe to show verbatim. Anything else (chunk-load failure, library/parse errors) is shown as
 * the generic localized fallback instead of a raw `err.message`.
 */
export class ArchiveValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ArchiveValidationError";
    }
}

/** Minimal view of the jszip stream helper (`internalStream` is not in jszip's public typings). */
interface EntryStream {
    on(event: "data", listener: (chunk: unknown) => void): EntryStream;
    on(event: "end", listener: () => void): EntryStream;
    on(event: "error", listener: (error: unknown) => void): EntryStream;
    pause(): EntryStream;
    resume(): EntryStream;
}

/** A jszip entry that can be read as a character stream. */
interface StreamableEntry {
    internalStream(type: "string"): EntryStream;
}

/**
 * Type guard: does this jszip entry expose `internalStream`?
 * @param entry - Value from `zip.files`.
 */
function isStreamableEntry(entry: unknown): entry is StreamableEntry {
    return typeof entry === "object" && entry !== null && "internalStream" in entry && typeof entry.internalStream === "function";
}

/**
 * Reads the uncompressed size the archive HEADER declares for an entry (jszip keeps it on the private
 * `_data` record). The header is attacker-controlled: use it to refuse early, never to trust.
 * @param entry - Value from `zip.files`.
 * @returns Declared size in bytes, or `undefined` when unavailable or not a finite non-negative number.
 * @example
 * const declared = declaredUncompressedSize(entry);
 * if (declared !== undefined && totalBytes + declared > MAX_UNCOMPRESSED_BYTES) throw new ArchiveValidationError(limitMessage);
 */
export function declaredUncompressedSize(entry: unknown): number | undefined {
    if (typeof entry !== "object" || entry === null || !("_data" in entry)) return undefined;
    const data = entry._data;
    if (typeof data !== "object" || data === null || !("uncompressedSize" in data)) return undefined;
    const size = data.uncompressedSize;
    return typeof size === "number" && Number.isFinite(size) && size >= 0 ? size : undefined;
}

/**
 * Inflates one entry as a character stream, counting characters as chunks arrive. Once more than `budget`
 * characters have been produced the stream is paused (jszip propagates the pause upstream to the inflater,
 * so no further work is done) and the promise rejects, so a lying header cannot force a full inflate.
 * Big-O: O(n) time in characters read up to budget + one chunk; O(min(n, budget)) space.
 * @param entry - A jszip entry.
 * @param budget - Max characters this entry may still contribute.
 * @param limitMessage - Localized message for the over-budget rejection.
 * @returns The entry text.
 * @throws {ArchiveValidationError} When the budget is exceeded.
 * @throws {Error} When the entry is not streamable, a chunk is not a string, or the stream errors.
 * @example
 * const text = await readEntryText(entry, MAX_UNCOMPRESSED_BYTES - totalBytes, messages.uncompressedLogLimit);
 * totalBytes += text.length;
 */
export function readEntryText(entry: unknown, budget: number, limitMessage: string): Promise<string> {
    return new Promise<string>((resolve, reject) => {
        if (!isStreamableEntry(entry)) {
            reject(new Error("jszip entry is not streamable"));
            return;
        }
        const chunks: string[] = [];
        let count = 0;
        let settled = false;
        const stream = entry.internalStream("string");
        stream
            .on("data", (chunk) => {
                if (settled) return;
                if (typeof chunk !== "string") {
                    settled = true;
                    stream.pause();
                    reject(new Error("unexpected jszip chunk type"));
                    return;
                }
                count += chunk.length;
                if (count > budget) {
                    settled = true;
                    stream.pause();
                    chunks.length = 0;
                    reject(new ArchiveValidationError(limitMessage));
                    return;
                }
                chunks.push(chunk);
            })
            .on("error", (error) => {
                if (settled) return;
                settled = true;
                reject(error instanceof Error ? error : new Error("jszip stream error"));
            })
            .on("end", () => {
                if (settled) return;
                settled = true;
                resolve(chunks.join(""));
            })
            .resume();
    });
}

/** Audit column keys the Archive Reader reads out of the Excel export. */
export type ArchiveColumnKey = "CREATED_AT" | "REQUEST_ID" | "USERNAME" | "METHOD" | "ENDPOINT" | "STATUS_CODE" | "RESPONSE_TIME_MS" | "CLIENT_IP";

/**
 * One parsed audit row. Cells come straight out of a user-supplied workbook, so
 * any column may be absent; present cells are scalars ("" for empty cells).
 */
export type ArchiveRow = Partial<Record<ArchiveColumnKey, string | number>>;

/** Max nesting followed when unwrapping a cell (hyperlink → rich text → …). */
const MAX_CELL_DEPTH = 4;

/**
 * Flattens an exceljs cell value to a renderable scalar.
 * Workbooks are untrusted: a file re-saved in Excel can hold rich-text,
 * formula, hyperlink or error cells, which are objects and would crash React
 * if rendered as-is.
 * @param value - Raw `cell.value` from exceljs.
 * @param depth - Current nesting depth (internal).
 * @returns A string or number; `""` for empty or unrecognised values.
 * @example
 * toArchiveCell({ richText: [{ text: "GET " }, { text: "/api" }] }); // "GET /api"
 * toArchiveCell({ formula: "A1+1", result: 42 });                     // 42
 * toArchiveCell({ error: "#N/A" });                                   // "#N/A"
 * toArchiveCell(null);                                                // ""
 */
export function toArchiveCell(value: unknown, depth = 0): string | number {
    if (value === null || value === undefined) return "";
    if (typeof value === "string" || typeof value === "number") return value;
    if (typeof value === "boolean") return String(value);
    if (value instanceof Date) return value.toISOString();
    if (typeof value !== "object" || depth >= MAX_CELL_DEPTH) return "";
    if ("richText" in value && Array.isArray(value.richText)) {
        return value.richText
            .map((part: unknown) => (part && typeof part === "object" && "text" in part ? String(part.text ?? "") : ""))
            .join("");
    }
    if ("error" in value) return String(value.error);
    if ("result" in value) return toArchiveCell(value.result, depth + 1);
    if ("formula" in value || "sharedFormula" in value) return "";
    if ("text" in value) return toArchiveCell(value.text, depth + 1);
    return "";
}

/** Return value of {@link useArchiveReader}. */
export interface UseArchiveReaderResult {
    // Excel slot
    excelFileName: string;
    excelRows: ArchiveRow[];
    excelLoading: boolean;
    excelError: string;
    handleExcelFile: (file: File | null | undefined) => Promise<void>;
    clearExcel: () => void;
    // ZIP slot
    zipFileName: string;
    logLines: string[];
    zipFileCount: number;
    zipLoading: boolean;
    zipError: string;
    handleZipFile: (file: File | null | undefined) => Promise<void>;
    clearZip: () => void;
    // Table
    search: string;
    handleSearchChange: (value: string) => void;
    page: number;
    setPage: (page: number) => void;
    pageSize: number;
    setPageSize: (size: number) => void;
    totalPages: number;
    pageRows: ArchiveRow[];
    filteredCount: number;
    handleViewRow: (row: ArchiveRow) => void;
    // Modal
    modalHook: RequestLogsModalHook;
}

/** Column headers exactly as written by AuditLogService.exportToExcel. */
const EXCEL_HEADER_TO_KEY: Record<string, ArchiveColumnKey> = {
    Date: "CREATED_AT",
    "Request ID": "REQUEST_ID",
    Username: "USERNAME",
    Method: "METHOD",
    Endpoint: "ENDPOINT",
    "Status Code": "STATUS_CODE",
    "Response Time (ms)": "RESPONSE_TIME_MS",
    "Client IP": "CLIENT_IP",
};

/**
 * True when the buffer starts with the ZIP local-file-header magic (PK\x03\x04).
 * Both .xlsx and .zip share this signature — callers must additionally inspect
 * the archive structure to tell them apart.
 * @param {ArrayBuffer} buf
 * @returns {boolean}
 */
export function hasZipMagic(buf: ArrayBuffer): boolean {
    const b = new Uint8Array(buf.slice(0, 4));
    return b.length === 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
}

/**
 * Mirror of Backend AuditLogService.getRequestLogs phase ranking:
 * Incoming Request = 0, everything else = 1, Request Complete = 2.
 * @param {string} line
 * @returns {number}
 */
export function phaseRank(line: string): number {
    if (line.includes("[Incoming Request]")) return 0;
    if (line.includes("[Request Complete]")) return 2;
    return 1;
}

const TS_RE = /\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{3})?)\]/;

/**
 * Extract the `[requestId]`-tagged lines from the loaded log corpus and sort
 * them exactly like Backend AuditLogService.getRequestLogs: chronologically by
 * embedded timestamp padded to millisecond precision, phase-rank tiebreak.
 * @param {string[]} allLines - every log line loaded from the ZIP
 * @param {string} requestId
 * @returns {string[]}
 */
export function buildTrace(allLines: readonly string[], requestId: string | null | undefined): string[] {
    if (!requestId) return [];
    const token = `[${requestId}]`;
    const matched = allLines.filter((l) => l.includes(token));
    matched.sort((a, b) => {
        const ta = (a.match(TS_RE)?.[1] ?? "").padEnd(23, ".000");
        const tb = (b.match(TS_RE)?.[1] ?? "").padEnd(23, ".000");
        const cmp = ta.localeCompare(tb);
        return cmp !== 0 ? cmp : phaseRank(a) - phaseRank(b);
    });
    return matched;
}

// ─── Hook ──────────────────────────────────────────────────────────────────────

/**
 * State + parsing logic for the Archive Reader tab (fully offline).
 *
 * @returns {object} hook surface — Excel slot state, ZIP slot state, filtered
 * paginated rows, and a RequestLogsModal-compatible sub-object (`modalHook`).
 */
/**
 * Parses locally selected audit Excel and server-log ZIP exports.
 *
 * @param messages - Locale-specific archive validation and status copy.
 * @returns Archive parsing state and event handlers.
 */
export default function useArchiveReader(messages: SystemAdminText["logsManagement"]["archiveReader"]): UseArchiveReaderResult {
    // Excel slot
    const [excelFileName, setExcelFileName] = useState("");
    const [excelRows, setExcelRows] = useState<ArchiveRow[]>([]);
    const [excelLoading, setExcelLoading] = useState(false);
    const [excelError, setExcelError] = useState("");

    // ZIP slot
    const [zipFileName, setZipFileName] = useState("");
    const [logLines, setLogLines] = useState<string[]>([]);
    const [zipFileCount, setZipFileCount] = useState(0);
    const [zipLoading, setZipLoading] = useState(false);
    const [zipError, setZipError] = useState("");

    // Table state (client-side)
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSizeState] = useState(DEFAULT_PAGE_SIZE);

    // Trace modal state
    const [logsModalOpen, setLogsModalOpen] = useState(false);
    const [selectedRow, setSelectedRow] = useState<TraceRow | null>(null);
    const [traceLines, setTraceLines] = useState<string[]>([]);

    /**
     * Parse the audit Excel export (sheet "Audit Records") in the browser.
     * @param {File} file
     */
    const handleExcelFile = async (file: File | null | undefined): Promise<void> => {
        if (!file) return;
        setExcelLoading(true);
        setExcelError("");
        setExcelRows([]);
        try {
            // CWE-409: cheap guards BEFORE exceljs inflates + parses everything into memory.
            if (file.size > MAX_XLSX_FILE_BYTES) throw new ArchiveValidationError(messages.excelTooLarge);
            const buf = await file.arrayBuffer();
            if (!hasZipMagic(buf)) throw new ArchiveValidationError(messages.excelBadSignature);

            const { default: JSZip } = await import("jszip");
            const archive = await JSZip.loadAsync(buf); // central directory only; nothing inflated
            let declaredXml = 0;
            for (const entry of Object.values(archive.files)) {
                if (entry.dir || !XLSX_PARSED_PARTS_RE.test(entry.name)) continue;
                // Unknown size is treated as hostile: there is no streaming guard on the exceljs path.
                declaredXml += declaredUncompressedSize(entry) ?? Number.POSITIVE_INFINITY;
                if (declaredXml > MAX_XLSX_UNCOMPRESSED_BYTES) throw new ArchiveValidationError(messages.excelTooLarge);
            }

            const { Workbook } = await loadExcelJS();
            const workbook = new Workbook();
            await workbook.xlsx.load(buf);

            const sheet = workbook.getWorksheet("Audit Records");
            if (!sheet) throw new ArchiveValidationError(messages.missingAuditSheet);

            // Map header row → column keys
            const headerRow = sheet.getRow(1);
            const colKeys: Record<number, ArchiveColumnKey> = {};
            headerRow.eachCell((cell, colNumber) => {
                const header = String(cell.value ?? "").trim();
                const key = Object.hasOwn(EXCEL_HEADER_TO_KEY, header) ? EXCEL_HEADER_TO_KEY[header] : undefined;
                if (key) colKeys[colNumber] = key;
            });
            if (Object.keys(colKeys).length === 0) {
                throw new ArchiveValidationError(messages.missingAuditColumns);
            }

            const rows: ArchiveRow[] = [];
            sheet.eachRow((row, rowNumber) => {
                if (rowNumber === 1) return; // header
                const obj: ArchiveRow = {};
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                    const key = colKeys[colNumber];
                    if (!key) return;
                    obj[key] = toArchiveCell(cell.value);
                });
                rows.push(obj);
            });

            setExcelRows(rows);
            setExcelFileName(file.name);
            setPage(1);
            toast.success(messages.loadedAuditRecords.replace("{count}", String(rows.length)).replace("{file}", file.name));
        } catch (err: unknown) {
            const msg = err instanceof ArchiveValidationError && err.message ? err.message : messages.excelReadFailed;
            setExcelError(msg);
            setExcelFileName("");
            toast.error(msg);
        } finally {
            setExcelLoading(false);
        }
    };

    /**
     * Parse the log ZIP export (entries named YYYY/MM/DD/<level>.log) in the
     * browser with zip-bomb guards: entry-count cap, declared-size pre-check,
     * streaming uncompressed-size cap (CWE-409), and .log-only reads. Rejects Office documents (contain [Content_Types].xml).
     * @param {File} file
     */
    const handleZipFile = async (file: File | null | undefined): Promise<void> => {
        if (!file) return;
        setZipLoading(true);
        setZipError("");
        setLogLines([]);
        setZipFileCount(0);
        try {
            const buf = await file.arrayBuffer();
            if (!hasZipMagic(buf)) throw new ArchiveValidationError(messages.zipBadSignature);

            const { default: JSZip } = await import("jszip");
            const zip = await JSZip.loadAsync(buf);

            // XLSX/DOCX are also ZIPs — an Office container is the wrong artifact here.
            if (zip.file("[Content_Types].xml")) {
                throw new ArchiveValidationError(messages.officeFileInsteadOfZip);
            }

            const entries = Object.values(zip.files).filter((e) => !e.dir);
            if (entries.length > MAX_ZIP_ENTRIES) {
                throw new ArchiveValidationError(messages.zipEntryLimit.replace("{count}", String(entries.length)).replace("{max}", String(MAX_ZIP_ENTRIES)));
            }

            // Only log entries in the exporter's YYYY/MM/DD/<name>.log layout are read.
            const logEntries = entries.filter((e) => /^\d{4}\/\d{2}\/\d{2}\/[^/]+\.log$/.test(e.name));
            if (logEntries.length === 0) {
                throw new ArchiveValidationError(messages.missingLogEntries);
            }

            const lines = [];
            let totalBytes = 0;
            for (const entry of logEntries) {
                // 1) Header check: refuse before inflating anything (header is untrusted, so also 2).
                const declared = declaredUncompressedSize(entry);
                if (declared !== undefined && totalBytes + declared > MAX_UNCOMPRESSED_BYTES) {
                    throw new ArchiveValidationError(messages.uncompressedLogLimit);
                }
                // 2) Streaming check: count characters as they inflate and abort past the cap.
                const text = await readEntryText(entry, MAX_UNCOMPRESSED_BYTES - totalBytes, messages.uncompressedLogLimit);
                totalBytes += text.length;
                for (const line of text.split("\n")) {
                    const trimmed = line.trim();
                    if (trimmed) lines.push(trimmed);
                }
            }

            setLogLines(lines);
            setZipFileCount(logEntries.length);
            setZipFileName(file.name);
            toast.success(messages.loadedLogLines.replace("{count}", String(lines.length)).replace("{countFiles}", String(logEntries.length)));
        } catch (err: unknown) {
            const msg = err instanceof ArchiveValidationError && err.message ? err.message : messages.zipReadFailed;
            setZipError(msg);
            setZipFileName("");
            toast.error(msg);
        } finally {
            setZipLoading(false);
        }
    };

    /** Clear the Excel slot. */
    const clearExcel = () => {
        setExcelRows([]);
        setExcelFileName("");
        setExcelError("");
        setPage(1);
    };

    /** Clear the ZIP slot. */
    const clearZip = () => {
        setLogLines([]);
        setZipFileName("");
        setZipError("");
        setZipFileCount(0);
    };

    // ── Client-side search + pagination ──
    const filteredRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return excelRows;
        // STATUS_CODE is left unwrapped on purpose: the `?? ""` below is what
        // keeps a missing column from searching as the text "undefined". A
        // workbook without a Status Code column used to match every row on
        // "un", "def", "fine"… because String(undefined) ran first.
        return excelRows.filter((r) =>
            [r.REQUEST_ID, r.USERNAME, r.METHOD, r.ENDPOINT, r.CLIENT_IP, r.STATUS_CODE].some((v) =>
                String(v ?? "")
                    .toLowerCase()
                    .includes(q),
            ),
        );
    }, [excelRows, search]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    const pageRows = useMemo(() => filteredRows.slice((page - 1) * pageSize, page * pageSize), [filteredRows, page, pageSize]);

    /**
     * Change the archive table's per-page row count. Resets pagination to
     * page 1. Purely client-side (all rows already loaded in memory) — no
     * server clamp applies.
     * @param {number} size
     */
    const setPageSize = (size: number): void => {
        setPageSizeState(size);
        setPage(1);
    };

    /** Open the trace modal for an audit row — scans the loaded log lines. */
    const handleViewRow = (row: ArchiveRow): void => {
        // Archive rows are a sparse view of the same columns; the modal tolerates absent cells.
        setSelectedRow(row as TraceRow);
        setTraceLines(buildTrace(logLines, row?.REQUEST_ID ? String(row.REQUEST_ID) : null));
        setLogsModalOpen(true);
    };

    const handleCloseLogsModal = (): void => {
        setLogsModalOpen(false);
        setSelectedRow(null);
        setTraceLines([]);
    };

    /** Update the search box and reset pagination. */
    const handleSearchChange = (v: string): void => {
        setSearch(v);
        setPage(1);
    };

    // RequestLogsModal-compatible hook-shaped object (offline: no export, no API).
    const modalHook: RequestLogsModalHook = {
        logsModalOpen,
        handleCloseLogsModal,
        selectedRow,
        requestLogsData: { data: { lines: traceLines } },
        requestLogsLoading: false,
        handleExportTrace: () => {},
        apiError: null,
        setApiError: () => {},
    };

    return {
        // Excel slot
        excelFileName,
        excelRows,
        excelLoading,
        excelError,
        handleExcelFile,
        clearExcel,
        // ZIP slot
        zipFileName,
        logLines,
        zipFileCount,
        zipLoading,
        zipError,
        handleZipFile,
        clearZip,
        // Table
        search,
        handleSearchChange,
        page,
        setPage,
        pageSize,
        setPageSize,
        totalPages,
        pageRows,
        filteredCount: filteredRows.length,
        handleViewRow,
        // Modal
        modalHook,
    };
}
