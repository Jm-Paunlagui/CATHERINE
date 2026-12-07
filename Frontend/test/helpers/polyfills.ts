/**
 * polyfills.ts — runs BEFORE setup.ts (first entry in vitest `setupFiles`) so it precedes react-dom's module load.
 *
 * jsdom has no AnimationEvent. react-dom resolves the DOM name of `onAnimationEnd` once, at module load, and with
 * no AnimationEvent it falls back to a vendor-prefixed name, so `fireEvent.animationEnd` never reaches the handler.
 * A bare Event subclass restores the unprefixed mapping; nothing else in the suite constructs an AnimationEvent.
 */
if (typeof window !== "undefined" && !("AnimationEvent" in window)) {
    class AnimationEventPolyfill extends Event {}
    Object.defineProperty(window, "AnimationEvent", { configurable: true, writable: true, value: AnimationEventPolyfill });
}
