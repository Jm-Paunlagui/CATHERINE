import { ServiceUnavailable } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/service-is-currently-unavailable");

export default function Page() {
    return <ErrorRoutePage code={523} View={ServiceUnavailable} />;
}
