/**
 * AUMOVIO Screen, self-hosted through next/font/local (replaces the hand-written @font-face rules).
 *
 * Declared ONCE here and applied by className on <html> in [lang]/layout.tsx and global-not-found.tsx
 * (the two roots that ship styles). Next hashes the files into out/_next/static/media, emits the
 * @font-face rules into the page CSS and a <link rel="preload" as="font" crossorigin> per face into
 * <head>: everything is same-origin, so `font-src 'self'` holds. The class sets `--font-aumovio`;
 * index.css points the `--font-sans` token (and so every `font-aumovio*` utility) at it.
 *
 * Only the two faces that were already loaded (400, 700) are declared; italics stay browser-synthesised.
 */
import localFont from "next/font/local";

export const aumovio = localFont({
    src: [
        { path: "../assets/fonts/AUMOVIOScreen-Regular.ttf", weight: "400", style: "normal" },
        { path: "../assets/fonts/AUMOVIOScreen-Bold.ttf", weight: "700", style: "normal" },
    ],
    variable: "--font-aumovio",
    display: "swap",
});
