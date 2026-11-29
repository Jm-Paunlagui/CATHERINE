/** ADMIN + SUPER_ADMIN: support/dev-docs. Convenience guard — every /dev-docs endpoint is enforced server-side. */
import type { ReactNode } from "react";

import ProtectedRoute from "@/components/routing/ProtectedRoute";
import { ROLES } from "@/types/auth";

export default function Layout({ children }: { children: ReactNode }) {
    return <ProtectedRoute role={[ROLES.ADMIN, ROLES.SADMIN]}>{children}</ProtectedRoute>;
}
