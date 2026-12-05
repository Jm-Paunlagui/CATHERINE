import View from "@/features/systemadmin/logsmanagement/LogsManagement.view";
import { getSystemAdminText } from "@/features/systemadmin/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/system/logging-and-observability");

export default async function Page({ params }: LangPageProps) {
    return <View text={getSystemAdminText(await routeLocale(params)).logsManagement} />;
}
