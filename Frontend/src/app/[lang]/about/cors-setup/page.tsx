import CORSSetupPage from "@/features/other/corssetup/CORSSetup.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/about/cors-setup");

export default function Page() {
    return <CORSSetupPage />;
}
