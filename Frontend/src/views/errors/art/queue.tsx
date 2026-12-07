/* Server-compatible error-page art (no hooks, no handlers, deterministic output). */

export function QueueLeftDecor() {
    return (
        <div className="absolute inset-0">
            <svg width="200" height="300" viewBox="0 0 200 300" fill="none" opacity="0.5" style={{ position: "absolute", left: 0, top: "8%" }}>
                {/* Stanchion posts with slack ropes — a queue line, drawn flat. */}
                {[40, 100, 160].map((x) => (
                    <g key={x}>
                        <line x1={x} y1="120" x2={x} y2="220" stroke="var(--err-chrome-line)" strokeWidth="5" strokeLinecap="round" />
                        <circle cx={x} cy="114" r="7" fill="var(--err-chrome-line)" />
                    </g>
                ))}
                <path d="M40 130 Q70 160 100 130" stroke="var(--err-chrome-line)" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M100 130 Q130 160 160 130" stroke="var(--err-chrome-line)" strokeWidth="3" fill="none" strokeLinecap="round" />
            </svg>
        </div>
    );
}

export function QueueRightDecor() {
    return (
        <div className="absolute inset-0">
            {/* Waiting dots drifting upward — motion without urgency. */}
            {[
                { size: 12, style: { right: 60, top: "18%", animationDelay: "0s" } },
                { size: 8, style: { right: 110, top: "34%", animationDelay: ".6s" } },
                { size: 14, style: { right: 44, top: "52%", animationDelay: "1.2s" } },
                { size: 9, style: { right: 96, top: "70%", animationDelay: "1.8s" } },
            ].map(({ size, style }, i) => (
                <div
                    key={i}
                    className="absolute rounded-full bg-(--turquoise-foreground)"
                    style={{
                        width: size,
                        height: size,
                        opacity: 0.35,
                        animation: "err-float 5s ease-in-out 1 forwards",
                        ...style,
                    }}
                />
            ))}
        </div>
    );
}

export function TooManyRequestsIllustration() {
    return (
        <div className="relative flex items-center justify-center" style={{ width: 220, height: 220 }}>
            {/* Signal head — red lamp lit, amber and green dark. Fixed semantic
                colours: a traffic signal reads wrong in any other palette. */}
            <div className="relative" style={{ animation: "err-float 4s ease-in-out 1 forwards" }}>
                <div className="flex flex-col items-center gap-2 px-3 py-3 border-2 bg-grey-100 dark:bg-(--bg-surface-3) border-grey-300 dark:border-grey-600 rounded-xl" style={{ width: 62 }}>
                    <div className="w-8 h-8 rounded-full bg-danger-400" style={{ animation: "err-pulse-op 1.6s ease-in-out 3 forwards" }} />
                    <div className="w-8 h-8 rounded-full bg-warn-400/25 dark:bg-warn-400/15" />
                    <div className="w-8 h-8 rounded-full bg-success-400/20 dark:bg-success-400/12" />
                </div>
                <div className="w-3 mx-auto h-9 bg-grey-300 dark:bg-grey-700" />
                <div className="w-12 h-2 mx-auto rounded-full bg-grey-300 dark:bg-grey-700" />
            </div>

            {/* Queued requests, held behind the barrier and drifting in place. */}
            <div className="absolute flex items-center gap-2" style={{ left: 4, top: 104 }}>
                {[0, 1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="rounded-full bg-(--turquoise-foreground)"
                        style={{
                            width: 10,
                            height: 10,
                            opacity: 0.85 - i * 0.18,
                            animation: `err-floatxs 2.4s ease-in-out ${i * 0.25}s 2 forwards`,
                        }}
                    />
                ))}
            </div>

            {/* The barrier itself. */}
            <div className="absolute rounded-full bg-grey-400 dark:bg-grey-600" style={{ left: 76, top: 92, width: 4, height: 36 }} />
        </div>
    );
}
