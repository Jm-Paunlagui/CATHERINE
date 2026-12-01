import { Unauthorized } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/unauthorized");

export default function Page() {
    return <ErrorRoutePage code={401} View={Unauthorized} />;
}
