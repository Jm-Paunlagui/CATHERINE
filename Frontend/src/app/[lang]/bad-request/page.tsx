import { BadRequest } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/bad-request");

export default async function Page({ params }: LangPageProps) {
    return <ErrorRoutePage code={400} lang={await routeLocale(params)} View={BadRequest} />;
}
