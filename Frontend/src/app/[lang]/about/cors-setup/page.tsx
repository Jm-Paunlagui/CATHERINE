import CORSSetupPage from "@/features/other/corssetup/CORSSetup.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/cors-setup");

export default async function Page({ params }: LangPageProps) {
    return <CORSSetupPage lang={await routeLocale(params)} />;
}
