/**
 * button.test.jsx — Button's icon and variant contract.
 *
 * WHAT IS LOCKED SHUT
 *   Two silent-failure modes found during the excess-fund QA gate, both of
 *   which rendered wrong without throwing, logging, or failing a single test:
 *
 *   1. `icon={<FontAwesomeIcon …/>}` was not a declared prop, so it fell into
 *      `...rest` and React stringified it onto the DOM as
 *      `icon="[object Object]"`. Eight call sites rendered no icon at all.
 *   2. `variant="success"` had no entry in VARIANTS, so the `?? VARIANTS.primary`
 *      fallback painted every Approve button the same orange as the page's
 *      primary CTA — in approve/reject pairs where colour IS the affordance.
 *
 *   Both are invisible to a smoke test that only asserts the label renders,
 *   which is exactly why they survived. These assertions go at the DOM level.
 */

import { render, screen } from "@testing-library/react";
import type { SVGProps } from "react";
import { describe, expect, it } from "vitest";

import Button, { type ButtonProps } from "@/components/ui/Button";

/** Stand-in with FontAwesome's shape: already an element, already sized. */
function FakeFaIcon() {
    return <svg data-testid="fa-icon" className="w-4 h-4" />;
}

describe("Button — icon contract", () => {
    it("renders an element passed as `icon` instead of leaking it onto the DOM", () => {
        render(<Button icon={<FakeFaIcon />}>Approve</Button>);
        const btn = screen.getByRole("button", { name: /Approve/ });

        expect(screen.getByTestId("fa-icon")).toBeInTheDocument();
        // The original bug, asserted directly.
        expect(btn.getAttribute("icon")).toBeNull();
        expect(btn.outerHTML).not.toContain("[object Object]");
    });

    it("renders a component passed as `leftIcon` and sizes it", () => {
        const HeroIcon = (props: SVGProps<SVGSVGElement>) => <svg data-testid="hero-icon" {...props} />;
        render(<Button leftIcon={HeroIcon}>Download</Button>);

        expect(screen.getByTestId("hero-icon")).toHaveClass("w-4", "h-4");
    });

    it("prefers `leftIcon` when both are given, and never renders two icons", () => {
        const HeroIcon = (props: SVGProps<SVGSVGElement>) => <svg data-testid="hero-icon" {...props} />;
        render(
            <Button leftIcon={HeroIcon} icon={<FakeFaIcon />}>
                Both
            </Button>,
        );

        expect(screen.getByTestId("hero-icon")).toBeInTheDocument();
        expect(screen.queryByTestId("fa-icon")).not.toBeInTheDocument();
    });

    it("replaces the icon with the spinner while loading", () => {
        render(
            <Button icon={<FakeFaIcon />} loading>
                Saving
            </Button>,
        );

        expect(screen.queryByTestId("fa-icon")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Saving/ })).toBeDisabled();
    });
});

describe("Button — variant contract", () => {
    it("paints `success` in the success family, not the primary fallback", () => {
        render(<Button variant="success">Approve</Button>);
        const cls = screen.getByRole("button", { name: "Approve" }).className;

        expect(cls).toContain("success-400");
        // The bug: silently falling through to primary's orange.
        expect(cls).not.toContain("orange-400");
    });

    it("keeps `success` visually distinct from `danger` — the approve/reject pair", () => {
        const { rerender } = render(<Button variant="success">A</Button>);
        const ok = screen.getByRole("button").className;
        rerender(<Button variant="danger">R</Button>);
        const no = screen.getByRole("button").className;

        expect(ok).not.toBe(no);
        expect(no).toContain("danger-400");
    });

    it("still falls back to primary for a genuinely unknown variant", () => {
        // Deliberately out-of-contract: proves the runtime fallback for an untyped / data-driven caller.
        const unknownVariant: string = "not-a-variant";
        render(<Button variant={unknownVariant as ButtonProps["variant"]}>X</Button>);

        expect(screen.getByRole("button", { name: "X" }).className).toContain("bg-(--btn-primary-tint)");
    });

    it("pairs a dark variant for every light utility in `success`", () => {
        render(<Button variant="success">A</Button>);
        const cls = screen.getByRole("button").className;

        expect(cls).toContain("dark:text-success-300");
        expect(cls).toContain("dark:bg-success-400/15");
        expect(cls).toContain("dark:border-success-400");
    });
});

describe("Button — data-variant (server-lock hook)", () => {
    it.each([
        ["gradient", "gradient"],
        ["warn", "warning"],
        ["secondary", "ghost"],
        ["not-a-variant", "primary"],
    ])("variant %s emits data-variant=%s", (variant, expected) => {
        // "not-a-variant" is deliberately out-of-contract (runtime fallback row); the rest are valid keys.
        render(<Button variant={variant as ButtonProps["variant"]}>X</Button>);
        expect(screen.getByRole("button", { name: "X" })).toHaveAttribute("data-variant", expected);
    });

    it("a caller's own data-variant wins", () => {
        render(
            <Button variant="gradient" data-variant="custom">
                X
            </Button>,
        );
        expect(screen.getByRole("button", { name: "X" })).toHaveAttribute("data-variant", "custom");
    });
});

describe("Button — Apple-style motion and sizing (WU-7)", () => {
    it("presses in only: no hover lift or hover scale classes", () => {
        render(<Button>Go</Button>);
        const cls = screen.getByRole("button").className;
        expect(cls).toContain("enabled:active:scale-[0.98]");
        expect(cls).not.toMatch(/hover:-?translate|hover:scale/);
    });

    it("link variant carries no hover reset (nothing to reset)", () => {
        render(<Button variant="link">Go</Button>);
        expect(screen.getByRole("button").className).not.toMatch(/hover:translate|hover:scale/);
    });

    it("spaces icon and label with the inline-sm token, not gap-2", () => {
        render(<Button>Go</Button>);
        const cls = screen.getByRole("button").className;
        expect(cls).toContain("gap-inline-sm");
        expect(cls).not.toMatch(/(^|\s)gap-2(\s|$)/);
    });

    it.each(["sm", "md"] as const)("%s reaches 44 px on coarse pointers", (size) => {
        render(<Button size={size}>Go</Button>);
        expect(screen.getByRole("button").className).toContain("pointer-coarse:min-h-touch");
    });

    it("never carries hit-area (ripple host clips ::after)", () => {
        for (const size of ["xs", "sm", "md", "lg", "xl"] as const) {
            const { unmount } = render(<Button size={size}>Go</Button>);
            expect(screen.getByRole("button").className).not.toContain("hit-area");
            unmount();
        }
    });

    it("uses semantic radius tokens per size", () => {
        const expected = { xs: "rounded-micro", sm: "rounded-control", md: "rounded-control", lg: "rounded-control-lg", xl: "rounded-control-lg" } as const;
        for (const [size, radius] of Object.entries(expected)) {
            const { unmount } = render(<Button size={size as keyof typeof expected}>Go</Button>);
            expect(screen.getByRole("button").className).toContain(radius);
            unmount();
        }
    });
});
