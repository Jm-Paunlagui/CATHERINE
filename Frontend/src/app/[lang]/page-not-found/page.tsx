import { PageNotFound } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/page-not-found");

export default function Page() {
    return <ErrorRoutePage code={404} View={PageNotFound} />;
}
