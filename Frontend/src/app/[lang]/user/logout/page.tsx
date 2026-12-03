import LogoutPage from "@/features/auth/Logout.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/user/logout");

export default async function Page({ params }: LangPageProps) {
    return <LogoutPage lang={await routeLocale(params)} />;
}
