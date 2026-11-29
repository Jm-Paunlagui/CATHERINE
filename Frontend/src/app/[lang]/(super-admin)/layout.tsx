/** SUPER_ADMIN only: system/*, support/architecture, support/runtime. Convenience guard — the API enforces requireSuperAdmin. */
import type { ReactNode } from "react";

import ProtectedRoute from "@/components/routing/ProtectedRoute";
import { ROLES } from "@/types/auth";

export default function Layout({ children }: { children: ReactNode }) {
    return <ProtectedRoute role={[ROLES.SADMIN]}>{children}</ProtectedRoute>;
}
