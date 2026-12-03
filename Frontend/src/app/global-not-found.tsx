/**
 * global-not-found — the branded 404 for the whole static export.
 *
 * With `experimental.globalNotFound` (next.config.ts) Next renders this file as its
 * own root (it supplies <html>/<body>, independent of the [lang] and (root)
 * layouts) and the export writes it to out/404.html + out/404/index.html. IIS
 * (ExecuteURL, see public/Web.config) serves that file, with status 404, at any
 * missing path. The locale cannot be known at build time, so it is resolved on the
 * client from the URL (see NotFoundScreen); the prerender is English. The title is rendered by NotFoundScreen (hoisted <title>), not static metadata, so it follows the URL locale. The only inline <script> is the static, hashed theme boot script (themeBootScript.ts): the CSP stays
 * script-src 'self' + export hashes.
 */
import type { Metadata } from "next";
import type { ReactElement } from "react";

import "@/assets/styles/index.css";

import { aumovio } from "@/app/fonts";
import GlobalNotFoundApp from "@/app/providers/GlobalNotFoundApp";
import { THEME_BOOT_SCRIPT } from "@/app/themeBootScript";
import { errorArt } from "@/views/errors/art";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getAllDictionaries, getDictionary } from "@/i18n/dictionaries";
import { SITE_ICONS } from "@/i18n/metadata";

const DICTIONARIES = getAllDictionaries();
const dict = getDictionary(DEFAULT_LOCALE);

export const metadata: Metadata = {
    description: dict.meta.description,
    icons: SITE_ICONS,
};

export default function GlobalNotFound(): ReactElement {
    return (
        <html lang={DEFAULT_LOCALE} className={aumovio.variable} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
            </head>
            <body>
                <GlobalNotFoundApp dictionaries={DICTIONARIES} art={errorArt(404)} />
            </body>
        </html>
    );
}
