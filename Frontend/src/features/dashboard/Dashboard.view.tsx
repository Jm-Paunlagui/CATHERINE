"use client";

/**
 * Dashboard.view.tsx — Authenticated landing page.
 *
 * Shows a personalised greeting and role-based feature shortcuts. Nav-derived
 * shortcuts come from the SAME single source of truth as the sidebar/navbar
 * (`nav.config.tsx` → NAV_GROUPS), so the dashboard can never drift out of sync
 * with the navigation a role actually has.
 *
 * A "Change Password" card (in-app /auth/change-password flow) is appended for
 * every role. Cards may also point at an external URL (`href` + `external`),
 * opened in a new tab with noopener.
 *
 * No placeholder "—" values — every card is a real, reachable destination.
 */

import { faArrowUpRightFromSquare, faRightFromBracket, faUserLock } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import type { ReactNode } from "react";
import { useNavigate } from "@/lib/navigation";
import type { AppPath } from "@/lib/navigation/types";
import { ANIMATE_ENTER_UP, ANIMATE_FADE_IN_UP, ANIM_DELAY_0, ANIM_DELAY_100, ANIM_DELAY_200, BASE_COLOR_BG, BASE_COLOR_TEXT, GRADIENT_COLOR_TEXT, HOVER_LIFT, ICON_TILE_TONE, STANDARD_BORDER, TITLE_COLOR_TEXT, TRANSITION_SPRING, staggerDelay } from "@/assets/styles/pre-set-styles";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import { NAV_GROUPS } from "@/components/layout/config/nav.config";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDashboard } from "@/features/dashboard/dashboard.hook";
import type { DashboardText } from "@/features/dashboard/i18n/en-US";
import type { Role } from "@/types/auth";
import { useDictionary } from "@/i18n/LocaleProvider";
import { translateGroup } from "@/i18n/nav";

// Map nav-group accent colours → dashboard card icon colour + tint, keeping the
// dashboard palette aligned with the sidebar group accents (60/30/10 rule).
// Tones come from the shared ICON_TILE_TONE (pre-set-styles): palette-adaptive
// families use the contrast-safe --*-foreground / --accent-icon tokens and the
// semantic families (never palette-shifted) use --success-icon / --warn-icon /
// --danger-icon, all >= 3:1 on their own tint in both themes (WCAG 1.4.11).
const toGroup = (t: { readonly icon: string; readonly badge: string }): { color: string; bg: string } => ({ color: t.icon, bg: t.badge });
const GROUP_COLOR = {
    orange: toGroup(ICON_TILE_TONE.orange),
    purple: toGroup(ICON_TILE_TONE.purple),
    blue: toGroup(ICON_TILE_TONE.blue),
    turquoise: toGroup(ICON_TILE_TONE.turquoise),
    yellow: toGroup(ICON_TILE_TONE.yellow),
    success: toGroup(ICON_TILE_TONE.success),
    danger: toGroup(ICON_TILE_TONE.danger),
    warn: toGroup(ICON_TILE_TONE.warn),
    grey: toGroup(ICON_TILE_TONE.grey),
};
const DEFAULT_GROUP_COLOR = GROUP_COLOR.grey;

/** Icon colour + tint classes for a dashboard card. */
interface GroupPalette {
    color: string;
    bg: string;
}

/** One dashboard shortcut card. `href` + `external` opens a new tab; `path` is SPA navigation. */
interface ShortcutCardData extends GroupPalette {
    icon: ReactNode | IconDefinition | null;
    label: string;
    desc: string;
    path?: AppPath;
    href?: string;
    external?: boolean;
}

/** Nav item fields the dashboard reads. */
interface NavItemLike {
    name: string;
    href: AppPath;
    description?: string;
    icon?: ReactNode;
}

/** Narrow an icon slot to a FontAwesome icon definition. */
function isFontAwesomeIcon(icon: ShortcutCardData["icon"]): icon is IconDefinition {
    return typeof icon === "object" && icon !== null && "iconName" in icon;
}

/**
 * Convert a nav-config item into a dashboard card descriptor.
 * @param it - Nav item.
 * @param groupColor - Nav group accent key (e.g. "orange").
 * @returns Card descriptor.
 */
function navItemToCard(it: NavItemLike, groupColor: string | undefined, defaultDescription: string): ShortcutCardData {
    const palette = (GROUP_COLOR as Record<string, GroupPalette | undefined>)[groupColor ?? ""] ?? DEFAULT_GROUP_COLOR;
    return {
        icon: it.icon ?? null,
        label: it.name,
        desc: it.description || defaultDescription,
        path: it.href,
        ...palette,
    };
}

/**
 * Build the ordered list of dashboard cards for a role.
 *
 * O(g·i) time, g = nav groups, i = items/group — bounded (< 40 total), runs once
 * per render on a tiny fixed dataset. O(n) space for the result array.
 *
 * @param role - Authenticated user's role string (e.g. "ADMIN"); "" when unknown.
 * @returns Card descriptors. `href`+`external` = new tab; `path` = SPA nav.
 * @example buildShortcuts("USER") // Reference + Support nav items, then Change Password
 */
