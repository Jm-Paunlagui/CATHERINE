import type { ComponentType } from "react";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { errorArt } from "@/views/errors/art";
import type { ErrorArtCode } from "@/views/errors/art/types";
import type { ErrorPageProps } from "@/views/errors/ClientErrorResponses";
import { getErrorServiceText } from "@/views/errors/i18n";

export interface ErrorRoutePageProps {
    code: ErrorArtCode;
    lang: Locale;
    View: ComponentType<ErrorPageProps>;
}

/** Server shell: renders the static art on the server and hands it to the client error view as props. */
export function ErrorRoutePage({ code, lang, View }: ErrorRoutePageProps) {
    const errors = getDictionary(lang).errors;
    const copy = errors[code];
    const serviceText = code === 429 || code === 422 || code === 523 ? getErrorServiceText(lang) : undefined;
    return <View title={copy.title} subtitle={copy.subtitle} cta={copy.cta} caption={errors.caption} art={errorArt(code)} serviceText={serviceText} />;
}

export default ErrorRoutePage;
