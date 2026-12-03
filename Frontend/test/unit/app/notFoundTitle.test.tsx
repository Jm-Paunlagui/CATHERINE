/**
 * G2 — the 404 title is rendered by NotFoundScreen (hoisted <title>), localized from the URL,
 * and global-not-found no longer ships a static en-US title that would overwrite it.
 */
import { renderWithProviders } from "@test/helpers/renderWithProviders";
import { afterEach, describe, expect, it } from "vitest";

import { metadata } from "@/app/global-not-found";
import { NotFoundScreen } from "@/app/providers/NotFoundScreen";
import { getAllDictionaries } from "@/i18n/dictionaries";

afterEach(() => {
    document.title = "";
});

describe("404 title", () => {
    it("static metadata has no title but keeps description and icons", () => {
        expect(metadata.title).toBeUndefined();
        expect(metadata.description).toBeTruthy();
        expect(metadata.icons).toBeTruthy();
    });

    it.each([
        ["/de/nope/", "Seite nicht gefunden · CATHERINE"],
        ["/en-US/nope/", "Page not found · CATHERINE"],
    ])("%s renders the localized <title>", (entry, title) => {
        renderWithProviders(<NotFoundScreen dictionaries={getAllDictionaries()} />, { initialEntries: [entry] });
        expect(document.title).toBe(title);
    });
});
