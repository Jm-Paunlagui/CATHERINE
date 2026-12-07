/* Server-compatible error-page art (no hooks, no handlers, deterministic output). */
import { loopCount, loopDur } from "./shared";

/* ══════════════════════════════════════════════════════════════════════════════
   TERMINAL DECORS  (400)
   ══════════════════════════════════════════════════════════════════════════════ */
export function TerminalLeftDecor() {
    return (
        <div className="absolute inset-0">
            {/* Broken monitor */}
            <div
                className="absolute"
                style={{
                    left: 8,
                    top: "10%",
                    animation: "err-shake 3s ease-in-out 1 forwards",
                }}
            >
                <svg width="150" height="110" viewBox="0 0 150 110" fill="none">
                    <rect x="4" y="4" width="142" height="92" rx="6" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="2" />
                    <rect x="10" y="10" width="130" height="80" rx="3" fill="var(--err-screen)" />
                    {/* Crack lines on screen */}
                    <path d="M60 10 L45 45 L80 90" stroke="var(--err-warn-soft)" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
                    <path d="M45 45 L20 70" stroke="var(--err-warn-soft)" strokeWidth="1" opacity="0.4" strokeLinecap="round" />
                    {/* Screen content */}
                    <text
                        x="16"
                        y="28"
                        fontFamily="monospace"
                        fontSize="7"
                        fill="var(--err-danger)"
                        style={{
                            animation: "err-glitch 4s ease-in-out 1 forwards",
                        }}
                    >
                        ERROR: Malformed request body
                    </text>
                    <text x="16" y="40" fontFamily="monospace" fontSize="7" fill="var(--err-warn-soft)" opacity="0.7">
                        at parseJSON (utils.js:42)
                    </text>
                    <text x="16" y="52" fontFamily="monospace" fontSize="7" fill="var(--err-warn-soft)" opacity="0.5">
                        at Request.handle (app.js:18)
                    </text>
                    <text x="16" y="68" fontFamily="monospace" fontSize="7" fill="var(--err-danger)">
                        ▌
                    </text>
                    {/* Monitor stand */}
                    <rect x="65" y="96" width="20" height="8" rx="2" fill="var(--err-chrome-line)" />
                    <rect x="55" y="104" width="40" height="4" rx="2" fill="var(--err-chrome-line)" />
                </svg>
            </div>

            {/* Falling binary columns */}
            {[0, 1, 2].map((col) => (
                <div
                    key={col}
                    className="absolute overflow-hidden font-mono text-xs leading-5 text-warn-400/50"
                    aria-hidden="true"
                    style={{
                        left: 16 + col * 28,
                        top: "38%",
                        height: 200,
                        animation: `err-code-fall ${loopDur(3 + col * 0.8)}s ${col * 0.6}s linear ${loopCount(3 + col * 0.8)} forwards`,
                    }}
                >
                    {["1", "0", "1", "1", "0", "0", "1", "0", "1", "0", "1"].map((b, i) => (
                        <div key={i} style={{ opacity: 0.3 + (i % 3) * 0.25 }}>
                            {b}
                        </div>
                    ))}
                </div>
            ))}

            {/* Floating error tags */}
            {["NaN", "null", "???", "!err"].map((tag, i) => (
                <div
                    key={i}
                    className="absolute font-mono text-xs font-bold text-warn-500 bg-warn-100/20 border border-warn-400/30 rounded px-2 py-0.5"
                    aria-hidden="true"
                    style={{
                        left: 10 + (i % 2) * 55,
                        top: `${60 + i * 8}%`,
                        animation: `err-drift-${i % 2 === 0 ? "l" : "r"} ${loopDur(2.5 + i * 0.4)}s ${i * 0.3}s ease-in-out ${loopCount(2.5 + i * 0.4)} forwards`,
                    }}
                >
                    {tag}
                </div>
            ))}

            {/* Warning triangle cluster bottom */}
            <div
                className="absolute"
                style={{
                    left: 20,
                    top: "88%",
                    animation: "err-floatxs 3s ease-in-out 1 forwards",
                }}
            >
                <svg width="100" height="40" viewBox="0 0 100 40" fill="none" opacity="0.5">
                    {(
                        [
                            [10, 35, 30],
                            [50, 35, 22],
                            [80, 38, 16],
                        ] as const
                    ).map(([cx, cy, r], i) => (
                        <path
                            key={i}
                            d={`M${cx} ${cy - r * 1.1} L${cx - r} ${cy + r * 0.6} L${cx + r} ${cy + r * 0.6}Z`}
                            fill="none"
                            stroke="var(--err-warn-bright)"
                            strokeWidth="1.8"
                            style={{
                                animation: `err-pulse-op ${loopDur(1.5 + i * 0.5)}s ${i * 0.3}s ease-in-out ${loopCount(1.5 + i * 0.5)} forwards`,
                            }}
                        />
                    ))}
                </svg>
            </div>

            {/* Cascading error scrollback */}
            <div className="absolute overflow-hidden" style={{ left: 8, top: "52%", width: 160, height: 130 }}>
                {["  WARN: body undefined", "  ERR: schema mismatch", "  FATAL: parse failed", "  at Router.handle", "  at Layer.handle", "  at next (/app)", "  {status: 400}"].map((line, i) => (
                    <div
                        key={i}
                        className="font-mono text-xs leading-5 whitespace-nowrap"
                        style={{
                            color: i === 2 ? "var(--err-danger)" : i === 0 ? "var(--err-warn-bright)" : "var(--err-chrome-text)",
                            opacity: 0.5 + (i % 3) * 0.15,
                            animation: `err-drift-l ${loopDur(3 + i * 0.3)}s ${i * 0.2}s ease-in-out ${loopCount(3 + i * 0.3)} forwards`,
                        }}
                    >
                        {line}
                    </div>
                ))}
            </div>

            {/* Glitching progress bar */}
            <div className="absolute" style={{ left: 10, top: "79%" }}>
                <svg width="140" height="20" viewBox="0 0 140 20" fill="none" opacity="0.5">
                    <rect x="0" y="6" width="140" height="8" rx="4" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line)" strokeWidth="1" />
                    <rect
                        x="0"
                        y="6"
                        width="72"
                        height="8"
                        rx="4"
                        fill="var(--err-danger)"
                        style={{
                            animation: "err-static 1.2s ease-in-out 4 forwards",
                        }}
                    />
                    <rect
                        x="72"
                        y="6"
                        width="24"
                        height="8"
                        rx="0"
                        fill="var(--err-warn-bright)"
                        opacity="0.6"
                        style={{
                            animation: "err-static 0.9s 0.3s ease-in-out 5 forwards",
                        }}
                    />
                    <text x="5" y="16" fontFamily="monospace" fontSize="6" fill="var(--err-chrome-text)">
                        PROCESSING... ERR
                    </text>
                </svg>
            </div>

            {/* USB / connector plug */}
            <div
                className="absolute"
                style={{
                    left: 30,
                    top: "95%",
                    animation: "err-bob 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="60" height="30" viewBox="0 0 60 30" fill="none" opacity="0.5">
                    <rect x="0" y="10" width="35" height="10" rx="2" fill="var(--err-chrome-line)" stroke="var(--err-chrome-text)" strokeWidth="1" />
                    <rect x="35" y="6" width="20" height="18" rx="2" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line-2)" strokeWidth="1" />
                    <rect x="38" y="10" width="4" height="5" rx="1" fill="var(--err-chrome-text)" />
                    <rect x="46" y="10" width="4" height="5" rx="1" fill="var(--err-chrome-text)" />
                    <line x1="55" y1="15" x2="60" y2="15" stroke="var(--err-chrome-text)" strokeWidth="1.5" />
                </svg>
            </div>
        </div>
    );
}

