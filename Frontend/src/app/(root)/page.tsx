"use client";

/**
 * "/" → "/<best locale>/home/" using navigator.languages.
 * Hard replace (not router.push): it switches root layouts.
 */
import { useEffect } from "react";

import { localizePath, matchLocale } from "@/i18n/config";

export default function RootEntry() {
    useEffect(() => {
        const prefs = navigator.languages?.length ? navigator.languages : [navigator.language];
        window.location.replace(localizePath("/home", matchLocale(prefs)) + window.location.search);
    }, []);
    return null;
}
