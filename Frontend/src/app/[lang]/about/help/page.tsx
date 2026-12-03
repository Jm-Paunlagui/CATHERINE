import HelpPage from "@/features/support/help/Help.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/help");

export default async function Page({ params }: LangPageProps) {
    return <HelpPage lang={await routeLocale(params)} />;
}
