import { SignatureMismatch } from "@/views/errors/ClientErrorResponses";
import ErrorRoutePage from "@/views/errors/ErrorRoute.page";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/signature-mismatch");

export default function Page() {
    return <ErrorRoutePage code={422} View={SignatureMismatch} />;
}
