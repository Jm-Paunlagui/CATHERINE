/**
 * ProfileModal — Simple "Your Profile" modal with a LinkedIn-style header
 * banner and a large initials avatar (Microsoft Teams style).
 *
 * Built on top of the shared Modal component (portal, blur, Escape, scroll-lock
 * are all handled there). We pass no `title` so Modal skips its default header,
 * and we render the custom banner + avatar inside `children`.
 *
 * Props:
 *   open    — boolean
 *   onClose — () => void
 *   user    — decoded user object from AuthService
 *
 * The avatar circle colour is deterministic based on the user's name,
 * exactly matching the Avatar component used in Navbar / Sidebar.
 */
import type { ComponentType, SVGProps } from "react";
import { BuildingOffice2Icon, EnvelopeIcon, IdentificationIcon, ShieldCheckIcon, XMarkIcon } from "@heroicons/react/24/outline";

import headerImg from "@/assets/img/profile-header_1584x396.png";
import { TRANSITION_COLORS } from "@/assets/styles/pre-set-styles";
import { Badge } from "@/components/ui/Badge";
import { assetSrc } from "@/components/ui/assetSrc";
import { Modal } from "@/components/ui/Modal";
import type { Role } from "@/types/auth";
import { useDictionary } from "@/i18n/LocaleProvider";

/* ── Colour palette — must stay in sync with Avatar.tsx ────────────────── */
// All entries use palette-responsive CSS variable families so they shift
// when the user picks a different accent in Personalize.
// The FOREGROUND is a per-fill binary white/black token, never a hardcoded
// `text-white`. Every `bg-` here is a palette-adaptive family (orange, purple,
// blue, turquoise and yellow are all overridden by `applyPaletteVars`), so on a
// pale palette — pastel sage `#ccdcc4`, baby pink `#ffc2cc`, pale cyan
// `#ade4eb` — white initials render invisible on their own chip. Each
// `--on-*-text` token is computed against that family's own anchor, which is
// why blue/turquoise/yellow cannot share `--on-accent-text`.
//
// Kept in step with `Avatar.tsx`'s identical PALETTE (same order, same hash),
// which was converted in Personalize round 4; this copy was missed then.
interface PaletteEntry {
    bg: string;
    text: string;
}

const PALETTE: readonly PaletteEntry[] = [
    { bg: "bg-orange-400", text: "text-(--on-accent-text)" },
    { bg: "bg-purple-400", text: "text-(--on-secondary-text)" },
    { bg: "bg-blue-400", text: "text-(--on-blue-text)" },
    { bg: "bg-turquoise-500", text: "text-(--on-turquoise-text)" },
    { bg: "bg-yellow-600", text: "text-(--on-yellow-text)" },
    { bg: "bg-orange-600", text: "text-(--on-accent-text)" },
    { bg: "bg-purple-600", text: "text-(--on-secondary-text)" },
];

/** Deterministic colour from a name string (same hash as Avatar.tsx). */
function getColor(name = ""): PaletteEntry {
    const sum = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return PALETTE[sum % PALETTE.length] ?? PALETTE[0]!;
}

/** Extract initials — same logic as Avatar.tsx. */
function getInitials(name = ""): string {
    const parts = name.trim().split(" ").filter(Boolean);
    if (!parts.length) return "?";
    const first = parts[0] ?? "";
    const last = parts[parts.length - 1] ?? "";
    return parts.length === 1 ? first.slice(0, 2).toUpperCase() : ((first[0] ?? "") + (last[0] ?? "")).toUpperCase();
}

function resolveRoleBadgeVariant(role: string | null | undefined): "purple" | "orange" | "grey" {
    if (role === "SUPER_ADMIN") return "purple";
    if (role === "ADMIN") return "orange";
    return "grey";
}

/* ── Component ─────────────────────────────────────────────────────────── */
/** User fields the profile card reads (a decoded `AuthUser` fits). */
export interface ProfileModalUser {
    firstName?: string | null;
    lastName?: string | null;
    role?: Role | string | null;
    username?: string | null;
    userId?: string | number | null;
    email?: string | null;
    segmentDesc?: string | null;
}

