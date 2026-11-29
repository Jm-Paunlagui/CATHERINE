/**
 * assetSrc.test.tsx — image imports resolve to a URL string under BOTH bundlers.
 *
 * Next.js hands `import x from "./a.png"` back as a `StaticImageData` object
 * (`{ src, width, height }`); Vite/Vitest hand back the URL string. Passing the
 * object straight to `<img src>` stringifies it to `"[object Object]"` — a
 * broken image in the production build that no Vitest run would ever show,
 * because under Vitest the import IS a string.
 *
 * So this file mocks every image module the three consumers import into the
 * Next.js shape. That makes the regression observable here: a consumer that
 * skips `assetSrc()` renders `src="[object Object]"` and fails.
 */
import { screen } from "@testing-library/react";
import type { StaticImageData } from "next/image";
import { describe, expect, it, vi } from "vitest";

import ProfileModal from "@/components/feedback/ProfileModal";
import { assetSrc } from "@/components/ui/assetSrc";
import Logo from "@/components/ui/Logo";
import QRCode from "@/components/ui/QRCode";
import { renderWithProviders } from "@test/helpers/renderWithProviders";

// Each image module → a Next.js StaticImageData-shaped default export. vi.mock factories
// are hoisted above the imports, so each object is written inline rather than via a helper.
vi.mock("@/assets/aumovio/AUMOVIO_Logo_orange_black_RGB.png", () => ({ default: { src: "/_next/static/media/logo-light.png", width: 640, height: 160 } }));
vi.mock("@/assets/aumovio/AUMOVIO_Logo_orange_white_RGB.png", () => ({ default: { src: "/_next/static/media/logo-dark.png", width: 640, height: 160 } }));
vi.mock("@/assets/aumovio/Aumovio_Logo_white_white_RGB.png", () => ({ default: { src: "/_next/static/media/logo-white.png", width: 640, height: 160 } }));
vi.mock("@/assets/img/android-chrome-192x192.png", () => ({ default: { src: "/_next/static/media/app-mark.png", width: 192, height: 192 } }));
vi.mock("@/assets/img/profile-header_1584x396.png", () => ({ default: { src: "/_next/static/media/profile-header.png", width: 1584, height: 396 } }));

const OBJECT_SRC = "[object Object]";

/** Every `src` / `href` an image-ish element in the document carries. */
function imageUrls(): string[] {
    const imgs = [...document.querySelectorAll("img")].map((img) => img.getAttribute("src") ?? "");
    const svgImages = [...document.querySelectorAll("image")].map((img) => img.getAttribute("href") ?? "");
    return [...imgs, ...svgImages];
}

describe("assetSrc — pure", () => {
    it("returns a string asset unchanged (Vite / Vitest shape)", () => {
        expect(assetSrc("/assets/logo.png")).toBe("/assets/logo.png");
        expect(assetSrc("")).toBe("");
        expect(assetSrc("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
    });

    it("returns .src of a StaticImageData object (Next.js shape)", () => {
        const asset: StaticImageData = { src: "/_next/static/media/x.123.png", width: 10, height: 20 };
        expect(assetSrc(asset)).toBe("/_next/static/media/x.123.png");
    });

    it("never yields '[object Object]' for a StaticImageData object", () => {
        const asset: StaticImageData = { src: "/a.png", width: 1, height: 1, blurDataURL: "data:," };
        expect(assetSrc(asset)).not.toBe(OBJECT_SRC);
        expect(typeof assetSrc(asset)).toBe("string");
    });
});

describe("assetSrc — consumers never render '[object Object]'", () => {
    it.each(["auto", "light", "dark", "white"] as const)("Logo variant=%s renders the asset URL", (variant) => {
        renderWithProviders(<Logo variant={variant} />);
        const img = screen.getByRole("img", { name: "Aumovio" });
        expect(img.getAttribute("src")).not.toBe(OBJECT_SRC);
        expect(img.getAttribute("src")).toMatch(/^\/_next\/static\/media\/logo-(light|dark|white)\.png$/);
    });

    it("Logo variant=chrome renders both marks with real URLs", () => {
        renderWithProviders(<Logo variant="chrome" />);
        const imgs = screen.getAllByRole("img", { name: "Aumovio" });
        expect(imgs).toHaveLength(2);
        expect(imgs.map((i) => i.getAttribute("src"))).toEqual(["/_next/static/media/logo-white.png", "/_next/static/media/logo-light.png"]);
        expect(imageUrls()).not.toContain(OBJECT_SRC);
    });

    it("QRCode's default centre mark uses the asset URL", () => {
        renderWithProviders(<QRCode value="https://example.com/regression" />);
        const urls = imageUrls();
        // The default logo is drawn as an SVG <image>; it must exist for this test to mean anything.
        expect(urls).toContain("/_next/static/media/app-mark.png");
        expect(urls).not.toContain(OBJECT_SRC);
    });

    it("ProfileModal header banner uses the asset URL", () => {
        renderWithProviders(<ProfileModal open onClose={() => {}} user={{ firstName: "Ada", lastName: "Lovelace", role: "ADMIN", username: "ada" }} />);
        const urls = imageUrls();
        expect(urls).toContain("/_next/static/media/profile-header.png");
        expect(urls).not.toContain(OBJECT_SRC);
    });
});
