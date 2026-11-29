import View from "@/features/home/Home.view";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/home");

export default function Page() {
    return <View />;
}
