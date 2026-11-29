import View from "@/features/auth/Login.view";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/auth");

export default function Page() {
    return <View />;
}
