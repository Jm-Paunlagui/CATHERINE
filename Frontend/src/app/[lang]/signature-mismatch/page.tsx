import { SignatureMismatch as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/signature-mismatch");

export default function Page() {
    return <View />;
}
