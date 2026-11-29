import { PageNotFound as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/page-not-found");

export default function Page() {
    return <View />;
}
