"use client";

import { cssTransition, ToastContainer } from "react-toastify";
import { ANIMATE_TOAST_IN_RIGHT, ANIMATE_TOAST_OUT } from "@/assets/styles/pre-set-styles";

/**
 * Aumovio toast motion: enter/exit use the token-driven keyframes in index.css. react-toastify waits for
 * `animationend`, so the reduced-motion block swaps the animation NAME (never `animation: none`).
 * `collapseDuration` matches `--duration-exit-moderate` (250 ms) for the height collapse after the slide-out.
 */
const AUMOVIO_TOAST = cssTransition({ enter: ANIMATE_TOAST_IN_RIGHT, exit: ANIMATE_TOAST_OUT, collapseDuration: 250 });

/** Renders the toast container inside its own on-demand chunk. */
export default function ToastContainerChunk() {
    return <ToastContainer position="bottom-right" autoClose={5000} hideProgressBar={false} closeOnClick pauseOnHover draggable theme="colored" transition={AUMOVIO_TOAST} className="z-50 lazy-toast-container" />;
}
