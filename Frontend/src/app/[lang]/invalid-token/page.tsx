import { InvalidToken } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/invalid-token");

export default function Page() {
    return <ErrorRoutePage code={498} View={InvalidToken} />;
}
