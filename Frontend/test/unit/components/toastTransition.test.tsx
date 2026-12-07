/**
 * toastTransition.test.tsx — the toast container uses the Aumovio cssTransition (token keyframes),
 * not react-toastify's default Bounce.
 */
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ToastContainerChunk from "@/components/ui/ToastContainerChunk";
import { toast } from "@/components/ui/toast.utils";

describe("ToastContainerChunk transition", () => {
    it("enters with animate-toast-in-right and never with the default Bounce classes", async () => {
        render(<ToastContainerChunk />);
        act(() => void toast.success("Saved record"));
        const el = (await screen.findByText("Saved record")).closest(".Toastify__toast") as HTMLElement;
        expect(el).toHaveClass("animate-toast-in-right");
        expect(el.className).not.toMatch(/Toastify--animate|Toastify__bounce/);
    });
});