export interface ProfileModalProps {
    open: boolean;
    onClose: () => void;
    user: ProfileModalUser | null | undefined;
}

export default function ProfileModal({ open, onClose, user }: ProfileModalProps) {
    const dict = useDictionary();
    if (!user) return null;

    const fullName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
    const initials = getInitials(fullName);
    const color = getColor(fullName);
    const roleLabel = user.role === "SUPER_ADMIN" ? dict.common.roleLabels.superAdmin : user.role === "ADMIN" ? dict.common.roleLabels.admin : dict.common.roleLabels.user;
    const roleBadge = resolveRoleBadgeVariant(user.role);

    return (
        <Modal open={open} onClose={onClose} size="md" ariaLabel={dict.common.yourProfile}>
            {/* ── Header banner ─────────────────────────────────── */}
            <div className="relative aspect-4/1 -mx-6 -mt-5">
                <img src={assetSrc(headerImg)} alt="" className="w-full h-full object-cover" draggable={false} />
                {/* Gradient overlay for readability */}
                <div className="absolute inset-0 bg-linear-to-t from-black/30 to-transparent" />

                {/* Close button */}
                <button
                    data-lock-exempt=""
                    onClick={onClose}
                    aria-label={dict.common.close}
                    className={`absolute hit-area top-3 right-3 flex items-center justify-center w-8 h-8
                        rounded-full bg-black/30 backdrop-blur-sm text-white/80
                        hover:bg-black/50 hover:text-white ${TRANSITION_COLORS}`}
                >
                    <XMarkIcon className="w-4 h-4" />
                </button>
            </div>

            {/* ── Avatar (overlapping the banner) ───────────────── */}
            <div className="flex left -mt-14 relative z-10">
                <div
                    className={`flex items-center justify-center w-24 h-24 rounded-full
                        ${color.bg} ${color.text}
                        text-3xl font-aumovio-bold
                        ring-4 ring-white dark:ring-(--bg-surface-2)
                        shadow-lg select-none`}
                >
                    {initials}
                </div>
            </div>

            {/* ── Profile info ──────────────────────────────────── */}
            <div className="pt-3 pb-1 text-center">
                {/* Name */}
                <h2 className="text-lg font-aumovio-bold text-black/85 dark:text-white/90 truncate text-left">{fullName || "—"}</h2>

                {/* Role badge */}
                <div className="mt-2 flex text-left">
                    <Badge variant={roleBadge} size="sm" pill>
                        {roleLabel}
                    </Badge>
                </div>

                {/* Divider */}
                <div className="my-4 h-px bg-grey-200 dark:bg-grey-700" />

                {/* Detail rows */}
                <div className="space-y-3 text-left text-sm text-grey-600 dark:text-grey-300">
                    {(user.username ?? user.userId) && <DetailRow icon={IdentificationIcon} label={dict.sharedControls.username} value={String(user.username ?? user.userId)} />}
                    {user.email && <DetailRow icon={EnvelopeIcon} label={dict.sharedControls.email} value={user.email} />}
                    {user.segmentDesc && <DetailRow icon={BuildingOffice2Icon} label={dict.sharedControls.division} value={user.segmentDesc} />}
                    {user.role && <DetailRow icon={ShieldCheckIcon} label={dict.sharedControls.role} value={roleLabel} />}
                </div>
            </div>
        </Modal>
    );
}

/**
 * DetailRow — single labelled info line inside the profile card.
 */
interface DetailRowProps {
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    label: string;
    value: string;
}

function DetailRow({ icon: Icon, label, value }: DetailRowProps) {
    return (
        <div className="flex items-start gap-3">
            <Icon className="w-4.5 h-4.5 mt-1 shrink-0 text-grey-400 dark:text-grey-500" />
            <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-grey-400 dark:text-grey-500 font-aumovio-bold leading-none mb-0.5">{label}</p>
                <p className="truncate">{value}</p>
            </div>
        </div>
    );
}
