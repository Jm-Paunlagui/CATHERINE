import type { ComponentType } from "react";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { errorArt } from "@/views/errors/art";
import type { ErrorArtCode } from "@/views/errors/art/types";
import type { ErrorPageProps } from "@/views/errors/ClientErrorResponses";

export interface ErrorRoutePageProps {
    code: ErrorArtCode;
    lang: Locale;
    View: ComponentType<ErrorPageProps>;
}

/** Server shell: renders the static art on the server and hands it to the client error view as props. */
export function ErrorRoutePage({ code, lang, View }: ErrorRoutePageProps) {
    const errors = getDictionary(lang).errors;
    const copy = errors[code];
    return <View title={copy.title} subtitle={copy.subtitle} cta={copy.cta} caption={errors.caption} art={errorArt(code)} />;
}

export default ErrorRoutePage;
