"use client";

/**
 * Runtime.view.tsx — Support → Runtime: how the server runs — boot, cluster
 * roles, schedulers and the seed chain, backups, watchdogs, rate limits,
 * alerting, crash handling and graceful shutdown. Each flow is tagged with the
 * server-simulation stage (`bun run sim:server`) that exercises it.
 *
 * SUPER_ADMIN only; the control is `requireSuperAdmin` on
 * GET /api/v1/architecture/runtime. The page body is the shared SystemMapView.
 */

import { SystemMapView } from "@/components/shared/systemMap";
import { useRuntime } from "@/features/support/runtime/runtime.hook";
import type { RuntimeText } from "@/features/support/runtime/i18n/en-US";

export default function RuntimeView({ text }: { text: RuntimeText }) {
    const hook = useRuntime(text.hook);
    return <SystemMapView hook={hook} title={text.title} subtitle={text.subtitle} noun={text.noun} copy={text.systemMap} />;
}
