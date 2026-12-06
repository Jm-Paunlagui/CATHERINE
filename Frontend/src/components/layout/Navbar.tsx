"use client";

/**
 * Navbar.tsx — Responsive top navigation bar (Aumovio Design System v3.0)
 *
 * CUSTOMISATION
 * ─────────────
 * Edit nav.config.tsx to change links, groups, and role assignments.
 * This file is the renderer only — no link or auth logic lives here.
 *
 * Layout: sticky top bar with centred desktop links + right-rail (theme toggle, avatar).
 * Mobile: slide-down drawer with grouped links and Account section.
 */

import { Bars3Icon, PaintBrushIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation } from "@/lib/navigation";
import type { LinkTarget } from "@/lib/navigation/types";

import { ANIMATE_SCALE_IN, ANIMATE_SLIDE_DOWN, BASE_COLOR_TEXT, DELAY_1, MAIN_FOREGROUND_COLOR_TEXT, MAIN_OVERLAY_COLOR_BG, MAIN_PULSE_COLOR_BG, SECONDARY_COLOR_TEXT, SUBTITLE_COLOR_TEXT, TITLE_COLOR_TEXT, TRANSITION_COLORS, TRANSITION_SNAP, TRANSITION_SPRING } from "@/assets/styles/pre-set-styles";

import { useVersion } from "@/contexts/version/VersionContext";
import { LazyPersonalizeModal, LazyProfileModal } from "@/components/layout/lazyModals";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import Logo from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LocaleSwitcher } from "@/components/ui/LocaleSwitcher";
import { VersionBadge } from "@/components/ui/VersionBadge";
import { useAccessibleMenu } from "@/components/ui/useAccessibleMenu";
import { canSeeVersion } from "@/components/layout/config/nav.config";
import { useNav } from "@/components/layout/config/useNav";
import { useDictionary } from "@/i18n/LocaleProvider";
import { formatText } from "@/i18n/format";
import type { NavGroupConfig } from "@/i18n/nav";

const APP_DISPLAY_NAME = process.env.NEXT_PUBLIC_APP_NAME || null;

// ── Role helpers ──────────────────────────────────────────────────────────────
function resolveRoleBadgeVariant(role: string | null | undefined): "purple" | "orange" | "grey" {
    if (role === "SUPER_ADMIN") return "purple";
    if (role === "ADMIN") return "orange";
    return "grey";
}

// ── NavItem — flat link pill ──────────────────────────────────────────────────
/** One entry of the flat link bar (or the loading placeholder). */
interface NavBarLink {
    name: string;
    href: LinkTarget;
    isLoading?: boolean;
    current?: boolean;
}

function NavItem({ item }: { item: NavBarLink }) {
    return (
        // The NavLink (the <a>) is the focusable element, so the focus ring must
        // live here — putting styling only on an inner <div> leaves the browser's
        // default outline on the anchor, which lingers as a box after a mouse
        // click. `focus:outline-none` kills that; `focus-visible:ring-*` restores
        // a proper ring for keyboard users only. Padding/rounding also move here
        // so the ring hugs the pill, matching the profile button's pattern.
        <NavLink
            to={item.href}
            className={`
                block px-3 py-2 rounded-control text-sm font-aumovio ${TRANSITION_COLORS} cursor-pointer
                focus:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/50
                ${item.current ? `${MAIN_FOREGROUND_COLOR_TEXT} bg-(--nav-active-bg) border border-(--nav-active-border)/25 shadow` : `${TITLE_COLOR_TEXT} hover:bg-(--nav-hover-bg) hover:text-(--nav-active-text)`}
            `}
        >
            {item.name}
        </NavLink>
    );
}

