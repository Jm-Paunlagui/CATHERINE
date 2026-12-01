import type { ComponentType } from "react";
import { errorArt } from "@/views/errors/art";
import type { ErrorArtCode } from "@/views/errors/art/types";
import type { ErrorPageProps } from "@/views/errors/ClientErrorResponses";

export interface ErrorRoutePageProps {
    code: ErrorArtCode;
    View: ComponentType<ErrorPageProps>;
}

/** Server shell: renders the static art on the server and hands it to the client error view as props. */
export function ErrorRoutePage({ code, View }: ErrorRoutePageProps) {
    return <View art={errorArt(code)} />;
}

export default ErrorRoutePage;
