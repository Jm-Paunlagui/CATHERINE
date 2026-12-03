import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import LazyToastContainerHost from "@/components/ui/LazyToastContainerHost";
import { toast } from "@/components/ui/toast.utils";

describe("lazy toast container", () => {
    it("loads only on first toast and displays that queued toast", async () => {
        render(<LazyToastContainerHost />);
        expect(document.querySelector(".lazy-toast-container")).toBeNull();

        act(() => {
            toast.success("First toast survives lazy load", { autoClose: false });
        });

        expect(await screen.findByText("First toast survives lazy load")).toBeInTheDocument();
        expect(document.querySelector(".lazy-toast-container")).not.toBeNull();
    });

    it("observes fast promise rejection before Toastify loads without swallowing it", async () => {
        const failure = new Error("fast failure");
        const rejectedPromise = Promise.reject(failure);
        const catchSpy = vi.spyOn(rejectedPromise, "catch");

        const returnedPromise = toast.promise(rejectedPromise, { error: "Request failed" });

        expect(returnedPromise).toBe(rejectedPromise);
        expect(catchSpy).toHaveBeenCalledOnce();
        await expect(returnedPromise.catch((error: unknown) => error)).resolves.toBe(failure);
    });
});
