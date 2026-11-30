"use client";

/**
 * SecurityDemo.view.tsx — client island for the live security demo.
 *
 * The only stateful part of the home page: fires real HTTP requests against the
 * running backend. Everything else on the home route is a Server Component.
 */

import type { ReactElement } from "react";
import LiveDemoPanel from "@/features/home/components/LiveDemoPanel";
import { useSecurityDemo } from "@/features/home/securityDemo.hook";

export default function SecurityDemoView(): ReactElement {
    const hook = useSecurityDemo();
    return <LiveDemoPanel {...hook} />;
}
