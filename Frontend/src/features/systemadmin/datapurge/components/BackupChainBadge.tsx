/**
 * @fileoverview Badge for backup archive chain mode — FULL / INCR gen N / CHAIN BROKEN.
 *
 * Uses only valid Badge variants (`green`, `orange`, `red`) — an invalid
 * variant name silently falls back to grey (`V[variant] ?? V.grey` in Badge.tsx).
 *
 * Tier 1 component — used only by BackupPanel within this feature.
 */

import Badge from "@/components/ui/Badge";

export interface BackupChainBadgeProps {
    /** Archive storage mode. */
    mode: "FULL" | "INCREMENTAL" | string;
    /** Chain metadata (null for FULL). */
    chain?: { baseArchiveId: string; generation: number } | null;
    /** True when verify detected a broken chain member. */
    chainBroken?: boolean;
}

export function BackupChainBadge({ mode, chain, chainBroken = false }: BackupChainBadgeProps) {
    if (chainBroken) {
        return (
            <Badge variant="red" size="sm" pill>
                CHAIN BROKEN
            </Badge>
        );
    }

    if (mode === "INCREMENTAL" && chain) {
        return (
            <Badge variant="orange" size="sm" pill>
                INCR gen {chain.generation}
            </Badge>
        );
    }

    return (
        <Badge variant="green" size="sm" pill>
            FULL
        </Badge>
    );
}

export default BackupChainBadge;
