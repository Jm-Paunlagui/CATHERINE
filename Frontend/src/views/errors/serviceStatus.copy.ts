/** Stable copy-key utilities for the localized 523 status panel. */
import { formatText } from "@/i18n/format";
import type { ErrorServiceText } from "@/views/errors/i18n";

export type ServiceStatusKey = "checking" | "unavailable" | "database" | "restarting" | "danger" | "offline" | "available";
export type ServiceStatusCopyKey = ServiceStatusKey | "databaseDanger";
export type ServiceStatusText = ErrorServiceText["serviceUnavailable"]["status"];
export type ServiceCadenceText = ErrorServiceText["serviceUnavailable"]["cadence"];

/** Stable automation / test targets. `check` marks the "last checked / attempt / next check" cadence block. */
export const SERVICE_STATUS_TEST_IDS = Object.freeze({
    panel: "service-status-panel",
    cta: "service-status-cta",
    check: "service-status-check",
});

/** Resolves localized status templates with the panel's formatted values. */
export function formatServiceStatus(text: ServiceStatusText, key: ServiceStatusCopyKey, time: string, downFor: string): { cardTitle: string; cardBody: string; live: string } {
    const entry = text[key];
    return {
        cardTitle: formatText(entry.cardTitle, { time, downFor }),
        cardBody: formatText(entry.cardBody, { time, downFor }),
        live: entry.live,
    };
}

/** Formats the locale's cadence template with the current probe values. */
export function formatCadenceLine(template: string, vars: Readonly<Record<string, string | number>>): string {
    return formatText(template, vars);
}

const pad = (n: number): string => String(n).padStart(2, "0");

/** @param {number} ms Epoch ms. @returns {string} Local hh:mm:ss (24 h). */
export function formatClock(ms: number): string {
    const d = new Date(ms);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** @param {number} ms Duration. @param {ServiceCadenceText} text Locale-specific duration wording. */
export function formatDownFor(ms: number, text: ServiceCadenceText): string {
    const mins = Math.round(Math.max(0, ms) / 60000);
    return mins < 1 ? text.lessThanAMinute : formatText(text.minutes, { minutes: mins });
}

export const DOWN_STATUSES: ReadonlyArray<ServiceStatusKey> = Object.freeze<ServiceStatusKey[]>(["checking", "unavailable", "database", "restarting", "danger", "offline"]);