export function TerminalRightDecor() {
    const errors = ["undefined", "TypeError", "RangeError", "SyntaxErr", "¿¿¿???"];
    return (
        <div className="absolute inset-0">
            {/* Floating error label cards */}
            {errors.map((label, i) => (
                <div
                    key={i}
                    className="absolute font-mono text-xs font-bold"
                    style={{
                        right: 12 + (i % 2) * 40,
                        top: `${8 + i * 15}%`,
                        animation: `err-drift-${i % 2 === 0 ? "r" : "l"} ${loopDur(2 + i * 0.5)}s ${i * 0.25}s ease-in-out ${loopCount(2 + i * 0.5)} forwards`,
                        color: i === 0 ? "var(--err-danger)" : i === 2 ? "var(--err-warn-bright)" : "var(--err-warn-soft)",
                        opacity: 0.5 + (i % 3) * 0.2,
                    }}
                >
                    <span className="bg-grey-900/80 dark:bg-black/60 border border-warn-400/20 rounded px-2 py-0.5">{label}</span>
                </div>
            ))}

            {/* Large glitch block decoration */}
            <div
                className="absolute"
                style={{
                    right: 5,
                    top: "35%",
                    animation: "err-glitch 3s ease-in-out 1 forwards",
                }}
            >
                <svg width="130" height="80" viewBox="0 0 130 80" fill="none" opacity="0.3">
                    <rect x="0" y="10" width="130" height="12" rx="2" fill="var(--err-warn-bright)" />
                    <rect x="15" y="30" width="100" height="8" rx="2" fill="var(--err-warn-soft)" />
                    <rect x="5" y="46" width="120" height="10" rx="2" fill="var(--err-warn-bright)" opacity="0.6" />
                    <rect x="30" y="62" width="80" height="6" rx="2" fill="var(--err-warn-soft)" opacity="0.4" />
                    {/* Glitch slices */}
                    <rect
                        x="0"
                        y="10"
                        width="40"
                        height="4"
                        rx="0"
                        fill="var(--err-danger)"
                        opacity="0.5"
                        style={{
                            animation: "err-static 1s ease-in-out 5 forwards",
                        }}
                    />
                    <rect
                        x="80"
                        y="30"
                        width="50"
                        height="4"
                        rx="0"
                        fill="var(--err-danger)"
                        opacity="0.4"
                        style={{
                            animation: "err-static 1.3s 0.2s ease-in-out 3 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Confused robot/computer face */}
            <div
                className="absolute"
                style={{
                    right: 20,
                    top: "60%",
                    animation: "err-bob 4s ease-in-out 1 forwards",
                }}
            >
                <svg width="80" height="90" viewBox="0 0 80 90" fill="none">
                    {/* Head */}
                    <rect x="10" y="10" width="60" height="55" rx="8" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line)" strokeWidth="2" />
                    {/* Antenna */}
                    <line x1="40" y1="10" x2="40" y2="2" stroke="var(--err-chrome-text)" strokeWidth="2" />
                    <circle
                        cx="40"
                        cy="2"
                        r="3"
                        fill="var(--err-danger)"
                        style={{
                            animation: "err-pulse-op 1s ease-in-out 5 forwards",
                        }}
                    />
                    {/* X eyes */}
                    <text x="17" y="38" fontFamily="monospace" fontSize="14" fill="var(--err-danger)" fontWeight="bold">
                        X
                    </text>
                    <text x="44" y="38" fontFamily="monospace" fontSize="14" fill="var(--err-danger)" fontWeight="bold">
                        X
                    </text>
                    {/* Squiggly mouth */}
                    <path d="M22 50 C27 46 33 54 40 50 C47 46 53 54 58 50" stroke="var(--err-chrome-text)" strokeWidth="2" fill="none" strokeLinecap="round" />
                    {/* Body */}
                    <rect x="22" y="65" width="36" height="22" rx="4" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line)" strokeWidth="1.5" />
                    {/* Body lights */}
                    <circle
                        cx="30"
                        cy="74"
                        r="3"
                        fill="var(--err-danger)"
                        style={{
                            animation: "err-flicker 1.5s ease-in-out 3 forwards",
                        }}
                    />
                    <circle cx="40" cy="74" r="3" fill="var(--err-chrome-text)" />
                    <circle
                        cx="50"
                        cy="74"
                        r="3"
                        fill="var(--err-warn-bright)"
                        style={{
                            animation: "err-pulse-op 2s ease-in-out 2 forwards",
                        }}
                    />
                    {/* Legs */}
                    <rect x="26" y="87" width="10" height="3" rx="1.5" fill="var(--err-chrome-line)" />
                    <rect x="44" y="87" width="10" height="3" rx="1.5" fill="var(--err-chrome-line)" />
                </svg>
            </div>

            {/* Stack trace waterfall */}
            <div
                className="absolute"
                style={{
                    right: 8,
                    top: "82%",
                    animation: "err-drift-r 3.5s ease-in-out 1 forwards",
                }}
            >
                <svg width="150" height="60" viewBox="0 0 150 60" fill="none" opacity="0.4">
                    {["TypeError: Cannot read", "  at Object.<anon>", "  at Module._compile", "  at Object.Module"].map((t, i) => (
                        <text key={i} x={4 + i * 3} y={10 + i * 13} fontFamily="monospace" fontSize="7" fill={i === 0 ? "var(--err-danger)" : "var(--err-chrome-text)"}>
                            {t}
                        </text>
                    ))}
                </svg>
            </div>

            {/* Binary static bottom */}
            <div className="absolute" style={{ right: 0, top: "92%" }}>
                <svg width="160" height="32" viewBox="0 0 160 32" fill="none" opacity="0.3">
                    {Array.from({ length: 20 }, (_, i) => (
                        <text
                            key={i}
                            x={i * 8}
                            y={12 + (i % 2) * 12}
                            fontFamily="monospace"
                            fontSize="9"
                            fill={i % 3 === 0 ? "var(--err-warn-bright)" : "var(--err-chrome-line)"}
                            style={{
                                animation: `err-static ${loopDur(1 + i * 0.1)}s ${i * 0.05}s ease-in-out ${loopCount(1 + i * 0.1)} forwards`,
                            }}
                        >
                            {i % 2 === 0 ? "1" : "0"}
                        </text>
                    ))}
                </svg>
            </div>

            {/* Network status panel */}
            <div
                className="absolute"
                style={{
                    right: 10,
                    top: "46%",
                    animation: "err-floatxs 4s 1s ease-in-out 1 forwards",
                }}
            >
                <svg width="100" height="55" viewBox="0 0 100 55" fill="none" opacity="0.5">
                    <rect x="0" y="0" width="100" height="55" rx="5" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="1" />
                    <text x="6" y="13" fontFamily="monospace" fontSize="7" fill="var(--err-chrome-text)">
                        NETWORK STATUS
                    </text>
                    <line x1="0" y1="17" x2="100" y2="17" stroke="var(--err-chrome-line)" strokeWidth="0.8" />
                    {(
                        [
                            ["REQ", "400", "var(--err-danger)"],
                            ["BODY", "BAD", "var(--err-warn-bright)"],
                            ["AUTH", "N/A", "var(--err-chrome-text)"],
                        ] as const
                    ).map(([k, v, c], i) => (
                        <g key={i}>
                            <text x="6" y={30 + i * 10} fontFamily="monospace" fontSize="7" fill="var(--err-chrome-text)">
                                {k}
                            </text>
                            <text x="50" y={30 + i * 10} fontFamily="monospace" fontSize="7" fill={c}>
                                {v}
                            </text>
                        </g>
                    ))}
                </svg>
            </div>
        </div>
    );
}

