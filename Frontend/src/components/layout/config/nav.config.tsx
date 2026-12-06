/**
 * nav.config.tsx — Single source of truth for all navigation.
 *
 * To configure this for a new project:
 *   1. Update PUBLIC_LINKS with unauthenticated routes.
 *   2. Update AUTH_FLAT_LINKS with top-level authenticated routes (e.g. Dashboard).
 *   3. Update NAV_GROUPS per role with feature routes.
 *      • color        → sidebar group accent  (orange|purple|blue|turquoise|yellow|success|danger|warn|grey)
 *                     Palette-responsive: orange, purple, blue, turquoise, yellow
 *                     Semantic (fixed):   success, danger, warn, grey
 *      • icon         → JSX element           (shown in Sidebar; ignored by Navbar)
 *      • description  → subtitle string       (shown in Navbar dropdown; ignored by Sidebar)
 *
 * Both Navbar and Sidebar import from here — change once, both update.
 *
 * Icon library: Lucide (react-icons/lu) — single thin, rounded outline set for a
 * consistent look. SIZE + STROKE keep every glyph visually uniform; never mix in
 * filled sets (react-icons/md, react-icons/fa) here or the sidebar looks uneven.
 *
 * NOTE: This is the TEMPLATE information architecture. Every href below resolves
 * to a page in the Next.js route tree (src/app/[lang]/**\/page.tsx). Keep it that way — a nav entry with no route is
 * a broken link in a boilerplate whose whole job is to be copied cleanly.
 */

import type { IconType } from "react-icons";
import type { NavGroupConfig, NavLinkConfig } from "@/i18n/nav";
import type { Role } from "@/types/auth";
import { LuBookOpen, LuCircleHelp, LuDatabaseBackup, LuHistory, LuHouse, LuLogIn, LuNetwork, LuScrollText, LuServerCog, LuShieldCheck, LuUserCog } from "react-icons/lu";

const SIZE = 18;
const STROKE = 1.75;

// Single factory so every icon shares size + stroke — guarantees a uniform set.
const icon = (Glyph: IconType) => <Glyph size={SIZE} strokeWidth={STROKE} />;

// ── Unauthenticated flat links ────────────────────────────────────────────────
export const PUBLIC_LINKS: NavLinkConfig[] = [
    { name: "Home", href: "/home", icon: icon(LuHouse) },
    { name: "Help Center", href: "/about/help", icon: icon(LuCircleHelp) },
    { name: "Sign In", href: "/auth", icon: icon(LuLogIn) },
];

// ── Authenticated flat links (shown above groups in both layouts) ──────────────
// None in this template: every signed-in destination lives in a group. Add your own here.
export const AUTH_FLAT_LINKS: NavLinkConfig[] = [];

// ── Version-disclosure policy ─────────────────────────────────────────────────
// Single source of truth for who may SEE the app version in the chrome
// (nav item + VersionBadge). Cybersecurity (CWE-200 Information Exposure — a
// visible version string helps an attacker match known CVEs) asks for it hidden
// from non-admins. The /about/changelog route stays public
// and link-reachable regardless — this only controls surfaced visibility.
const VERSION_VISIBLE_ROLES: ReadonlySet<string> = new Set<Role>(["ADMIN", "SUPER_ADMIN"]);

/**
 * Whether the given role may see the version badge / Version History nav entry.
 * @param {Role|null} [role] - The authenticated user's role string (e.g. "ADMIN").
 * @returns {boolean} True for ADMIN / SUPER_ADMIN, false for everyone else and anon.
 * @example canSeeVersion("USER") // false
 * @example canSeeVersion("ADMIN") // true
 */
export function canSeeVersion(role: Role | null | undefined): boolean {
    return role != null && VERSION_VISIBLE_ROLES.has(role);
}

// ── System group ──────────────────────────────────────────────────────────────
// Operational tooling. SUPER_ADMIN only (matches the ProtectedRoute gate in src/app/[lang]/(super-admin)/layout.tsx).
// Version History is public, so ADMIN gets a System group holding just that entry.
const VERSION_HISTORY_ITEM: NavLinkConfig = { name: "Version History", href: "/about/changelog", icon: icon(LuHistory), description: "What's changed in each release" };

const SYSTEM_GROUP: NavGroupConfig = {
    label: "System",
    color: "purple",
    items: [
        { name: "Admin Management", href: "/system/admin-management", icon: icon(LuUserCog), description: "Provision administrator accounts and assign their roles" },
        { name: "Logging and Observability", href: "/system/logging-and-observability", icon: icon(LuScrollText), description: "Four Golden Signals, deep trace inspection, and log retention" },
        { name: "Data Integrity", href: "/system/data-integrity", icon: icon(LuShieldCheck), description: "Per-table HMAC tamper monitoring with live change streams" },
        { name: "Data Management", href: "/system/data-purge", icon: icon(LuDatabaseBackup), description: "Scheduled backups, backup-gated purge, and archive restore" },
        VERSION_HISTORY_ITEM,
    ],
};

const SYSTEM_GROUP_ADMIN: NavGroupConfig = { ...SYSTEM_GROUP, items: [VERSION_HISTORY_ITEM] };

// ── Support group ─────────────────────────────────────────────────────────────
const SUPPORT_GROUP: NavGroupConfig = {
    label: "Support",
    color: "grey",
    items: [
        { name: "Help Center", href: "/about/help", icon: icon(LuCircleHelp), description: "Searchable answers about accounts, sessions, logging, and more" },
    ],
};

// Omission from other roles is discoverability only; the API gates are requireAdminAccess (/dev-docs) and requireSuperAdmin (/architecture).
const DEV_DOCS_ITEM: NavLinkConfig = { name: "Dev Docs", href: "/support/dev-docs", icon: icon(LuBookOpen), description: "Internal architecture reference" };
const SUPPORT_GROUP_ADMIN: NavGroupConfig = { ...SUPPORT_GROUP, items: [...SUPPORT_GROUP.items, DEV_DOCS_ITEM] };
const SUPPORT_GROUP_SUPER_ADMIN: NavGroupConfig = {
    ...SUPPORT_GROUP,
    items: [...SUPPORT_GROUP.items, DEV_DOCS_ITEM, { name: "Architecture", href: "/support/architecture", icon: icon(LuNetwork), description: "Interactive system map and request flows" }, { name: "Runtime", href: "/support/runtime", icon: icon(LuServerCog), description: "Scheduling, backup, resilience and shutdown — as the server simulation runs them" }],
};

// ── Role-based nav groups ─────────────────────────────────────────────────────
// Add or remove roles here to match your backend's role strings.
export const NAV_GROUPS: Readonly<Record<Role, NavGroupConfig[]>> = {
    USER: [SUPPORT_GROUP],

    ADMIN: [SYSTEM_GROUP_ADMIN, SUPPORT_GROUP_ADMIN],

    SUPER_ADMIN: [SYSTEM_GROUP, SUPPORT_GROUP_SUPER_ADMIN],
};
