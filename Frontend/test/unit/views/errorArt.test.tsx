import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ErrorRoutePage } from "@/views/errors/ErrorRoute.page";
import { errorArt, type ErrorArtCode } from "@/views/errors/art";
import { PageNotFound } from "@/views/errors/ClientErrorResponses";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

const ART_DIR = path.resolve(__dirname, "../../../src/views/errors/art");
const RESPONSES_FILE = path.resolve(__dirname, "../../../src/views/errors/ClientErrorResponses.tsx");
const ERROR_CODES = [400, 401, 404, 422, 429, 440, 498, 523] as const satisfies readonly ErrorArtCode[];
const MOVED_ART = [
    "BadRequestIllustration",
    "TerminalLeftDecor",
    "TerminalRightDecor",
    "UnauthorizedIllustration",
    "VaultLeftDecor",
    "VaultRightDecor",
    "PageNotFoundIllustration",
    "SpaceLeftDecor",
    "SpaceRightDecor",
    "LoginTimeOutIllustration",
    "TimeLeftDecor",
    "TimeRightDecor",
    "InvalidTokenIllustration",
    "CircuitLeftDecor",
    "CircuitRightDecor",
    "TooManyRequestsIllustration",
    "QueueLeftDecor",
    "QueueRightDecor",
    "SignatureMismatchIllustration",
    "SealLeftDecor",
    "SealRightDecor",
    "ServerLeftDecor",
];

describe("error art server boundary", () => {
    it.each(readdirSync(ART_DIR).filter((file) => file.endsWith(".tsx")))("%s stays static and browser-free", (file) => {
        const source = readFileSync(path.join(ART_DIR, file), "utf8");
        expect(source).not.toMatch(/^\s*["']use client["']/m);
        expect(source).not.toMatch(/\buse[A-Z]\w*\s*\(|\bon[A-Z]\w*\s*=|Math\.random|Date\.now|new Date|window|document/);
    });

    it.each(ERROR_CODES)("renders code %s deterministically", (code) => {
        const renderArt = () => {
            const art = errorArt(code);
            return renderToStaticMarkup(
                <>
                    {art.illustration}
                    {art.left}
                    {art.right}
                </>,
            );
        };
        expect(renderArt()).toBe(renderArt());
    });

    it("removes moved art definitions from the client response module", () => {
        const source = readFileSync(RESPONSES_FILE, "utf8");
        const names = MOVED_ART.join("|");
        expect(source).not.toMatch(new RegExp(`function\\s+(?:${names})\\s*\\(`));
    });

    it("renders server-provided 404 art through the client error view", () => {
        const { container, getByRole } = renderWithProviders(<ErrorRoutePage code={404} lang="en-US" View={PageNotFound} />, {
            route: "/page-not-found",
            withVersion: false,
        });

        expect(getByRole("heading", { name: "404" })).toBeInTheDocument();
        expect(container.querySelectorAll('.w-72[aria-hidden="true"]')).toHaveLength(2);
    });
});
