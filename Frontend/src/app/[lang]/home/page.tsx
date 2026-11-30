import HomePage from "@/features/home/Home.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/home");

export default function Page() {
    return <HomePage />;
}
