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
import type { HomeText } from "@/features/home/i18n/en-US";

export default function SecurityDemoView({ text }: { text: HomeText["liveDemo"] }): ReactElement {
    const hook = useSecurityDemo();
    return <LiveDemoPanel {...hook} text={text} />;
}
