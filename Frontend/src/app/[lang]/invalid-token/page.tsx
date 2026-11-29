import { InvalidToken as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/invalid-token");

export default function Page() {
    return <View />;
}
