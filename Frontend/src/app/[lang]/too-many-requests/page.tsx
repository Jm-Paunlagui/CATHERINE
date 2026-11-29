import { TooManyRequests as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/too-many-requests");

export default function Page() {
    return <View />;
}
