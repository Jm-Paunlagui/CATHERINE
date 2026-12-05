import View from "@/features/auth/ChangePassword.view";
import { getAuthText } from "@/features/auth/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/auth/change-password");

export default async function Page({ params }: LangPageProps) {
    const lang = await routeLocale(params);
    return <View text={getAuthText(lang).changePassword} />;
}
