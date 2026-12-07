/* Server-compatible error-page art (no hooks, no handlers, deterministic output). */

/* ══════════════════════════════════════════════════════════════════════════════
   SERVER DECORS  (523)
   ══════════════════════════════════════════════════════════════════════════════ */
export function ServerLeftDecor() {
    return (
        <div className="absolute inset-0">
            {/* Construction scaffolding */}
            <div className="absolute" style={{ left: 0, top: "0%" }}>
                <svg width="180" height="260" viewBox="0 0 180 260" fill="none" opacity="0.55">
                    {/* Vertical poles */}
                    <line x1="30" y1="0" x2="30" y2="260" stroke="var(--err-wood-dark)" strokeWidth="6" strokeLinecap="round" />
                    <line x1="140" y1="0" x2="140" y2="260" stroke="var(--err-wood-dark)" strokeWidth="6" strokeLinecap="round" />
                    {/* Horizontal crossbars */}
                    {[30, 90, 150, 210].map((y) => (
                        <line key={y} x1="30" y1={y} x2="140" y2={y} stroke="var(--err-wood-dark)" strokeWidth="5" strokeLinecap="round" />
                    ))}
                    {/* Diagonal braces */}
                    <line x1="30" y1="30" x2="140" y2="90" stroke="var(--err-wood)" strokeWidth="3" opacity="0.7" />
                    <line x1="140" y1="90" x2="30" y2="150" stroke="var(--err-wood)" strokeWidth="3" opacity="0.7" />
                    <line x1="30" y1="150" x2="140" y2="210" stroke="var(--err-wood)" strokeWidth="3" opacity="0.7" />
                    {/* Warning stripe bars */}
                    {[30, 90, 150].map((y, i) => (
                        <g key={i}>
                            {Array.from({ length: 8 }, (_, j) => (
                                <rect key={j} x={30 + j * 14} y={y - 3} width="7" height="8" fill={j % 2 === 0 ? "var(--err-warn-soft)" : "var(--err-stripe-dark)"} opacity="0.8" />
                            ))}
                        </g>
                    ))}
                </svg>
            </div>

            {/* Hard hat */}
            <div
                className="absolute"
                style={{
                    left: 28,
                    top: "52%",
                    animation: "err-bob 4s ease-in-out 1 forwards",
                }}
            >
                <svg width="80" height="58" viewBox="0 0 80 58" fill="none">
                    <path d="M8 38 C8 20 16 6 40 4 C64 6 72 20 72 38Z" fill="var(--err-warn-soft)" stroke="var(--err-warn-bright)" strokeWidth="2" />
                    <rect x="4" y="36" width="72" height="14" rx="7" fill="var(--err-warn-soft)" stroke="var(--err-warn-bright)" strokeWidth="2" />
                    {/* Stripe */}
                    <path d="M14 22 L66 22" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
                    {/* Vent holes */}
                    <circle cx="35" cy="14" r="3" fill="var(--err-warn-bright)" opacity="0.5" />
                    <circle cx="45" cy="14" r="3" fill="var(--err-warn-bright)" opacity="0.5" />
                </svg>
            </div>

            {/* Floating tools */}
            {/* Wrench */}
            <div
                className="absolute"
                style={{
                    left: 15,
                    top: "70%",
                    animation: "err-wander 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="50" height="50" viewBox="0 0 50 50" fill="none">
                    <path d="M35 6 C42 6 46 12 44 18 L28 34 L20 42 C16 46 10 46 6 42 C2 38 2 32 6 28 L14 20 L30 4 C31 5 33 6 35 6Z" fill="var(--err-chrome-line-2)" stroke="var(--err-chrome-text)" strokeWidth="1.5" />
                    <circle cx="10" cy="38" r="5" fill="var(--err-chrome-line)" stroke="var(--err-chrome-text)" strokeWidth="1.5" />
                    <circle cx="38" cy="10" r="5" fill="var(--err-chrome-line)" stroke="var(--err-chrome-text)" strokeWidth="1.5" />
                </svg>
            </div>

            {/* Warning cone */}
            <div
                className="absolute"
                style={{
                    left: 45,
                    top: "82%",
                    animation: "err-shake 3s ease-in-out 1 forwards",
                }}
            >
                <svg width="50" height="60" viewBox="0 0 50 60" fill="none">
                    <path d="M25 4 L44 55 H6Z" fill="var(--err-orange)" stroke="var(--err-orange)" strokeWidth="2" />
                    <rect x="6" y="43" width="38" height="7" rx="3" fill="var(--err-orange)" stroke="var(--err-orange)" strokeWidth="1.5" />
                    {/* White stripes */}
                    <path d="M14 30 L36 30" stroke="white" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
                </svg>
            </div>

            {/* Blueprint scroll */}
            <div
                className="absolute"
                style={{
                    left: 5,
                    top: "36%",
                    animation: "err-floatxs 5s 1s ease-in-out 1 forwards",
                }}
            >
                <svg width="130" height="90" viewBox="0 0 130 90" fill="none" opacity="0.5">
                    {/* Paper */}
                    <rect x="10" y="5" width="110" height="78" rx="3" fill="var(--err-chrome-4)" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    {/* Grid lines */}
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                        <line key={`h${i}`} x1="10" y1={18 + i * 12} x2="120" y2={18 + i * 12} stroke="var(--err-blue-soft)" strokeWidth="0.5" opacity="0.3" />
                    ))}
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                        <line key={`v${i}`} x1={22 + i * 16} y1="5" x2={22 + i * 16} y2="83" stroke="var(--err-blue-soft)" strokeWidth="0.5" opacity="0.3" />
                    ))}
                    {/* Server drawing */}
                    <rect x="30" y="25" width="50" height="35" rx="2" fill="none" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    {[0, 1, 2].map((i) => (
                        <rect key={i} x="34" y={29 + i * 10} width="42" height="7" rx="1" fill="none" stroke="var(--err-blue-soft)" strokeWidth="1" />
                    ))}
                    <text x="15" y="14" fontFamily="monospace" fontSize="7" fill="var(--err-blue-soft)">
                        SERVER BLUEPRINT
                    </text>
                    {/* X through it */}
                    <path d="M30 25 L80 60 M80 25 L30 60" stroke="var(--err-danger)" strokeWidth="2" opacity="0.5" />
                    {/* Roll */}
                    <ellipse cx="10" cy="44" rx="5" ry="39" fill="var(--err-chrome-4)" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    <ellipse cx="120" cy="44" rx="5" ry="39" fill="var(--err-chrome-4)" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                </svg>
            </div>

            {/* Danger stripes bottom */}
            <div className="absolute" style={{ left: 0, top: "94%", overflow: "hidden", width: 180 }}>
                <svg width="180" height="18" viewBox="0 0 180 18" fill="none">
                    {Array.from({ length: 12 }, (_, i) => (
                        <rect key={i} x={i * 15} y="0" width="9" height="18" rx="0" fill={i % 2 === 0 ? "var(--err-warn-soft)" : "var(--err-chrome-2)"} opacity="0.6" />
                    ))}
                </svg>
            </div>
        </div>
    );
}
