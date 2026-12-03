"use client";

/**
 * lazyModals — shell modals that are closed on every first paint, so their code is split out of the shared
 * first-load chunk. Callers mount them only while open (`{open && <LazyProfileModal open ... />}`); the chunk
 * is fetched on the first open. No SSR: a closed modal renders nothing anyway (Modal returns null).
 */
import dynamic from "next/dynamic";

export const LazyPersonalizeModal = dynamic(() => import("@/features/personalize/PersonalizeModal"), { ssr: false });

export const LazyProfileModal = dynamic(() => import("@/components/feedback/ProfileModal"), { ssr: false });
