import type { ErrorArt, ErrorArtCode } from "./types";
import { CircuitLeftDecor, CircuitRightDecor, InvalidTokenIllustration } from "./circuit";
import { QueueLeftDecor, QueueRightDecor, TooManyRequestsIllustration } from "./queue";
import { SealLeftDecor, SealRightDecor, SignatureMismatchIllustration } from "./seal";
import { ServerLeftDecor } from "./server";
import { PageNotFoundIllustration, SpaceLeftDecor, SpaceRightDecor } from "./space";
import { BadRequestIllustration, TerminalLeftDecor, TerminalRightDecor } from "./terminal";
import { LoginTimeOutIllustration, TimeLeftDecor, TimeRightDecor } from "./time";
import { UnauthorizedIllustration, VaultLeftDecor, VaultRightDecor } from "./vault";

export type { ErrorArt, ErrorArtCode } from "./types";

/** Static art per error code. Pure and deterministic: same code gives the same markup on every render. */
export function errorArt(code: ErrorArtCode): ErrorArt {
    switch (code) {
        case 400:
            return { illustration: <BadRequestIllustration />, left: <TerminalLeftDecor />, right: <TerminalRightDecor /> };
        case 401:
            return { illustration: <UnauthorizedIllustration />, left: <VaultLeftDecor />, right: <VaultRightDecor /> };
        case 404:
            return { illustration: <PageNotFoundIllustration />, left: <SpaceLeftDecor />, right: <SpaceRightDecor /> };
        case 422:
            return { illustration: <SignatureMismatchIllustration />, left: <SealLeftDecor />, right: <SealRightDecor /> };
        case 429:
            return { illustration: <TooManyRequestsIllustration />, left: <QueueLeftDecor />, right: <QueueRightDecor /> };
        case 440:
            return { illustration: <LoginTimeOutIllustration />, left: <TimeLeftDecor />, right: <TimeRightDecor /> };
        case 498:
            return { illustration: <InvalidTokenIllustration />, left: <CircuitLeftDecor />, right: <CircuitRightDecor /> };
        case 523:
            return { left: <ServerLeftDecor /> };
    }
}
