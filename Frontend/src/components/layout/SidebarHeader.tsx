"use client";

/**
 * SidebarHeader.tsx — Top header bar for sidebar layout mode (Aumovio Design System v3.1)
 *
 * Displays the Logo + app name + version badge on the left, and Personalize +
 * Avatar profile dropdown on the right — mirroring the Navbar's right rail.
 * The navigation menu stays in the Sidebar; this is the chrome-only top bar.
 *
 * Only rendered in "sidebar" layout mode (see AppShell.tsx).
 */

import { PaintBrushIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { NavLink } from "@/lib/navigation";

import { ANIMATE_SCALE_IN, TRANSITION_COLORS, TRANSITION_SPRING } from "@/assets/styles/pre-set-styles";
import { useVersion } from "@/contexts/version/VersionContext";
import { LazyPersonalizeModal, LazyProfileModal } from "@/components/layout/lazyModals";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import Logo from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LocaleSwitcher } from "@/components/ui/LocaleSwitcher";
import { Tooltip } from "@/components/ui/Tooltip";
import { VersionBadge } from "@/components/ui/VersionBadge";
import { useAccessibleMenu } from "@/components/ui/useAccessibleMenu";
import { canSeeVersion } from "@/components/layout/config/nav.config";
import { useNav } from "@/components/layout/config/useNav";
import { useDictionary } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";

const APP_DISPLAY_NAME = process.env.NEXT_PUBLIC_APP_NAME || null;
const CHANGELOG_HREF = "/about/changelog";

// ── Role helpers (shared with Navbar) ─────────────────────────────────────────
function resolveRoleBadgeVariant(role: string | null | undefined): "purple" | "orange" | "grey" {
    if (role === "SUPER_ADMIN") return "purple";
    if (role === "ADMIN") return "orange";
    return "grey";
}

