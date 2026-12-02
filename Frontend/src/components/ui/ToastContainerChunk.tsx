"use client";

import { ToastContainer } from "react-toastify";

/** Renders the toast container inside its own on-demand chunk. */
export default function ToastContainerChunk() {
    return <ToastContainer position="bottom-right" autoClose={5000} hideProgressBar={false} closeOnClick pauseOnHover draggable theme="colored" className="z-50 lazy-toast-container" />;
}
