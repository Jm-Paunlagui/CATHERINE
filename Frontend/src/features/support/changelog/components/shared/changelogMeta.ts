/**
 * changelogMeta.js — shared metadata and pure date/grouping helpers for the
 * Version History feature.
 *
 * Tier-2 shared: consumed by the date-journey rail (DateJourneyNav), the
 * selected-date panel (DateJourneyPanel), the create/edit form, and the hook
 * itself. Keeping TYPE_META in one place is what stops the rail's type dots
 * from drifting away from the entry badges they summarise.
 *
 * No JSX lives here on purpose — the shared BADGES are in ChangelogBadges.jsx,
 * so neither file mixes component exports with constant exports
 * (react-refresh/only-export-components).
 */

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faBug, faCodeBranch, faFileLines, faFlagCheckered, faFlask, faGears, faRocket, faShieldHalved, faTriangleExclamation, faWrench } from "@fortawesome/free-solid-svg-icons";

import type { BadgeProps } from "@/components/ui/Badge";
import type { ChangelogEntry, ChangelogType } from "@/features/support/changelog/changelog.api";
import type { ChangelogTypeLabels } from "@/features/support/changelog/i18n/en-US";

/** Display metadata for one changelog entry type. */
export interface TypeMetaEntry {
    badge: NonNullable<BadgeProps["variant"]>;
    icon: IconDefinition;
    label: string;
    dotColor: string;
}

/** One bucket of entries sharing a displayDate. */
export interface DateGroup {
    date: string;
    year: string;
    entries: ChangelogEntry[];
    count: number;
    types: string[];
}

// ── Type metadata ─────────────────────────────────────────────────────────────

export const TYPE_META: Readonly<Record<ChangelogType, TypeMetaEntry>> = {
    breaking: { badge: "red", icon: faTriangleExclamation, label: "Breaking", dotColor: "bg-danger-400" },
    feat: { badge: "blue", icon: faRocket, label: "Feature", dotColor: "bg-blue-400" },
    fix: { badge: "red", icon: faBug, label: "Bug Fix", dotColor: "bg-danger-400" },
    patch: { badge: "amber", icon: faWrench, label: "Patch", dotColor: "bg-warn-400" },
    perf: { badge: "purple", icon: faGears, label: "Performance", dotColor: "bg-purple-400" },
    refactor: { badge: "grey", icon: faCodeBranch, label: "Refactor", dotColor: "bg-grey-400" },
    security: { badge: "orange", icon: faShieldHalved, label: "Security", dotColor: "bg-orange-400" },
    // Badge.jsx's variant map has no "teal" key (only
    // "cyan") — "teal" was silently falling back to grey.
    test: { badge: "cyan", icon: faFlask, label: "Test", dotColor: "bg-teal-400" },
    docs: { badge: "cyan", icon: faFileLines, label: "Docs", dotColor: "bg-blue-300" },
    chore: { badge: "grey", icon: faGears, label: "Chore", dotColor: "bg-grey-300" },
    release: { badge: "green", icon: faFlagCheckered, label: "Release", dotColor: "bg-success-400" },
};

/** Type selector options with labels supplied by the active feature locale. */
export function typeOptions(labels: ChangelogTypeLabels): Array<{ value: string; label: string }> {
    return Object.keys(TYPE_META).map((value) => ({
        value,
        label: labels[value as ChangelogType] ?? TYPE_META[value as ChangelogType].label,
    }));
}

/**
 * Type metadata for an entry, falling back to `feat` for an unknown type so a
 * future backend type never renders an undefined badge.
 */
export function typeMeta(type: string, labels: ChangelogTypeLabels): TypeMetaEntry {
    const meta = Object.hasOwn(TYPE_META, type) ? TYPE_META[type as ChangelogType] : TYPE_META.feat;
    const label = Object.hasOwn(labels, type) ? labels[type as ChangelogType] : labels.feat;
    return { ...meta, label: label ?? meta.label };
}

// ── Date formatting ───────────────────────────────────────────────────────────

/**
 * "YYYY-MM-DD" → a LOCAL Date. Never `new Date(iso)` — that parses the string
 * as UTC midnight and renders the previous day west of UTC.
 */
function localDate(iso: string): Date {
    const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
}

/** Full, human date used for the panel heading. e.g. "Sunday, July 26, 2026" */
export function formatDisplayDate(iso: string): string {
    return localDate(iso).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

/** Compact date used in the journey rail. e.g. "Jul 26" */
export function formatRailDate(iso: string): string {
    return localDate(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Short weekday used as the rail's secondary line. e.g. "Sun" */
export function formatRailWeekday(iso: string): string {
    return localDate(iso).toLocaleDateString("en-US", { weekday: "short" });
}

/** Medium date used in the prev/next journey footer. e.g. "Jul 26, 2026" */
export function formatMediumDate(iso: string): string {
    return localDate(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

// ── Grouping ──────────────────────────────────────────────────────────────────

/**
 * Groups entries into one bucket per displayDate, newest date first, and
 * pre-computes everything the rail needs so it never re-scans entries per row.
 *
 */
export function buildDateGroups(entries: readonly ChangelogEntry[] | null | undefined): DateGroup[] {
    const byDate = new Map<string, ChangelogEntry[]>();
    for (const entry of entries ?? []) {
        const key = entry.displayDate;
        if (!key) continue;
        const bucket = byDate.get(key);
        if (bucket) bucket.push(entry);
        else byDate.set(key, [entry]);
    }

    return [...byDate.entries()]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([date, dateEntries]) => ({
            date,
            year: date.slice(0, 4),
            entries: dateEntries,
            count: dateEntries.length,
            // Distinct types in first-appearance order — drives the rail's type dots.
            types: [...new Set(dateEntries.map((e) => e.type))],
        }));
}

/**
 * Filters date groups by a free-text query. A group survives if the query
 * matches its date (raw ISO or formatted) or ANY of its entries' version /
 * title / message / type label — so searching "1.20.0" or "security" finds the
 * date that shipped it, not just dates whose label matches.
 *
 */
export function filterDateGroups(groups: DateGroup[], query: string, labels: ChangelogTypeLabels): DateGroup[] {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
        if (g.date.includes(q) || formatDisplayDate(g.date).toLowerCase().includes(q)) return true;
        return g.entries.some((e) =>
            [e.version, e.title, e.message, typeMeta(e.type, labels).label].some((field) =>
                String(field ?? "")
                    .toLowerCase()
                    .includes(q),
            ),
        );
    });
}
