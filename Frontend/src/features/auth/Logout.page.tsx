/**
 * Logout.page.tsx — sign-out server shell (no directive, no hooks).
 *
 * The sign-out itself (backend call, cache + CSRF token reset, hard navigation to /auth) runs in the
 * client island `Logout.view.tsx`. Imported only by src/app/[lang]/user/logout/page.tsx and tests.
 */

import LogoutView from "@/features/auth/Logout.view";
import { getAuthText } from "@/features/auth/i18n";
import type { Locale } from "@/i18n/config";

export function LogoutPage({ lang }: { lang: Locale }) {
    const text = getAuthText(lang);
    return <LogoutView text={text.logout} hookText={text.hook} />;
}

export default LogoutPage;
