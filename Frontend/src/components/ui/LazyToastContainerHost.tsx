"use client";

import dynamic from "next/dynamic";

import { useToastContainerRequested } from "@/components/ui/toastContainerStore";

const ToastContainerChunk = dynamic(() => import("@/components/ui/ToastContainerChunk"), { ssr: false });

/** Mounts the notification chunk only after a toast requests it. */
export default function LazyToastContainerHost() {
    const requested = useToastContainerRequested();
    return requested ? <ToastContainerChunk /> : null;
}
