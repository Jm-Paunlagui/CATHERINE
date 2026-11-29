"use client";

/**
 * AppShell — the persistent chrome around every page (ex-App.jsx minus <Routes>).
 *
 * Mounted once by src/app/[lang]/layout.tsx, so Navbar/Sidebar/banners survive
 * client-side navigation. Pages arrive as `children`. All path checks use the
 * LOCALE-FREE pathname from @/lib/navigation, so BARE_ROUTES stays "/auth"-style.
 */
import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { ToastContainer } from "react-toastify";

import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import SessionWarningModal from "@/components/feedback/SessionWarningModal";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import Sidebar from "@/components/layout/Sidebar";
import SidebarHeader from "@/components/layout/SidebarHeader";
import { HelpAssistant } from "@/components/shared/HelpAssistant";
import { ServerLockGuard, ServerStatusBanner, ServerStatusWatch } from "@/components/shared/serverStatus";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { useLayout } from "@/contexts/layout/LayoutContext";
import { useScrollportHeightVar } from "@/hooks/useScrollportHeightVar";
import { useLocation } from "@/lib/navigation";

/** Routes rendered without navbar/sidebar/breadcrumb/footer. Locale-free. */
export const BARE_ROUTES: readonly string[] = ["/auth", "/", "/user/logout", "/unauthorized", "/login-timeout", "/invalid-token", "/bad-request", "/page-not-found", "/too-many-requests", "/service-is-currently-unavailable", "/signature-mismatch", "/auth/change-password"];

/** Routes that get the navbar even in sidebar layout. Empty in the template. */
export const NAVBAR_ONLY_ROUTES: readonly string[] = [];

function matches(routes: readonly string[], pathname: string): boolean {
    return routes.some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

export function isBareRoute(pathname: string): boolean {
    return matches(BARE_ROUTES, pathname);
}

export function isNavbarOnlyRoute(pathname: string): boolean {
    return matches(NAVBAR_ONLY_ROUTES, pathname);
}

const BREADCRUMB_LABELS: Readonly<Record<string, string>> = {};

function ScrollToTop({ pathname }: { pathname: string }) {
    useEffect(() => {
        document.getElementById("app-main-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
        window.scrollTo({ top: 0, behavior: "smooth" });
    }, [pathname]);
    return null;
}

function PageLoader() {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="w-8 h-8 border-4 border-(--accent-foreground) rounded-full animate-spin border-t-transparent" />
        </div>
    );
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
                            {/* Route-level boundary keyed on pathname so navigating away clears the error. */}
                            <ErrorBoundary key={pathname}>
                                <Suspense fallback={<PageLoader />}>{children}</Suspense>
                            </ErrorBoundary>
                        </main>
                        {showFooter && <Footer />}
                    </div>
                </div>
                {!bare && <SessionWarningModal />}

                {/* Global Help Assistant — reachable on EVERY route, including /auth. */}
                <HelpAssistant />
            </div>
        </>
    );
}
