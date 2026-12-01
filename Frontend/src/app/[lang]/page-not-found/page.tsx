import { PageNotFound } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/page-not-found");

export default async function Page({ params }: LangPageProps) {
    return <ErrorRoutePage code={404} lang={await routeLocale(params)} View={PageNotFound} />;
}
