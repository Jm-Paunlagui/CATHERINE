/**
 * Home.page.tsx — sample public landing page. Replace with your project's own content.
 *
 * Server Component: all copy comes from ./i18n.
 */
import { H1 } from "@/components/ui/typography/Heading";
import type { Locale } from "@/i18n/config";
import { getHomeText } from "@/features/home/i18n";
import { PAGE_GUTTER } from "@/assets/styles/pre-set-styles";

export function HomePage({ lang }: { lang: Locale }) {
    const text = getHomeText(lang);

    return (
        <section className={`mx-auto max-w-3xl ${PAGE_GUTTER} py-16 text-center`}>
            <H1 className="mb-4">{text.title}</H1>
            <p className="mb-3 text-lg">{text.lead}</p>
            <p>{text.hint}</p>
        </section>
    );
}

export default HomePage;