export default function SidebarHeader() {
    const dict = useDictionary();
    const { version, stage } = useVersion();
    const { user, isLoading, profileItems, profileOpen, closeProfile } = useNav();
    const [personalizeOpen, setPersonalizeOpen] = useState(false);
    const { open: profileMenuOpen, rootRef: profileMenuRootRef, triggerRef: profileMenuTriggerRef, triggerProps: profileMenuTriggerProps, panelProps: profileMenuPanelProps } = useAccessibleMenu(dict.sharedControls.profileActions);

    const isAuth = Boolean(user) && !isLoading;
    const userName = user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : "";
    const roleLabel = user?.role === "SUPER_ADMIN" ? dict.common.roleLabels.superAdmin : user?.role === "ADMIN" ? dict.common.roleLabels.admin : dict.common.roleLabels.user;
    const roleBadge = resolveRoleBadgeVariant(user?.role);
    const showVersion = canSeeVersion(user?.role);

    return (
        <>
            <header
                className={[
                    "sticky top-0 z-50 flex items-center justify-between shrink-0",
                    // Mobile/tablet: standard surface
                    "bg-(--bg-surface) border-b border-(--border-elevation)",
                    // Desktop (lg+): company gradient (orange 60% → via 85% → purple), palette-aware
                    "lg:bg-linear-to-r lg:from-(--color-gradient-from) lg:via-(--color-gradient-from) lg:via-60% lg:to-(--color-gradient-to)",
                    "lg:border-transparent",
                    // Dark mode: soften the gradient so it doesn't overwhelm the dark UI
                    "dark:lg:brightness-85 dark:lg:saturate-90",
                    "h-16 px-4",
                    TRANSITION_COLORS,
                ].join(" ")}
            >
                {/* ── Left: logo + app name + version ── */}
                <div className="flex items-center gap-3 min-w-0">
                    {/* Logo + app name — white logo on desktop gradient */}
                    <NavLink to="/" className="flex items-center gap-2">
                        {/* Mobile/tablet: theme-aware logo */}
                        <Logo className="h-8 md:h-10 lg:hidden w-auto" />
                        {/* Desktop: zone-adaptive logo on gradient (never hardcoded white — pale palettes).
                            Display visibility owned by this wrapper span — the Logo's two internal
                            imgs carry ONLY sizing classes so .logo-on-chrome-dark/-light (index.css)
                            has sole control of which mark renders (avoids a hidden/block cascade fight). */}
                        <span className="hidden lg:block">
                            <Logo variant="chrome" className="h-12 w-auto" />
                        </span>
                        {/* App name from `sm` up, not `md` — this bar carries no navigation
                            (the menu lives in the Sidebar), so the entire 640–1024px band is
                            empty space between the logo and the right rail.
                            `whitespace-nowrap` keeps it on one line in the tight 640–768px
                            part of that band; `min-w-0` on the wrapper stops it from ever
                            shoving the Personalize/avatar rail off-screen. */}
                        {APP_DISPLAY_NAME && <span className="hidden sm:block whitespace-nowrap tracking-widest text-sm md:text-base font-normal leading-relaxed text-(--text-primary) lg:text-(--chrome-from-text) lg:drop-shadow-sm">{APP_DISPLAY_NAME}</span>}
                    </NavLink>

                    {/* Version badge — normal on mobile/tablet, glass on desktop gradient.
                        Visibility owned by the wrapper span, not VersionBadge's className —
                        the component's own `inline-flex` base class fights a `hidden` passed
                        via className at equal specificity. Three spans, not two, because
                        `short` is a prop rather than a responsive class: compact stage label
                        ("β") in the narrow 640–768px band, full label from `md` up. */}
                    {showVersion && (
                        <>
                            <span className="hidden sm:inline-flex md:hidden">
                                <VersionBadge version={version} stage={stage} to={CHANGELOG_HREF} short />
                            </span>
                            <span className="hidden md:inline-flex lg:hidden">
                                <VersionBadge version={version} stage={stage} to={CHANGELOG_HREF} />
                            </span>
                            <span className="hidden lg:inline-flex">
                                <VersionBadge version={version} stage={stage} to={CHANGELOG_HREF} glass />
                            </span>
                        </>
                    )}
                </div>

                {/* ── Right: Personalize + Avatar profile dropdown ── */}
                <div className="flex items-center gap-2 shrink-0">
                    {/* Theme toggle — exempt from the server lock */}
                    <LocaleSwitcher tone="chrome" />
                    <ThemeToggle size="sm" tone="chrome" />
                    {/* Personalize button — white on desktop gradient */}
                    <Tooltip content={dict.sharedControls.personalize} placement="bottom" delay={200}>
                        <button
                            onClick={() => setPersonalizeOpen(true)}
                            aria-label={dict.sharedControls.personalize}
                            className={`p-2 border rounded-control
                                max-lg:border-transparent max-lg:text-grey-500 dark:max-lg:text-grey-400 max-lg:hover:text-(--text-accent) max-lg:hover:bg-(--nav-hover-bg) max-lg:hover:border-(--accent)/20
                                lg:text-(--chrome-to-text) lg:bg-(--chrome-to-glass-bg) lg:border-(--chrome-to-glass-border) lg:hover:bg-(--chrome-to-hover-bg) lg:hover:text-(--chrome-to-hover-text)
                                ${TRANSITION_COLORS}`}
                        >
                            <PaintBrushIcon className="w-4 h-4" />
                        </button>
                    </Tooltip>

                    {/* Profile avatar dropdown */}
                    {isAuth && (
                        <div ref={profileMenuRootRef} className="relative">
                            <button
                                {...profileMenuTriggerProps}
                                ref={profileMenuTriggerRef}
                                aria-label={userName ? formatText(dict.sharedControls.profileActionsForUser, { name: userName }) : dict.sharedControls.profileActions}
                                className={`rounded-full ${TRANSITION_SPRING} hover:ring-2 hover:ring-(--accent)/40 lg:hover:ring-(--chrome-to-ring) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/50 lg:focus-visible:ring-(--chrome-to-ring)`}
                            >
                                <Avatar name={userName} size="sm" bordered />
                            </button>

                            {profileMenuOpen && (
                                <div {...profileMenuPanelProps} className={`absolute right-0 z-50 mt-2 w-56 bg-(--bg-surface-2) rounded-surface shadow-2xl ring-1 ring-black/5 dark:ring-(--color-dark-muted)/20 focus:outline-none overflow-hidden ${ANIMATE_SCALE_IN}`}>
                                    {/* User info header */}
                                    <div role="presentation" className="px-4 py-3 border-b border-grey-100 dark:border-grey-800">
                                        <div className="flex items-center gap-3">
                                            <Avatar name={userName} size="sm" />
                                            <div className="min-w-0">
                                                <p className="text-sm font-aumovio-bold text-(--text-primary) truncate">{userName || dict.common.roleLabels.user}</p>
                                                <Badge variant={roleBadge} size="xs" pill>
                                                    {roleLabel}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Profile menu items */}
                                    <div role="group" className="py-2 px-1.5 space-y-1">
                                        {profileItems.map((item, i) => {
                                            if (item.divider) {
                                                return <div key={`divider-${i}`} role="separator" aria-orientation="horizontal" className="my-1 h-px bg-(--bg-surface-3) mx-2" />;
                                            }
                                            const Icon = item.icon;
                                            return (
                                                <button
                                                    key={item.id}
                                                    role="menuitem"
                                                    tabIndex={-1}
                                                    onClick={item.onClick}
                                                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-control text-sm font-aumovio ${TRANSITION_COLORS} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--accent)/60 ${item.danger ? "text-(--danger-foreground) hover:bg-danger-50 dark:hover:bg-danger-400/10" : "text-(--text-secondary) hover:bg-(--nav-hover-bg) hover:text-(--text-accent)"}`}
                                                >
                                                    {Icon && <Icon className="w-4 h-4 shrink-0" />}
                                                    {item.label}
                                                    {item.badge && (
                                                        <span className="ml-auto shrink-0">
                                                            <Badge variant={item.badge.variant} size="xs" pill>
                                                                {item.badge.label}
                                                            </Badge>
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </header>

            {/* Profile modal — portalled to body; lazy chunk, mounted only while open */}
            {profileOpen && <LazyProfileModal open onClose={closeProfile} user={user} />}

            {/* Personalize modal — portalled to body; lazy chunk, mounted only while open */}
            {personalizeOpen && <LazyPersonalizeModal open onClose={() => setPersonalizeOpen(false)} />}
        </>
    );
}
