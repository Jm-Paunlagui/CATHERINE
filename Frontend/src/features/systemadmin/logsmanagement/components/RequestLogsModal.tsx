import { faDownload } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import ApiErrorAlert from "@/components/feedback/ApiErrorAlert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import Skeleton from "@/components/ui/Skeleton";
import type { ReactNode } from "react";
import type { RequestLogsModalHook, TraceRow } from "@/features/systemadmin/logsmanagement/logmanagement.hook";
import enUS from "@/features/systemadmin/i18n/en-US";
import type { SystemAdminText } from "@/features/systemadmin/i18n/en-US";

// ─── Log line parser ───────────────────────────────────────────────────────────

// Detect the phase of a log line by its content
type Phase = "incoming" | "complete" | "handling" | "func";

function detectPhase(line: string): Phase {
    if (line.includes("[Incoming Request]")) return "incoming";
    if (line.includes("[Request Complete]")) return "complete";
    if (line.includes("[Handling Request]")) return "handling";
    return "func";
}

// Extract the human-readable part after the last "] - " separator
function extractMessage(line: string): string {
    const idx = line.lastIndexOf("] - ");
    return idx !== -1 ? line.slice(idx + 4) : line;
}

// Extract timestamp [YYYY-MM-DD HH:MM:SS]
function extractTimestamp(line: string): string {
    const m = line.match(/\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{3})?)\]/);
    return m?.[1] ? (m[1].split(" ")[1] ?? "") : "";
}

// Extract function/location [fn @ file:line]
function extractLocation(line: string): string {
    const m = line.match(/\[([^\]]+\s@\s[^\]]+:\d+)\]/);
    return m?.[1] ?? "";
}

// ─── Phase styling ─────────────────────────────────────────────────────────────

const PHASE_CONFIG: Record<Phase, { copyKey: keyof SystemAdminText["logsManagement"]["requestTrace"]["phases"]; badge: "blue" | "cyan" | "grey" | "green"; bar: string; textColor: string }> = {
    incoming: {
        copyKey: "incoming",
        badge: "blue",
        bar: "bg-blue-400",
        textColor: "text-(--blue-foreground)",
    },
    handling: {
        copyKey: "handling",
        badge: "cyan",
        bar: "bg-turquoise-400",
        textColor: "text-(--turquoise-foreground)",
    },
    func: {
        copyKey: "function",
        badge: "grey",
        bar: "bg-grey-300 dark:bg-white/20",
        textColor: "text-grey-600 dark:text-white/70",
    },
    complete: {
        copyKey: "complete",
        badge: "green",
        bar: "bg-success-400",
        textColor: "text-(--success-foreground)",
    },
};

// ─── Single log line ───────────────────────────────────────────────────────────

