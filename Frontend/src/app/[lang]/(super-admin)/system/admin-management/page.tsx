import View from "@/features/systemadmin/adminmanagement/AdminManagement.view";
import { getSystemAdminText } from "@/features/systemadmin/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/system/admin-management");

export default async function Page({ params }: LangPageProps) {
    return <View text={getSystemAdminText(await routeLocale(params)).adminManagement} />;
}
