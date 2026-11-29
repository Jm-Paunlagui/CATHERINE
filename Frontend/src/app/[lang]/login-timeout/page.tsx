import { LoginTimeOut as View } from "@/views/errors/ClientErrorResponses";
import { pageMetadata } from "@/i18n/metadata";

export const generateMetadata = pageMetadata("/login-timeout");

export default function Page() {
    return <View />;
}