function LogEntry({ line, isLast, text }: { line: string; isLast: boolean; text: SystemAdminText["logsManagement"]["requestTrace"] }) {
    const phase = detectPhase(line);
    const cfg = PHASE_CONFIG[phase];
    const message = extractMessage(line);
    const time = extractTimestamp(line);
    const location = extractLocation(line);

    return (
        <div className="flex gap-3">
            {/* Timeline connector */}
            <div className="flex flex-col items-center">
                <div className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${cfg.bar}`} />
                {!isLast && <div className="w-px flex-1 bg-grey-200 dark:bg-white/10 mt-1" />}
            </div>

            {/* Content */}
            <div className="pb-4 min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                    <Badge variant={cfg.badge} size="xs">
                        {text.phases[cfg.copyKey]}
                    </Badge>
                    {time && <span className="text-xs text-grey-400 dark:text-white/40 font-mono">{time}</span>}
                </div>
                <p className={`text-sm font-mono break-all ${cfg.textColor}`}>{message}</p>
                {location && <p className="text-xs text-grey-400 dark:text-white/30 font-mono mt-1 truncate">{location}</p>}
            </div>
        </div>
    );
}

// ─── Request-detail extraction from the trace lines ────────────────────────────

/**
 * Lift a `[MARKER @ …]` segment out of a log line.
 *
 * The backend writes these markers deliberately so the frontend does not have to
 * parse prose: `[PARAMS @ …]` / `[BODY @ …]` come from
 * TraceabilityMiddleware.createRequestMessage, `[AUTH @ …]` from
 * AuthService._traceAuth. Bracket-counting rather than a lazy regex because a
 * JSON body legitimately contains `]`.
 *
 * @param {string} line
 * @param {string} marker - e.g. "BODY"
 * @returns {string|null}
 */
function extractMarker(line: string, marker: string): string | null {
    const open = line.indexOf(`[${marker} @ `);
    if (open === -1) return null;
    const start = open + marker.length + 4;
    let depth = 1;
    for (let i = start; i < line.length; i++) {
        if (line[i] === "[") depth++;
        else if (line[i] === "]") {
            depth--;
            if (depth === 0) return line.slice(start, i);
        }
    }
    return line.slice(start);
}

/** First non-null marker value across all trace lines. */
function findMarker(lines: readonly string[], marker: string): string | null {
    for (const line of lines) {
        const value = extractMarker(line, marker);
        if (value) return value;
    }
    return null;
}

/**
 * The request body, taken from the `[BODY @ …]` segment of the trace.
 *
 * The body is NOT a column on the audit row — `T_AUDIT_LOGS` stores `PARAMS`
 * (req.query) only, deliberately, since bodies carry passwords. The log line is
 * already redacted field-by-field by TraceabilityMiddleware's SENSITIVE_PATTERNS,
 * so reading it from there adds no exposure and needs no schema change.
 *
 * Sentinel strings the backend emits for "there was nothing to show" are treated
 * as empty rather than printed as pseudo-values.
 * @param {string[]} lines
 * @returns {string|null}
 */
function extractBody(lines: readonly string[]): string | null {
    const body = findMarker(lines, "BODY");
    if (!body) return null;
    const sentinels = ["req.body is undefined", "req.body is empty object"];
    return sentinels.includes(body.trim()) ? null : body;
}

/**
 * Parse `[AUTH @ key=value key=value]` into ordered pairs for display.
 * @param {string[]} lines
 * @returns {{ key: string, value: string }[]|null}
 */
function extractAuth(lines: readonly string[]): { key: string; value: string }[] | null {
    const raw = findMarker(lines, "AUTH");
    if (!raw) return null;
    return raw
        .split(" ")
        .filter(Boolean)
        .map((pair) => {
            const eq = pair.indexOf("=");
            return eq === -1 ? { key: pair, value: "" } : { key: pair.slice(0, eq), value: pair.slice(eq + 1) };
        });
}

/** Outcome → Badge variant. `result=verified` is the only success. */
const AUTH_RESULT_VARIANT: Record<string, "green" | "warning" | "red" | "grey"> = {
    verified: "green",
    expired: "warning",
    "not-before": "warning",
    missing: "grey",
    tampered: "red",
    invalid: "red",
};

// ─── Request-detail sections ───────────────────────────────────────────────────

/**
 * Shared panel chrome for the three request-detail blocks.
 *
 * `data-detail` is a stable hook (same convention as the upload stepper's
 * `data-upload-*`). It matters for more than automation: the raw trace lines
 * below print the SAME text these panels extract, so any assertion — or any
 * operator's Ctrl-F — needs a way to say "the Body panel" rather than "somewhere
 * in this modal".
 *
 * @param {{ id: string, title: string, right?: React.ReactNode, children: React.ReactNode }} props
 */
function DetailPanel({ id, title, right, children }: { id: string; title: string; right?: ReactNode; children: ReactNode }) {
    return (
        <div data-detail={id} className="mb-4 rounded-surface border border-(--color-card-surface-border) dark:border-white/10 overflow-hidden">
            <div className="bg-grey-50 dark:bg-white/5 p-3 border-b border-grey-100 dark:border-white/10 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-grey-500 dark:text-white/50">{title}</span>
                {right}
            </div>
            {children}
        </div>
    );
}

/** Empty-state copy — every panel renders even when empty (see ParamsSection). */
function EmptyNote({ children }: { children: ReactNode }) {
    return <p className="p-3 text-xs text-grey-400 dark:text-white/40">{children}</p>;
}

function ParamsSection({ params, text }: { params: string | null | undefined; text: SystemAdminText["logsManagement"]["requestTrace"] }) {
    let parsed: unknown;
    if (params) {
        try {
            parsed = JSON.parse(params);
        } catch {
            parsed = params;
        }
    }

    const isEmpty = !params || (parsed && typeof parsed === "object" && Object.keys(parsed).length === 0);

    return (
        // Rendered even when empty, on purpose. This is now the ONLY place params
        // appear (the audit table's snippet was removed), so a silently absent
        // panel would be indistinguishable from "this request had no query string".
        <DetailPanel id="query-params" title={text.queryParameters}>
            {isEmpty ? <EmptyNote>{text.noQueryString}</EmptyNote> : <pre className="p-3 text-xs font-mono text-grey-700 dark:text-white/70 overflow-x-auto whitespace-pre-wrap break-all">{typeof parsed === "string" ? parsed : JSON.stringify(parsed, null, 2)}</pre>}
        </DetailPanel>
    );
}

function BodySection({ body, method, loading, text }: { body: string | null; method: string | null | undefined; loading: boolean; text: SystemAdminText["logsManagement"]["requestTrace"] }) {
    // GET/DELETE/HEAD never carry a body — say so rather than showing an empty
    // panel that reads as missing data.
    const bodyless = ["GET", "HEAD", "DELETE", "OPTIONS"].includes(String(method ?? "").toUpperCase());

    return (
        <DetailPanel id="body" title={text.bodyParameters}>
            {loading ? (
                <div className="p-3">
                    <Skeleton className="h-4 w-2/3" />
                </div>
            ) : body ? (
                <pre className="p-3 text-xs font-mono text-grey-700 dark:text-white/70 overflow-x-auto whitespace-pre-wrap break-all">{body}</pre>
            ) : bodyless ? (
                <EmptyNote>{text.bodylessRequest.replace("{method}", String(method).toUpperCase())}</EmptyNote>
            ) : (
                <EmptyNote>{text.noBodyRecorded}</EmptyNote>
            )}
        </DetailPanel>
    );
}

/**
 * Cookie / token-verification panel.
 *
 * ⚠ Shows only what the backend chose to record: presence, cookie NAMES, the
 * signed-cookie HMAC result, and the verification outcome. Cookie VALUES and the
 * JWT itself are never logged (AuthService._describeCredential) because these
 * lines are rendered here to any admin and shipped out by Export Trace — a token
 * on screen is a replayable session. Do not "improve" this panel by adding the
 * raw cookie.
 */
function AuthSection({ pairs, loading, text }: { pairs: { key: string; value: string }[] | null; loading: boolean; text: SystemAdminText["logsManagement"]["requestTrace"] }) {
    const result = pairs?.find((p) => p.key === "result")?.value;
    const status = pairs?.find((p) => p.key === "status")?.value;

    return (
        <DetailPanel
            id="auth"
            title={text.authTitle}
            right={
                result ? (
                    <span className="flex items-center gap-2">
                        <Badge variant={AUTH_RESULT_VARIANT[result] ?? "grey"} size="xs">
                            {result}
                        </Badge>
                        {status && <span className="text-xs font-mono text-grey-400 dark:text-white/40">→ {status}</span>}
                    </span>
                ) : null
            }
        >
            {loading ? (
                <div className="p-3">
                    <Skeleton className="h-4 w-1/2" />
                </div>
            ) : !pairs ? (
                <EmptyNote>{text.noAuthStep}</EmptyNote>
            ) : (
                <>
                    <dl className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
                        {pairs.map(({ key, value }) => (
                            <div key={key} className="flex gap-2 min-w-0">
                                <dt className="text-xs text-grey-400 dark:text-white/40 shrink-0">{key}</dt>
                                <dd className="text-xs font-mono text-grey-700 dark:text-white/70 break-all" title={value}>
                                    {value || "—"}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <p className="px-3 pb-3 text-[11px] text-grey-400 dark:text-white/30">{text.cookieNamesOnly}</p>
                </>
            )}
        </DetailPanel>
    );
}

// ─── Trace date helper ─────────────────────────────────────────────────────────

function _traceDate(row: TraceRow | null): string {
    if (!row?.CREATED_AT) return "";
    const d = new Date(row.CREATED_AT);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

// ─── Component ─────────────────────────────────────────────────────────────────

/**
 * Trace modal — shows the audit log row's params and correlated
 * log-file lines (Incoming → Function functions → Request Complete).
 *
 * @param props.hook - trace-modal slice of a hook (online or Archive Reader `modalHook`)
 * @param props.offline - hides the Export Trace footer (Archive Reader tab has no backend).
 */
export default function RequestLogsModal({ hook, offline = false, text }: { hook: RequestLogsModalHook; offline?: boolean; text?: SystemAdminText["logsManagement"] }) {
    const copy = (text ?? enUS.logsManagement).requestTrace;
    const { logsModalOpen, handleCloseLogsModal, selectedRow, requestLogsData, requestLogsLoading, handleExportTrace, apiError, setApiError } = hook;

    const lines = requestLogsData?.data?.lines ?? [];
    const date = _traceDate(selectedRow);

    const canExport = !!selectedRow && !requestLogsLoading && lines.length > 0;

    return (
        <Modal
            open={logsModalOpen}
            onClose={handleCloseLogsModal}
            title={selectedRow ? copy.traceTitleWithId.replace("{requestId}", selectedRow.REQUEST_ID ?? "—") : copy.traceTitle}
            size="xl"
            footer={
                offline ? null : (
                    <div className="flex justify-end">
                        <Button variant="ghost" size="sm" disabled={!canExport} onClick={() => handleExportTrace(selectedRow, date)}>
                            <FontAwesomeIcon icon={faDownload} className="w-4 h-4" />
                            {copy.exportTrace}
                        </Button>
                    </div>
                )
            }
        >
            {/* Inline error — the view-level alert is hidden behind the modal overlay */}
            <ApiErrorAlert error={apiError} onDismiss={() => setApiError(null)} className="mb-4" />
            {selectedRow && (
                <>
                    {/* Request summary.
                        Client IP / Server IP live HERE rather than in the audit
                        table: they are per-request forensics you want after
                        picking a row, not something you scan a page of rows for.
                        Six cells at sm:grid-cols-3 = two even rows of three; a
                        4-column grid would leave a ragged 4+2. `title` carries the
                        full value because these cells truncate and an IP is the
                        one field here that is useless when clipped. */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4 text-sm">
                        {[
                            { label: copy.summary.method, value: selectedRow.METHOD },
                            { label: copy.summary.status, value: selectedRow.STATUS_CODE },
                            { label: copy.summary.duration, value: selectedRow.RESPONSE_TIME_MS != null ? `${selectedRow.RESPONSE_TIME_MS} ms` : "—" },
                            { label: copy.summary.user, value: selectedRow.USERNAME || "—" },
                            { label: copy.summary.clientIp, value: selectedRow.CLIENT_IP || "—" },
                            { label: copy.summary.serverIp, value: selectedRow.SERVER_IP || "—" },
                        ].map(({ label, value }) => (
                            <div key={label} className="rounded-control border border-(--color-card-surface-border) dark:border-white/10 p-3">
                                <p className="text-xs text-grey-400 dark:text-white/40 mb-0.5">{label}</p>
                                <p className="font-mono text-grey-700 dark:text-white/85 truncate" title={value != null ? String(value) : "—"}>
                                    {value ?? "—"}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Endpoint */}
                    <div className="mb-4 rounded-control border border-(--color-card-surface-border) dark:border-white/10 p-3">
                        <p className="text-xs text-grey-400 dark:text-white/40 mb-0.5">{copy.summary.endpoint}</p>
                        <p className="font-mono text-xs text-grey-700 dark:text-white/85 break-all">{selectedRow.ENDPOINT ?? "—"}</p>
                    </div>

                    {/* Request detail — query string, body, credential.
                        Query params come from the audit ROW; body and auth are
                        lifted out of the log LINES, which is why they wait on
                        `requestLogsLoading` while this panel does not. */}
                    <ParamsSection params={selectedRow.PARAMS} text={copy} />
                    <BodySection body={extractBody(lines)} method={selectedRow.METHOD} loading={requestLogsLoading} text={copy} />
                    <AuthSection pairs={extractAuth(lines)} loading={requestLogsLoading} text={copy} />

                    {/* Log timeline */}
                    <div className="rounded-surface border border-(--color-card-surface-border) dark:border-white/10 overflow-hidden">
                        <div className="bg-grey-50 dark:bg-white/5 p-3 text-xs font-semibold text-grey-500 dark:text-white/50 border-b border-grey-100 dark:border-white/10">{copy.requestLogTrace}</div>
                        <div className="p-4">
                            {requestLogsLoading ? (
                                <div className="space-y-3">
                                    {Array.from({ length: 3 }).map((_, i) => (
                                        <Skeleton key={i} className="h-10 w-full" />
                                    ))}
                                </div>
                            ) : lines.length === 0 ? (
                                <p className="text-sm text-grey-400 dark:text-white/40 text-center py-4">
                                    {copy.noLogLines}
                                    {!selectedRow.REQUEST_ID && copy.missingRequestId}
                                </p>
                            ) : (
                                <div>
                                    {lines.map((line, i) => (
                                        <LogEntry key={i} line={line} isLast={i === lines.length - 1} text={copy} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </Modal>
    );
}
