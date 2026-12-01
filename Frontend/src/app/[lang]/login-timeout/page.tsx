import { LoginTimeOut } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/login-timeout");

export default async function Page({ params }: LangPageProps) {
    return <ErrorRoutePage code={440} lang={await routeLocale(params)} View={LoginTimeOut} />;
}