export function BadRequestIllustration() {
    const lines = [
        { text: "POST /api/v1/????", y: 54, glitch: true },
        { text: "Content-Type: ␃␄⏎⌂", y: 74 },
        { text: "{ ¿¿id¿¿: NaN,", y: 94 },
        { text: '  name: "⟨◆☒⟩",', y: 114, glitch: true },
        { text: "  payload: undefined", y: 134 },
        { text: "  ██████: ░░░▓▓▓ }", y: 154 },
    ];

    return (
        <div aria-hidden="true" className="relative" style={{ width: 280, height: 200 }}>
            <div
                className="overflow-hidden border rounded-xl border-warn-400/30 dark:border-warn-400/20 bg-grey-900 dark:bg-black/70"
                style={{
                    width: 280,
                    animation: "err-shake 2.4s ease-in-out 2 forwards",
                }}
            >
                <div className="flex items-center gap-1.5 px-3 py-2 bg-grey-800/80">
                    <span className="w-3 h-3 rounded-full bg-danger-400" />
                    <span className="w-3 h-3 rounded-full bg-warn-400" />
                    <span className="w-3 h-3 rounded-full bg-success-400" />
                    <span className="ml-2 font-mono text-xs text-grey-500">request.json</span>
                </div>
                <div className="px-4 py-3 font-mono text-xs space-y-0.5">
                    {lines.map((l, i) => (
                        <div
                            key={i}
                            className="text-warn-300"
                            aria-hidden="true"
                            style={
                                l.glitch
                                    ? {
                                          animation: `err-glitch 3s ${i * 0.4}s 1 forwards`,
                                      }
                                    : {}
                            }
                        >
                            <span className="mr-2 text-grey-600">{i + 1}</span>
                            {l.text}
                        </div>
                    ))}
                </div>
                <div aria-hidden="true" className="px-4 pb-3 font-mono text-xs text-warn-400" style={{ animation: "err-blink 1s step-end 5 forwards" }}>
                    ▌
                </div>
            </div>
            <div className="absolute px-2 py-1 text-xs text-black rounded-full shadow-lg -top-3 -right-3 bg-warn-400 font-aumovio-bold" style={{ animation: "err-spark 1.5s ease-in-out 3 forwards" }}>
                MALFORMED
            </div>
        </div>
    );
}
