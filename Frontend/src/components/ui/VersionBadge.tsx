"use client";

/**
 * VersionBadge — Shows the app version and its release-stage label.
 *
 * Used in the navbar/sidebar to advertise the running build (e.g. "v1.23.4 · Beta")
 * and in the Version History page per release entry. Pulls its defaults from the
 * central src/config/appVersion.ts single source of truth, but every part is
 * overridable so it can render an arbitrary version/stage (e.g. a changelog row).
 *
 * Props:
 *   version     — version string (default: APP_VERSION). Rendered as "v<version>".
 *   stage       — stage id: 'dev'|'alpha'|'beta'|'rc'|'stable' (default: APP_STAGE).
 *   size        — Badge size: 'xs'|'sm'|'md' (default: 'xs').
 *   showVersion — render the version pill (default: true).
 *   showStage   — render the stage badge (default: true).
 *   hideStableStage — when true, the stage badge is omitted for stable builds
 *                     (keeps production chrome clean). Default: false.
 *   short       — use the compact stage label (e.g. "β", "RC") instead of the
 *                 full label. Handy for tight spaces (collapsed sidebar). Stable
 *                 has no short label, so it falls back to "Stable". Default: false.
 *   to          — when set, the whole badge becomes a <Link to={to}>.
 *   className   — extra classes on the wrapper.
 */

import { Link } from "@/lib/navigation";
import type { AppPath } from "@/lib/navigation/types";

import { APP_STAGE, APP_VERSION, STAGE_META, type StageId, type StageMeta } from "@/config/appVersion";
import { Badge } from "@/components/ui/Badge";
import { formatText } from "@/i18n/format";
import { useDictionary } from "@/i18n/LocaleProvider";

function VersionPill({ version, glass = false }: { version: string; glass?: boolean }) {
    return <span className={`inline-flex items-center px-1.5 py-1 rounded font-mono text-[11px] font-semibold ${glass ? "text-(--chrome-from-text) bg-(--chrome-from-glass-bg) border border-(--chrome-from-glass-border) backdrop-blur-sm" : "text-(--text-secondary) bg-grey-100 dark:bg-(--bg-surface-3) border border-grey-200/70 dark:border-(--color-dark-muted)/30"}`}>v{version}</span>;
}

function GlassStageBadge({ meta, size, stageLabel }: { meta: StageMeta; size: "xs" | "sm" | "md"; stageLabel: string }) {
    const sz = size === "xs" ? "text-[10px] px-1.5 py-1" : size === "sm" ? "text-xs px-2 py-1" : "text-sm px-3 py-1";
    return (
        <span className={`inline-flex items-center gap-1 rounded-full font-aumovio-bold ${sz} text-(--chrome-from-text) bg-(--chrome-from-glass-bg) border border-(--chrome-from-glass-border) backdrop-blur-sm`}>
            {meta.dot && (
                <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-(--chrome-from-text-muted) animate-ping" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-(--chrome-from-text)" />
                </span>
            )}
            {stageLabel}
        </span>
    );
}

/**
 * @param {object} props
 * @param {boolean} [props.glass] — Use translucent white-on-glass style for gradient/coloured backgrounds.
 */
export interface VersionBadgeProps {
    /** Rendered as "v<version>" (default: APP_VERSION). */
    version?: string;
    /** Stage id (default: APP_STAGE). */
    stage?: StageId;
    /** Badge size (default "xs"). */
    size?: "xs" | "sm" | "md";
    showVersion?: boolean;
    showStage?: boolean;
    /** Omit the stage badge for stable builds. */
    hideStableStage?: boolean;
    /** Use the compact stage label (e.g. "β"). */
    short?: boolean;
    /** Translucent white-on-glass style for gradient/coloured backgrounds. */
    glass?: boolean;
    /** When set, the whole badge becomes a <Link to={to}>. */
    to?: AppPath;
    className?: string;
}

export function VersionBadge({ version = APP_VERSION, stage = APP_STAGE, size = "xs", showVersion = true, showStage = true, hideStableStage = false, short = false, glass = false, to, className = "" }: VersionBadgeProps) {
    const dict = useDictionary();
    const meta = STAGE_META[stage] ?? STAGE_META.stable;
    const renderStage = showStage && !(hideStableStage && meta.id === "stable");
    const localizedStage = dict.sharedControls.releaseStages[meta.id];
    const stageLabel = short ? dict.sharedControls.releaseStageShortLabels[meta.id] : localizedStage;
    const titleValues = { version, stage: localizedStage };

    const content = (
        <>
            {showVersion && <VersionPill version={version} glass={glass} />}
            {renderStage &&
                (glass ? (
                    <GlassStageBadge meta={meta} size={size} stageLabel={stageLabel} />
                ) : (
                    <Badge variant={meta.variant} size={size} dot={meta.dot} pill>
                        {stageLabel}
                    </Badge>
                ))}
        </>
    );

    const cls = `inline-flex items-center gap-2 ${className}`;

    if (to) {
        return (
            <Link
                to={to}
                className={`${cls} rounded-control transition-opacity duration-(--duration-fast) hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/50 ${glass ? "focus-visible:ring-(--chrome-from-ring)!" : ""}`}
                title={formatText(dict.sharedControls.versionHistoryTitle, titleValues)}
                aria-label={formatText(dict.sharedControls.versionHistoryAriaLabel, titleValues)}
            >
                {content}
            </Link>
        );
    }

    return (
        <span className={cls} title={formatText(dict.sharedControls.versionBadgeTitle, titleValues)}>
            {content}
        </span>
    );
}

export default VersionBadge;
