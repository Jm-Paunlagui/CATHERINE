import { TooManyRequests } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/too-many-requests");

export default function Page() {
    return <ErrorRoutePage code={429} View={TooManyRequests} />;
}
