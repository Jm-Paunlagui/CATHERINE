import { SignatureMismatch } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";
import { routeLocale, type LangPageProps } from "@/i18n/server";

export const generateMetadata = pageMetadata("/signature-mismatch");

export default async function Page({ params }: LangPageProps) {
    return <ErrorRoutePage code={422} lang={await routeLocale(params)} View={SignatureMismatch} />;
}
