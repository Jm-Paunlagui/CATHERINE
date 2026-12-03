import View from "@/features/dashboard/Dashboard.view";
import { getDashboardText } from "@/features/dashboard/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/dashboard");

export default async function Page({ params }: LangPageProps) {
    return <View text={getDashboardText(await routeLocale(params))} />;
}