// ── DropdownGroup — hover mega-menu ───────────────────────────────────────────
// Computes its own active state from the current pathname so the hook can stay
// data-only and the renderer decides what "active" means.
function DropdownGroup({ group, isLoading }: { group: NavGroupConfig; isLoading: boolean }) {
    const { pathname } = useLocation();
    const isActive = group.items.some((item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")));

    return (
        <div className="relative group">
            <div
                className={`
                    ${isLoading ? `${SECONDARY_COLOR_TEXT} animate-pulse ${MAIN_PULSE_COLOR_BG} cursor-default` : isActive ? `${MAIN_FOREGROUND_COLOR_TEXT} bg-(--nav-active-bg) border border-(--nav-active-border)/25 shadow` : `${TITLE_COLOR_TEXT} hover:bg-(--nav-hover-bg) hover:text-(--nav-active-text)`}
                    px-3 py-2 rounded-control text-sm font-aumovio ${TRANSITION_COLORS} cursor-pointer
                `}
            >
                {isLoading ? <span className={`w-20 bg-(--accent-subtle) rounded animate-pulse text-transparent ${DELAY_1}`}>{group.label}</span> : group.label}
            </div>

            {group.items.length > 0 && (
                // Outer wrapper is the full hover target. `pt-2` is a transparent
                // bridge spanning the visual gap so the cursor never leaves the
                // `group` while travelling from the trigger down to the menu card —
                // this is what stops the dropdown vanishing mid-navigation.
                <div
                    className={`
                        absolute z-10 invisible top-full pt-2 ${TRANSITION_SNAP}
                        origin-top transform -translate-x-1/2 left-1/2 w-80
                        opacity-0 translate-y-1
                        group-hover:opacity-100 group-hover:visible group-hover:translate-y-0
                    `}
                >
                    <div
                        className="
                            py-4 bg-(--bg-surface-2) rounded-surface shadow-2xl
                            ring-1 ring-black/5 dark:ring-(--color-dark-muted)/20
                        "
                    >
                        <div className="px-4">
                            <p className="mb-3 text-[10px] font-aumovio-bold uppercase tracking-widest text-grey-400">{group.label}</p>
                            <div className="space-y-1">
                                {group.items.map((item) => {
                                    const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
                                    return (
                                        <NavLink key={item.name} to={item.href} className="block rounded-control focus:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/50">
                                            <div
                                                className={`
                                                    flex items-center justify-between p-3 rounded-control
                                                    ${TRANSITION_COLORS}
                                                    hover:bg-(--nav-hover-bg)
                                                    ${active ? "text-(--nav-active-text) font-aumovio-bold" : "text-grey-700 dark:text-grey-300 hover:text-(--nav-active-text)"}
                                                `}
                                            >
                                                <div>
                                                    <p className="text-sm font-aumovio">{item.name}</p>
                                                    {item.description && <p className="text-xs text-grey-400 mt-1">{item.description}</p>}
                                                </div>
                                                <span className="text-grey-300 dark:text-grey-600 text-sm">→</span>
                                            </div>
                                        </NavLink>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Main Navbar ───────────────────────────────────────────────────────────────
export default function Navbar() {
    const dict = useDictionary();
    const { user, isLoading, navGroups, profileItems, authFlatLinks, publicLinks, profileOpen, closeProfile } = useNav();
    const { version, stage } = useVersion();
    const [personalizeOpen, setPersonalizeOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
    const { open: profileMenuOpen, rootRef: profileMenuRootRef, triggerRef: profileMenuTriggerRef, triggerProps: profileMenuTriggerProps, panelProps: profileMenuPanelProps } = useAccessibleMenu(dict.sharedControls.profileActions);
    const [isScrolled, setIsScrolled] = useState(false);
    const { pathname } = useLocation();

    // Scroll shadow: listen on both the app scrollport and the window (top mode scrolls the window).
    useEffect(() => {
        const scroller = document.getElementById("app-main-scroll");
        const onScroll = () => setIsScrolled((scroller?.scrollTop ?? 0) > 10 || window.scrollY > 10);
        scroller?.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
        return () => {
            scroller?.removeEventListener("scroll", onScroll);
            window.removeEventListener("scroll", onScroll);
        };
    }, []);

    useEffect(() => {
        if (!mobileMenuOpen) return;
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setMobileMenuOpen(false);
            mobileMenuButtonRef.current?.focus();
        };
        document.addEventListener("keydown", handleEscape);
        return () => document.removeEventListener("keydown", handleEscape);
    }, [mobileMenuOpen]);

    // Active check by full path, not first segment. Links that share a prefix
    // (e.g. /about/getting-started and /about/help) both have "about" as their
    // depth-1 segment, so a segment match lit them up together. Match the whole
    // href instead: exact, or a prefix followed by "/" so /about/help does not
    // also match /about/helpdesk. Same rule DropdownGroup already uses.
    const isActive = useCallback((href: string) => pathname === href || (href !== "/" && pathname.startsWith(href + "/")), [pathname]);

    // Derived user display values
    const userName = user ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() : "";
    const userRole = user?.role ?? null;
    const userDivision = typeof user?.segmentDesc === "string" ? user.segmentDesc : "";
    const roleLabel = userRole === "SUPER_ADMIN" ? dict.common.roleLabels.superAdmin : userRole === "ADMIN" ? dict.common.roleLabels.admin : dict.common.roleLabels.user;
    const roleBadge = resolveRoleBadgeVariant(userRole);

    // Flat link bar: loading skeleton | authenticated flat links | public links
    const navigationLinks = useMemo((): NavBarLink[] => {
        if (isLoading) return [{ name: dict.common.loading, href: "#", isLoading: true }];
        if (user) return authFlatLinks.map((item) => ({ ...item, current: isActive(item.href) }));
        return publicLinks.map((item) => ({ ...item, current: isActive(item.href) }));
    }, [isLoading, user, authFlatLinks, publicLinks, isActive, dict.common.loading]);

    return (
        <>
            <nav
                aria-label={dict.sharedControls.primaryNavigation}
                className={`
                sticky top-0 z-50 w-full font-aumovio
                ${MAIN_OVERLAY_COLOR_BG}
                border-b border-(--border-elevation)
                ${isScrolled ? "shadow-lg shadow-black/10" : ""}
            `}
            >
                {mobileMenuOpen && <div aria-hidden="true" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-40 lg:hidden bg-black/10" />}

                <div className="relative">
                    <div className="relative flex items-center justify-between h-16 px-4">
                        {/* Logo + version badge */}
                        <div className="flex items-center gap-3 min-w-0">
                            <NavLink to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2">
                                <Logo className="h-8 md:h-10 lg:h-12 w-auto" />
                                {/* App name from `sm` up, not `md` — the centred link bar
                                            only appears at `lg`, so the whole 640–1024px band is
                                            empty space between the logo and the right rail.
                                            `whitespace-nowrap` keeps it on one line in the tight
                                            640–768px part of that band; `min-w-0` on the wrapper
                                            stops it from ever shoving the right rail off-screen. */}
                                {APP_DISPLAY_NAME && <span className={`hidden sm:block whitespace-nowrap tracking-widest text-sm md:text-base ${BASE_COLOR_TEXT}`}>{APP_DISPLAY_NAME}</span>}
                            </NavLink>
                            {/* Version + release-stage badge → links to Version History.
                                        Visibility owned by the wrapper span — VersionBadge's own
                                        `inline-flex` base class fights a `hidden` passed via className.
                                        Two spans because `short` is a prop, not a responsive class:
                                        compact stage label ("β") in the narrow 640–768px band, full
                                        label ("Beta") from `md` up where there is room. */}
                            {canSeeVersion(userRole) && (
                                <>
                                    <span className="hidden sm:inline-flex md:hidden">
                                        <VersionBadge version={version} stage={stage} to="/about/changelog" short />
                                    </span>
                                    <span className="hidden md:inline-flex">
                                        <VersionBadge version={version} stage={stage} to="/about/changelog" />
                                    </span>
                                </>
                            )}
                        </div>

                        {/* Desktop centred link bar */}
                        <div className="justify-center flex-1 hidden lg:flex">
                            <div className="flex items-center gap-1">
                                {navigationLinks.map((item, i) =>
                                    item.isLoading ? (
                                        <div key={`loading-${i}`} className={`${SECONDARY_COLOR_TEXT} animate-pulse ${MAIN_PULSE_COLOR_BG} px-3 py-2 rounded-control text-sm`}>
                                            <span className={`inline-block w-20 bg-(--accent-subtle) rounded animate-pulse text-transparent ${DELAY_1}`}>{dict.common.loading}</span>
                                        </div>
                                    ) : (
                                        <NavItem key={item.name} item={item} />
                                    ),
                                )}

                                {/* Role-based mega-menu groups */}
                                {navGroups.map((group) => (
                                    <DropdownGroup key={group.label} group={group} isLoading={isLoading} />
                                ))}
                            </div>
                        </div>

                        {/* Right rail: Personalize + Avatar + Burger */}
                        <div className="flex items-center gap-2">
                            <LocaleSwitcher tone="nav" />
                            <ThemeToggle size="sm" tone="nav" />
                            <button onClick={() => setPersonalizeOpen(true)} aria-label={dict.sharedControls.personalize} title={dict.sharedControls.personalize} className={`p-2 border border-transparent rounded-control text-grey-500 dark:text-grey-400 hover:text-(--nav-active-text) hover:bg-(--nav-hover-bg) hover:border-(--accent)/20 ${TRANSITION_COLORS}`}>
                                <PaintBrushIcon className="w-4 h-4" />
                            </button>

                            {/* Profile dropdown (desktop) */}
                            {(user || isLoading) && (
                                <div ref={profileMenuRootRef} className="relative hidden md:block">
                                    <button
                                        {...profileMenuTriggerProps}
                                        ref={profileMenuTriggerRef}
                                        aria-label={userName ? formatText(dict.sharedControls.profileActionsForUser, { name: userName }) : dict.sharedControls.profileActions}
                                        disabled={isLoading}
                                        className={`
                                                focus-visible:outline-none
                                                focus-visible:ring-2 focus-visible:ring-(--accent)/50
                                                rounded-full ${TRANSITION_SPRING}
                                                hover:ring-2 hover:ring-(--accent)/40
                                            `}
                                    >
                                        {isLoading ? <div className="w-9 h-9 rounded-full bg-(--accent-subtle) animate-pulse" /> : <Avatar name={userName} size="sm" bordered />}
                                    </button>

                                    {profileMenuOpen && (
                                        <div
                                            {...profileMenuPanelProps}
                                            className={`
                                                    absolute right-0 z-50 mt-2 w-56
                                                    bg-(--bg-surface-2)
                                                    rounded-surface shadow-2xl
                                                    ring-1 ring-black/5 dark:ring-(--color-dark-muted)/20
                                                    focus:outline-none overflow-hidden
                                                    ${ANIMATE_SCALE_IN}
                                                `}
                                        >
                                            {/* USER info header */}
                                            <div role="presentation" className="px-4 py-3 border-b border-grey-100 dark:border-grey-800">
                                                <div className="flex items-center gap-3">
                                                    <Avatar name={userName} size="sm" />
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-aumovio-bold text-black/85 dark:text-(--color-dark-text) truncate">{userName}</p>
                                                        {userDivision && <p className="text-xs text-grey-400 dark:text-grey-500 truncate">{userDivision}</p>}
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
                                                            className={`
                                                                        w-full flex items-center gap-3
                                                                        px-3 py-2 rounded-control text-sm font-aumovio
                                                                        ${TRANSITION_COLORS}
                                                                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--accent)/60
                                                                        ${item.danger ? "text-(--danger-foreground) hover:bg-danger-50 dark:hover:bg-danger-400/10" : "text-grey-700 dark:text-grey-300 hover:bg-(--nav-hover-bg) hover:text-(--nav-active-text)"}
                                                                    `}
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

                            {/* Mobile burger */}
                            <button
                                ref={mobileMenuButtonRef}
                                type="button"
                                aria-label={mobileMenuOpen ? dict.sharedControls.closeMainMenu : dict.sharedControls.openMainMenu}
                                aria-expanded={mobileMenuOpen}
                                aria-controls="mobile-navigation"
                                onClick={() => setMobileMenuOpen((open) => !open)}
                                className={`
                                        lg:hidden inline-flex items-center justify-center p-2
                                        rounded-control ${TRANSITION_SPRING}
                                        text-grey-600 dark:text-grey-300
                                        hover:bg-(--nav-hover-bg)
                                        hover:text-(--nav-active-text)
                                    `}
                            >
                                <span className="sr-only">{mobileMenuOpen ? dict.sharedControls.closeMainMenu : dict.sharedControls.openMainMenu}</span>
                                {mobileMenuOpen ? <XMarkIcon aria-hidden="true" className="w-5 h-5" /> : <Bars3Icon aria-hidden="true" className="w-5 h-5" />}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile drawer */}
                <div id="mobile-navigation" hidden={!mobileMenuOpen} aria-hidden={!mobileMenuOpen} className={`absolute left-0 right-0 z-50 lg:hidden top-full ${mobileMenuOpen ? ANIMATE_SLIDE_DOWN : ""}`}>
                    {mobileMenuOpen && (
                        <div
                            className={`
                                mx-2 mb-2 px-2 pt-4 pb-4 space-y-1
                                overflow-auto rounded-surface shadow-2xl
                                max-h-[90vh] hide-scrollbar
                                ${MAIN_OVERLAY_COLOR_BG}
                                border border-grey-100 dark:border-grey-800
                            `}
                        >
                            {/* Mobile user card */}
                            {user && (
                                <div className="flex items-center gap-3 px-3 py-3 mb-2 rounded-control-lg bg-(--accent-subtle) border border-(--border-subtle)">
                                    <Avatar name={userName} size="sm" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-aumovio-bold text-black/85 dark:text-(--color-dark-text) truncate">{userName}</p>
                                        {userDivision && <p className="text-xs text-grey-400 dark:text-grey-500 truncate">{userDivision}</p>}
                                        <Badge variant={roleBadge} size="xs" pill>
                                            {roleLabel}
                                        </Badge>
                                    </div>
                                </div>
                            )}

                            {/* Flat navigation links */}
                            {navigationLinks.map((item, i) => (
                                <NavLink key={item.name || `mobile-${i}`} to={item.isLoading ? "#" : item.href} onClick={item.isLoading ? (e) => e.preventDefault() : () => setMobileMenuOpen(false)} className="block rounded-control-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/50">
                                    <div
                                        className={`
                                            px-3 py-2 rounded-control-lg text-sm font-aumovio
                                            ${TRANSITION_COLORS} block
                                            ${item.isLoading ? `${SECONDARY_COLOR_TEXT} animate-pulse bg-(--accent-subtle) cursor-default` : item.current ? `${MAIN_FOREGROUND_COLOR_TEXT} bg-(--nav-active-bg) border border-(--nav-active-border)/25` : `${TITLE_COLOR_TEXT} hover:bg-(--nav-hover-bg) hover:text-(--nav-active-text)`}
                                        `}
                                    >
                                        {item.isLoading ? <span className="w-20 bg-(--accent-subtle) rounded animate-pulse text-transparent">…</span> : item.name}
                                    </div>
                                </NavLink>
                            ))}

                            {/* Mobile group links (flat) */}
                            {navGroups.map((group) => (
                                <div key={group.label} className="pt-3 border-t border-grey-100 dark:border-grey-800">
                                    <p className="px-3 pb-1 text-[10px] font-aumovio-bold uppercase tracking-widest text-grey-400">{group.label}</p>
                                    {group.items.map((item) => {
                                        const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
                                        return (
                                            <NavLink key={item.name} to={item.href} onClick={() => setMobileMenuOpen(false)} className="block rounded-control-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)/50">
                                                <div
                                                    className={`
                                                            px-3 py-2 rounded-control-lg text-sm font-aumovio
                                                            transition-all duration-(--duration-fast) block
                                                            ${active ? `${MAIN_FOREGROUND_COLOR_TEXT} bg-(--nav-active-bg)` : `${SUBTITLE_COLOR_TEXT} hover:bg-(--nav-hover-bg) hover:text-(--nav-active-text)`}
                                                        `}
                                                >
                                                    {item.name}
                                                </div>
                                            </NavLink>
                                        );
                                    })}
                                </div>
                            ))}

                            {/* Mobile Account section */}
                            {user && profileItems.filter((i) => !i.divider).length > 0 && (
                                <div className="pt-3 border-t border-grey-100 dark:border-grey-800">
                                    <p className="px-3 pb-1 text-[10px] font-aumovio-bold uppercase tracking-widest text-grey-400">{dict.sharedControls.account}</p>
                                    {profileItems
                                        .filter((item) => !item.divider)
                                        .map((item) => {
                                            const Icon = item.icon;
                                            return (
                                                <button
                                                    key={item.id}
                                                    onClick={() => {
                                                        setMobileMenuOpen(false);
                                                        item.onClick?.();
                                                    }}
                                                    className={`
                                                        w-full flex items-center gap-3
                                                        px-3 py-2 rounded-control-lg text-sm font-aumovio
                                                        transition-colors duration-(--duration-fast) text-left
                                                        ${item.danger ? "text-(--danger-foreground) hover:bg-danger-50 dark:hover:bg-danger-400/10" : `${SUBTITLE_COLOR_TEXT} hover:bg-(--nav-hover-bg) hover:text-(--nav-active-text)`}
                                                    `}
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
                            )}

                            {/* Mobile personalize */}
                            <div className="pt-3 border-t border-grey-100 dark:border-grey-800">
                                <button
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        setPersonalizeOpen(true);
                                    }}
                                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-control-lg text-sm font-aumovio text-left ${TRANSITION_COLORS} text-grey-600 dark:text-grey-400 hover:bg-(--nav-hover-bg) hover:text-(--nav-active-text)`}
                                >
                                    <PaintBrushIcon className="w-4 h-4 shrink-0" />
                                    {dict.sharedControls.personalize}
                                </button>
                            </div>

                            {/* Mobile version + release-stage badge → Version History.
                                    Gated: ADMIN / SUPER_ADMIN only (see canSeeVersion). */}
                            {canSeeVersion(userRole) && (
                                <div onClick={() => setMobileMenuOpen(false)} className="pt-3 mt-1 border-t border-grey-100 dark:border-grey-800 flex justify-center">
                                    <VersionBadge version={version} stage={stage} to="/about/changelog" />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </nav>

            {/* Profile modal — portalled to body; lazy chunk, mounted only while open */}
            {profileOpen && <LazyProfileModal open onClose={closeProfile} user={user} />}

            {/* Personalize modal — portalled to body; lazy chunk, mounted only while open */}
            {personalizeOpen && <LazyPersonalizeModal open onClose={() => setPersonalizeOpen(false)} />}
        </>
    );
}
