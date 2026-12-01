"use client";

/**
 * AppShell — the persistent chrome around every page (ex-App.jsx minus <Routes>).
 *
 * Mounted once by src/app/[lang]/layout.tsx, so Navbar/Sidebar/banners survive
 * client-side navigation. Pages arrive as `children`; their error boundary is the
 * `[lang]/error.tsx` segment file. All path checks use the
 * LOCALE-FREE pathname from @/lib/navigation, so BARE_ROUTES stays "/auth"-style.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { ToastContainer } from "react-toastify";

import SessionWarningModal from "@/components/feedback/SessionWarningModal";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import Sidebar from "@/components/layout/Sidebar";
import SidebarHeader from "@/components/layout/SidebarHeader";
import { HelpAssistant } from "@/components/shared/HelpAssistant";
import { ServerLockGuard, ServerStatusBanner, ServerStatusWatch } from "@/components/shared/serverStatus";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { isBareRoute, isNavbarOnlyRoute } from "@/config/routes";
import { useLayout } from "@/contexts/layout/LayoutContext";
import { HelpArticlesProvider } from "@/features/support/help/helpArticles.context";
import { useScrollportHeightVar } from "@/hooks/useScrollportHeightVar";
import { useLocation } from "@/lib/navigation";

export { BARE_ROUTES, NAVBAR_ONLY_ROUTES, isBareRoute, isNavbarOnlyRoute } from "@/config/routes";

const BREADCRUMB_LABELS: Readonly<Record<string, string>> = {};

function ScrollToTop({ pathname }: { pathname: string }) {
    useEffect(() => {
        document.getElementById("app-main-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
        window.scrollTo({ top: 0, behavior: "smooth" });
    }, [pathname]);
    return null;
}

export default function AppShell({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    const { layout } = useLayout() as { layout: "top" | "sidebar" };
    const bare = isBareRoute(pathname);
    const navbarOnly = isNavbarOnlyRoute(pathname);
    const scrollRef = useRef<HTMLDivElement>(null);
    useScrollportHeightVar(scrollRef);
    const fixedShell = layout === "sidebar" || !bare;

    const showNavbar = !bare && (navbarOnly || layout !== "sidebar");
    const showSidebar = !bare && !navbarOnly && layout === "sidebar";
    const showBreadcrumb = !bare && !navbarOnly;
    const showFooter = !bare && !navbarOnly && layout !== "sidebar";

    return (
        <>
            <ToastContainer position="bottom-right" autoClose={5000} hideProgressBar={false} closeOnClick pauseOnHover draggable theme="colored" className="z-50" />
            <div className={`flex flex-col bg-(--bg-surface) transition-colors duration-300 ${fixedShell ? "h-screen overflow-hidden" : "min-h-screen"}`}>
                <ScrollToTop pathname={pathname} />
                {/* Global API reachability banner (every route, incl. auth) */}
                <ServerStatusBanner />
                {/* Keeps the banner told without user action: readiness push stream, poll fallback */}
                <ServerStatusWatch />
                <ServerLockGuard />

                {showNavbar && <Navbar />}
                {showSidebar && <SidebarHeader />}
                {showBreadcrumb && <Breadcrumb auto homeIcon separator="chevron" size="md" variant="bar" labels={BREADCRUMB_LABELS} />}

                <div className="relative flex flex-1 overflow-hidden">
                    {showSidebar && <Sidebar />}
                    <div ref={scrollRef} id="app-main-scroll" className="flex flex-col flex-1 min-w-0 overflow-y-auto transition-all duration-300">
                        <main className="grow">
                            {/* Route-level errors: src/app/[lang]/error.tsx (Next resets it on navigation). No Suspense and no
                                [lang]/loading.tsx on purpose: any Suspense boundary here makes the export stream each page into a
                                `<div hidden>` behind a visible fallback until JS swaps it in. Without one, public pages are real
                                inline markup; client navigations keep the old page until the next is ready (React transition),
                                and useSearchParams() readers bring their own local Suspense. The root ErrorBoundary in
                                AppProviders covers this chrome. */}
                            {children}
                        </main>
                        {showFooter && <Footer />}
                    </div>
                </div>
                {!bare && <SessionWarningModal />}

                {/* Global Help Assistant — reachable on EVERY route, including /auth. Its article corpus is NOT in the
                    page payload: the lazy provider loads `/<lang>/help-articles.json` on first open / launcher hover. */}
                <HelpArticlesProvider>
                    <HelpAssistant />
                </HelpArticlesProvider>
            </div>
        </>
    );
}
