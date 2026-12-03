import GettingStartedPage from "@/features/other/gettingstarted/GettingStarted.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/getting-started");

export default async function Page({ params }: LangPageProps) {
    return <GettingStartedPage lang={await routeLocale(params)} />;
}
