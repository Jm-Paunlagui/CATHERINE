import ChangelogPage from "@/features/support/changelog/Changelog.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/about/changelog");

export default async function Page({ params }: LangPageProps) {
    return <ChangelogPage lang={await routeLocale(params)} />;
}
