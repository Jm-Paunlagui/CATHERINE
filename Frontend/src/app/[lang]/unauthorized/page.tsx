import { Unauthorized as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/unauthorized");

export default function Page() {
    return <View />;
}
