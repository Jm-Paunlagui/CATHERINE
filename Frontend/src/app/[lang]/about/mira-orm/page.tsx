import MiraOrmPage from "@/features/other/miraorm/MiraOrm.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/mira-orm");

export default async function Page({ params }: LangPageProps) {
    return <MiraOrmPage lang={await routeLocale(params)} />;
}