function buildShortcuts(role: string, text: DashboardText, navDictionary: ReturnType<typeof useDictionary>): ShortcutCardData[] {
    const cards: ShortcutCardData[] = [];
    const seen = new Set<string>();

    for (const untranslatedGroup of NAV_GROUPS[role as Role] ?? []) {
        const group = translateGroup(untranslatedGroup, navDictionary);
        for (const it of group.items) {
            if (seen.has(it.href)) continue;
            seen.add(it.href);
            cards.push(navItemToCard(it, group.color, text.shortcut.defaultDescription));
        }
    }

    if (role) {
        cards.push({
            icon: faUserLock,
            label: text.shortcut.changePassword,
            desc: text.shortcut.changePasswordDescription,
            path: "/auth/change-password",
            ...GROUP_COLOR.purple,
        });
    }

    return cards;
}

function ShortcutCard({ item, index }: { item: ShortcutCardData; index: number }) {
    const navigate = useNavigate();

    const handleActivate = () => {
        if (item.external && item.href) {
            // CWE-1022: reverse-tabnabbing guard — noopener,noreferrer on new tab.
            window.open(item.href, "_blank", "noopener,noreferrer");
            return;
        }
        if (item.path) navigate(item.path);
    };

    // Nav items carry a Lucide element (already sized); recovery/help cards carry
    // a FontAwesome icon definition. Render whichever is present.
    const faIcon = isFontAwesomeIcon(item.icon) ? item.icon : null;

    return (
        <button type="button" onClick={handleActivate} className={`text-left w-full p-5 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER} ${TRANSITION_SPRING} ${HOVER_LIFT} ${ANIMATE_ENTER_UP} ${staggerDelay(index)} flex items-start gap-4 focus:outline-none focus:ring-2 focus:ring-orange-400/40`}>
            <div className={`shrink-0 w-11 h-11 rounded-xl ${item.bg} flex items-center justify-center ${item.color}`}>{faIcon ? <FontAwesomeIcon icon={faIcon} className="text-lg" /> : item.icon ? <span className="text-lg">{item.icon as ReactNode}</span> : null}</div>
            <div className="min-w-0">
                <p className={`font-semibold text-sm flex items-center gap-1.5 ${TITLE_COLOR_TEXT}`}>
                    {item.label}
                    {item.external && <FontAwesomeIcon icon={faArrowUpRightFromSquare} className={`text-[10px] ${BASE_COLOR_TEXT} opacity-50`} />}
                </p>
                <p className={`text-xs mt-1 ${BASE_COLOR_TEXT} opacity-70 line-clamp-2`}>{item.desc}</p>
            </div>
        </button>
    );
}

function DashboardContent({ text }: { text: DashboardText }) {
    const { user, loading } = useDashboard();
    const navigate = useNavigate();
    const dict = useDictionary();

    const role = user?.role ?? "";
    const firstName = user?.firstName ?? "";
    const lastName = user?.lastName ?? "";
    const fullName = [firstName, lastName].filter(Boolean).join(" ");

    const shortcuts = buildShortcuts(role, text, dict);

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
                <div className="space-y-3">
                    <Skeleton className="h-9 w-64 rounded-lg" />
                    <Skeleton className="h-4 w-48 rounded-lg" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 rounded-2xl" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 py-10 font-aumovio space-y-8">
            {/* Greeting */}
            <div className={`${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_0}`}>
                <h1 className={`text-3xl font-extrabold ${TITLE_COLOR_TEXT}`}>
                    {fullName ? <>{text.greetingLead}<span className={GRADIENT_COLOR_TEXT}>{fullName}</span></> : text.greetingFallback}
                </h1>
                <p className={`mt-1 text-sm ${BASE_COLOR_TEXT} opacity-75`}>{text.roleLabels[role as Role] ?? role} · {text.productLine}</p>
            </div>

            {/* Quick-access shortcuts */}
            <div className={`${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_100}`}>
                <h2 className={`text-base font-semibold mb-4 ${TITLE_COLOR_TEXT}`}>{text.quickAccess}</h2>
                {shortcuts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {shortcuts.map((item, i) => (
                            <ShortcutCard key={item.path ?? item.href ?? item.label} item={item} index={i} />
                        ))}
                    </div>
                ) : (
                    <div className={`text-center py-12 rounded-2xl ${BASE_COLOR_BG} ${STANDARD_BORDER}`}>
                        <p className={`${BASE_COLOR_TEXT} opacity-60`}>{text.noFeatures}</p>
                    </div>
                )}
            </div>

            {/* Sign-out shortcut */}
            <div className={`flex justify-end ${ANIMATE_FADE_IN_UP} ${ANIM_DELAY_200}`}>
                <button onClick={() => navigate("/user/logout")} className={`flex items-center gap-2 text-sm ${BASE_COLOR_TEXT} opacity-50 hover:opacity-100 ${TRANSITION_SPRING}`}>
                    <FontAwesomeIcon icon={faRightFromBracket} />
                    {dict.common.signOut}
                </button>
            </div>
        </div>
    );
}

export default function Dashboard({ text }: { text: DashboardText }) {
    return (
        <ErrorBoundary>
            <DashboardContent text={text} />
        </ErrorBoundary>
    );
}
