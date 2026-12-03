/** Every authenticated role: dashboard, change password. */
import type { ReactNode } from "react";

import ProtectedRoute from "@/components/routing/ProtectedRoute";
import { ALL_ROLES } from "@/types/auth";

export default function Layout({ children }: { children: ReactNode }) {
    return <ProtectedRoute role={ALL_ROLES}>{children}</ProtectedRoute>;
}
