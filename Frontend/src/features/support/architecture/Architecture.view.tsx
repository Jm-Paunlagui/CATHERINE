"use client";

/**
 * Architecture.view.tsx — Support → Architecture: an interactive map of the
 * whole system plus step-through request flows.
 *
 * SUPER_ADMIN only. The super-admin route-group layout and restricted nav entry
 * in the SUPER_ADMIN block are conveniences that keep other roles off a page
 * of 403s. The control is `requireSuperAdmin` on GET /api/v1/architecture.
 *
 * The page body is the shared SystemMapView (components/shared/systemMap).
 */

import { SystemMapView } from "@/components/shared/systemMap";
import { useArchitecture } from "@/features/support/architecture/architecture.hook";
import type { ArchitectureText } from "@/features/support/architecture/i18n/en-US";

export default function ArchitectureView({ text }: { text: ArchitectureText }) {
    const hook = useArchitecture(text.hook);
    return <SystemMapView hook={hook} title={text.title} subtitle={text.subtitle} noun={text.noun} copy={text.systemMap} />;
}
