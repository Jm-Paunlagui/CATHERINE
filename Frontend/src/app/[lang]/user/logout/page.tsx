import View from "@/features/auth/Logout.view";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/user/logout");

export default function Page() {
    return <View />;
}
