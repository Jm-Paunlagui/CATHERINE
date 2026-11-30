import DatabaseConnectionPage from "@/features/other/databaseconnection/DatabaseConnection.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/about/database-connection");

export default function Page() {
    return <DatabaseConnectionPage />;
}
