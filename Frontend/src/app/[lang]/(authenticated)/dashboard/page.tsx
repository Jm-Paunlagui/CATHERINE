import View from "@/features/dashboard/Dashboard.view";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/dashboard");

export default function Page() {
    return <View />;
}
