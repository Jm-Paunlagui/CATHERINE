import HomePage from "@/features/home/Home.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/home");

export default async function Page({ params }: LangPageProps) {
    return <HomePage lang={await routeLocale(params)} />;
}
