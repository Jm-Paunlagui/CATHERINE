import View from "@/features/support/runtime/Runtime.view";
import { getRuntimeText } from "@/features/support/runtime/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/support/runtime");

export default async function Page({ params }: LangPageProps) {
    return <View text={getRuntimeText(await routeLocale(params))} />;
}
