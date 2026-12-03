/**
 * GET /<lang>/help-articles.json — static, per-locale Help article corpus.
 *
 * Emitted at build time by the static export (`out/<lang>/help-articles.json`, one file per locale)
 * and served by IIS as a plain file (`.json` mimeMap in public/Web.config; same-origin, so CSP
 * `connect-src 'self'` covers it). The global HelpAssistant fetches it lazily on first open
 * (`helpArticles.store.ts`), which keeps the corpus out of every other page's HTML/RSC payload.
 *
 * Body = `getHelpArticles(locale)`: plain localised text + structured detail copy (no JSX, no HTML).
 * Unknown locales are not generated (`dynamicParams = false`).
 */
import { getHelpArticles } from "@/features/support/help/i18n";
import { isLocale, LOCALES } from "@/i18n/config";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams(): { lang: string }[] {
    return LOCALES.map((lang) => ({ lang }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }): Promise<Response> {
    const { lang } = await params;
    if (!isLocale(lang)) return new Response(null, { status: 404 });
    return Response.json(getHelpArticles(lang));
}
