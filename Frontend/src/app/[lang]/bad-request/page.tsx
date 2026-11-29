import { BadRequest as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/bad-request");

export default function Page() {
    return <View />;
}
