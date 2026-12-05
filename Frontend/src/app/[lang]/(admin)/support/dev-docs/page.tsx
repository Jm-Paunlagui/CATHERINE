import View from "@/features/support/devdocs/DevDocs.view";
import { getDevDocsText } from "@/features/support/devdocs/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/support/dev-docs");

export default async function Page({ params }: LangPageProps) {
    return <View text={getDevDocsText(await routeLocale(params))} />;
}
