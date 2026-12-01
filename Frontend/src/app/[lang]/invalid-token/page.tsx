import { InvalidToken } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/invalid-token");

export default async function Page({ params }: LangPageProps) {
    return <ErrorRoutePage code={498} lang={await routeLocale(params)} View={InvalidToken} />;
}
