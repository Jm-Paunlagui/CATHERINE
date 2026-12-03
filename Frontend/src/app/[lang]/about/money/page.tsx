import MoneyPage from "@/features/other/money/Money.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/money");

export default async function Page({ params }: LangPageProps) {
    return <MoneyPage lang={await routeLocale(params)} />;
}
