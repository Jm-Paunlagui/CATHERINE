import MiraOrmPage from "@/features/other/miraorm/MiraOrm.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/about/mira-orm");

export default function Page() {
    return <MiraOrmPage />;
}
