import LoginPage from "@/features/auth/Login.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/auth");

export default async function Page({ params }: LangPageProps) {
    return <LoginPage lang={await routeLocale(params)} />;
}
