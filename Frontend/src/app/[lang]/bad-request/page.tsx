import { BadRequest } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/bad-request");

export default function Page() {
    return <ErrorRoutePage code={400} View={BadRequest} />;
}
