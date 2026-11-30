import GettingStartedPage from "@/features/other/gettingstarted/GettingStarted.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/about/getting-started");

export default function Page() {
    return <GettingStartedPage />;
}
