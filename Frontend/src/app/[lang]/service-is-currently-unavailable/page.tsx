import { ServiceUnavailable as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/service-is-currently-unavailable");

export default function Page() {
    return <View />;
}
