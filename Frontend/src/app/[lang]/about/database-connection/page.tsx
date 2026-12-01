import DatabaseConnectionPage from "@/features/other/databaseconnection/DatabaseConnection.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/database-connection");

export default async function Page({ params }: LangPageProps) {
    return <DatabaseConnectionPage lang={await routeLocale(params)} />;
}
