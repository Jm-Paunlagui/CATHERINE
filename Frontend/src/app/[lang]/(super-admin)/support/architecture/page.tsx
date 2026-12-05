import View from "@/features/support/architecture/Architecture.view";
import { getArchitectureText } from "@/features/support/architecture/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/support/architecture");

export default async function Page({ params }: LangPageProps) {
    return <View text={getArchitectureText(await routeLocale(params))} />;
}
