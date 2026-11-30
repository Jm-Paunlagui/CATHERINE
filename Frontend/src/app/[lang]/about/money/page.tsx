import MoneyPage from "@/features/other/money/Money.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/about/money");

export default function Page() {
    return <MoneyPage />;
}
