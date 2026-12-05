/**
 * Nav translation — applies dictionary wording to nav.config entries.
 *
 * nav.config.tsx stays the single source of ROUTES (href, icon, colour, role
 * grouping); the dictionary owns WORDING, keyed by href (items) and by the
 * group's English label (groups). A missing key falls back to the config's own
 * English text, so a new nav entry renders before it is translated.
 */
import type { ReactNode } from "react";
import type { AppPath } from "@/lib/navigation/types";

import type { Dictionary } from "./types";

export interface NavLinkConfig {
    name: string;
    href: AppPath;
    icon?: ReactNode;
    description?: string;
    [key: string]: unknown;
}

export interface NavGroupConfig {
    label: string;
    color?: string;
    items: NavLinkConfig[];
    [key: string]: unknown;
}

export function translateLink<T extends NavLinkConfig>(link: T, dict: Dictionary): T {
    const words = dict.nav.items[link.href];
    if (!words) return link;
    return { ...link, name: words.name, ...(link.description !== undefined && words.description ? { description: words.description } : {}) };
}

export function translateGroup<T extends NavGroupConfig>(group: T, dict: Dictionary): T {
    const groups: Record<string, string> = dict.nav.groups;
    return { ...group, label: groups[group.label] ?? group.label, items: group.items.map((i) => translateLink(i, dict)) };
}
