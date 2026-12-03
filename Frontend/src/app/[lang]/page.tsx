"use client";

/** /<lang>/ → /<lang>/home/ (was <Route path="/" element={<Navigate to="/home" replace />} />). */
import { Navigate } from "@/lib/navigation";

export default function LocaleIndex() {
    return <Navigate to="/home" replace />;
}
