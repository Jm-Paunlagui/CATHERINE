/* Server-compatible error-page art (no hooks, no handlers, deterministic output). */
import { loopCount, loopDur } from "./shared";

/* ══════════════════════════════════════════════════════════════════════════════
   VAULT DECORS  (401)
   ══════════════════════════════════════════════════════════════════════════════ */
export function VaultLeftDecor() {
    return (
        <div className="absolute inset-0">
            {/* CCTV Camera on bracket */}
            <div
                className="absolute"
                style={{
                    left: 30,
                    top: "12%",
                    animation: "err-shake 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="100" height="80" viewBox="0 0 100 80" fill="none">
                    {/* Wall bracket */}
                    <rect x="40" y="0" width="6" height="30" rx="3" fill="var(--err-chrome-line)" />
                    <path d="M46 22 L70 28" stroke="var(--err-chrome-line)" strokeWidth="4" strokeLinecap="round" />
                    {/* Camera body */}
                    <rect x="60" y="20" width="35" height="20" rx="4" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line-2)" strokeWidth="1.5" />
                    {/* Lens */}
                    <circle cx="64" cy="30" r="8" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="1.5" />
                    <circle cx="64" cy="30" r="5" fill="var(--err-chrome-1)" />
                    <circle cx="64" cy="30" r="3" fill="var(--err-blue-deep)" opacity="0.6" />
                    <circle cx="66" cy="28" r="1.5" fill="white" opacity="0.3" />
                    {/* Record light */}
                    <circle
                        cx="90"
                        cy="26"
                        r="3"
                        fill="var(--err-danger)"
                        style={{
                            animation: "err-blink 1s ease-in-out 5 forwards",
                        }}
                    />
                    {/* Scan beam */}
                    <path
                        d="M64 30 L5 60 L5 80 L64 80Z"
                        fill="var(--err-purple-soft)"
                        opacity="0.04"
                        style={{
                            animation: "err-laser 2s ease-in-out 2 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Laser beam lines */}
            {[25, 40, 55].map((topPct, i) => (
                <div key={i} className="absolute left-0 right-0" style={{ top: `${topPct}%` }}>
                    <svg
                        width="260"
                        height="6"
                        viewBox="0 0 260 6"
                        fill="none"
                        style={{
                            animation: `err-laser ${loopDur(1.8 + i * 0.4)}s ${i * 0.5}s ease-in-out ${loopCount(1.8 + i * 0.4)} forwards`,
                        }}
                    >
                        <line x1="0" y1="3" x2="260" y2="3" stroke="var(--err-danger)" strokeWidth="1.5" opacity="0.4" strokeDasharray="6 4" />
                    </svg>
                </div>
            ))}

            {/* Keypad / security panel */}
            <div
                className="absolute"
                style={{
                    left: 14,
                    top: "62%",
                    animation: "err-floatxs 4s ease-in-out 1 forwards",
                }}
            >
                <svg width="90" height="120" viewBox="0 0 90 120" fill="none">
                    <rect x="5" y="5" width="80" height="110" rx="6" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="1.5" />
                    {/* Screen */}
                    <rect x="12" y="12" width="66" height="26" rx="3" fill="var(--err-screen)" stroke="var(--err-chrome-4)" strokeWidth="1" />
                    <text x="18" y="26" fontFamily="monospace" fontSize="8" fill="var(--err-danger)">
                        ACCESS DENIED
                    </text>
                    {/* Keypad buttons */}
                    {[
                        [1, 2, 3],
                        [4, 5, 6],
                        [7, 8, 9],
                        ["*", 0, "#"],
                    ].map((row, ri) =>
                        row.map((btn, ci) => (
                            <g key={`${ri}-${ci}`}>
                                <rect x={14 + ci * 24} y={46 + ri * 18} width="18" height="13" rx="3" fill={btn === "#" ? "var(--err-danger-strong)" : "var(--err-chrome-4)"} stroke="var(--err-chrome-line)" strokeWidth="0.8" />
                                <text x={20 + ci * 24} y={56 + ri * 18} fontFamily="monospace" fontSize="7" fill={btn === "#" ? "var(--err-danger-soft)" : "var(--err-chrome-text)"} textAnchor="middle">
                                    {btn}
                                </text>
                            </g>
                        )),
                    )}
                </svg>
            </div>

            {/* Tripwire laser grid */}
            <div className="absolute" style={{ left: 0, top: "35%" }}>
                <svg width="280" height="120" viewBox="0 0 280 120" fill="none" opacity="0.15" style={{ animation: "err-laser 2.5s ease-in-out 2 forwards" }}>
                    {[0, 1, 2, 3, 4].map((i) => (
                        <line key={i} x1="0" y1={12 + i * 24} x2="280" y2={12 + i * 24} stroke="var(--err-danger)" strokeWidth="1" strokeDasharray="8 5" />
                    ))}
                    {[0, 1, 2, 3].map((i) => (
                        <line key={i} x1={35 + i * 70} y1="0" x2={35 + i * 70} y2="120" stroke="var(--err-danger)" strokeWidth="0.8" strokeDasharray="6 6" />
                    ))}
                </svg>
            </div>

            {/* Warning tape strip */}
            <div className="absolute" style={{ left: 0, top: "56%", width: 260, overflow: "hidden" }}>
                <svg width="260" height="22" viewBox="0 0 260 22" fill="none">
                    {Array.from({ length: 14 }, (_, i) => (
                        <rect key={i} x={i * 18} y="0" width="10" height="22" rx="0" fill={i % 2 === 0 ? "var(--err-warn-soft)" : "var(--err-stripe-dark)"} opacity="0.55" />
                    ))}
                    <text x="30" y="15" fontFamily="monospace" fontSize="9" fill="var(--err-chrome-2)" fontWeight="bold" opacity="0.7">
                        ⚠ RESTRICTED ZONE ⚠
                    </text>
                </svg>
            </div>

            {/* Footprint detector dots */}
            <div className="absolute" style={{ left: 8, top: "75%" }}>
                <svg width="80" height="50" viewBox="0 0 80 50" fill="none" opacity="0.4">
                    {(
                        [
                            [10, 40, 5],
                            [22, 28, 4],
                            [32, 38, 5],
                            [45, 24, 4],
                            [56, 36, 5],
                            [68, 22, 4],
                        ] as const
                    ).map(([x, y, r], i) => (
                        <circle
                            key={i}
                            cx={x}
                            cy={y}
                            r={r}
                            fill="none"
                            stroke="var(--err-purple-soft)"
                            strokeWidth="1.2"
                            style={{
                                animation: `err-pulse-op ${loopDur(1.5 + i * 0.3)}s ${i * 0.2}s ease-in-out ${loopCount(1.5 + i * 0.3)} forwards`,
                            }}
                        />
                    ))}
                </svg>
            </div>

            {/* ID Badge bottom */}
            <div
                className="absolute"
                style={{
                    left: 22,
                    top: "90%",
                    animation: "err-bob 4s ease-in-out 1 forwards",
                }}
            >
                <svg width="80" height="50" viewBox="0 0 80 50" fill="none" opacity="0.55">
                    <rect x="0" y="0" width="80" height="50" rx="5" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="1.5" />
                    <rect x="10" y="8" width="20" height="20" rx="2" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line-2)" strokeWidth="1" />
                    <circle cx="20" cy="15" r="5" fill="var(--err-chrome-line)" />
                    <rect x="10" y="29" width="20" height="3" rx="1" fill="var(--err-chrome-line)" />
                    <rect x="36" y="10" width="36" height="4" rx="1" fill="var(--err-danger)" opacity="0.6" />
                    <text x="36" y="23" fontFamily="monospace" fontSize="6" fill="var(--err-chrome-text)">
                        ID: ███████
                    </text>
                    <text x="36" y="34" fontFamily="monospace" fontSize="6" fill="var(--err-danger)">
                        REVOKED
                    </text>
                    {/* Lanyard hole */}
                    <circle cx="40" cy="2" r="3" fill="var(--err-chrome-line)" stroke="var(--err-chrome-line-2)" strokeWidth="1" />
                </svg>
            </div>
        </div>
    );
}

export function VaultRightDecor() {
    return (
        <div className="absolute inset-0">
            {/* Giant cracked padlock */}
            <div
                className="absolute"
                style={{
                    right: 10,
                    top: "8%",
                    animation: "err-float 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="110" height="140" viewBox="0 0 110 140" fill="none">
                    <defs>
                        <linearGradient id="vlt-lock" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="var(--err-chrome-line-2)" />
                            <stop offset="100%" stopColor="var(--err-chrome-3)" />
                        </linearGradient>
                    </defs>
                    {/* Shackle */}
                    <path d="M30 60 L30 30 C30 12 80 12 80 30 L80 60" fill="none" stroke="url(#vlt-lock)" strokeWidth="14" strokeLinecap="round" />
                    {/* Body */}
                    <rect x="10" y="55" width="90" height="72" rx="10" fill="url(#vlt-lock)" stroke="var(--err-chrome-line)" strokeWidth="2" />
                    {/* Keyhole */}
                    <circle cx="55" cy="84" r="12" fill="var(--err-screen)" stroke="var(--err-chrome-line-2)" strokeWidth="1.5" />
                    <path d="M50 84 L60 84 L57 106 L53 106Z" fill="var(--err-screen)" />
                    {/* Crack through lock */}
                    <path
                        d="M55 60 L48 80 L60 95 L50 127"
                        stroke="var(--err-danger)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        opacity="0.8"
                        style={{
                            animation: "err-pulse-op 2s ease-in-out 2 forwards",
                        }}
                    />
                    <path d="M48 80 L35 90" stroke="var(--err-danger)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
                    <path d="M60 95 L72 105" stroke="var(--err-danger)" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
                    {/* Rivet details */}
                    {(
                        [
                            [20, 65],
                            [90, 65],
                            [20, 118],
                            [90, 118],
                        ] as const
                    ).map(([cx, cy], i) => (
                        <circle key={i} cx={cx} cy={cy} r="4" fill="var(--err-chrome-line)" stroke="var(--err-chrome-line-2)" strokeWidth="1" />
                    ))}
                </svg>
            </div>

            {/* Fingerprint scan */}
            <div
                className="absolute"
                style={{
                    right: 25,
                    top: "48%",
                    animation: "err-pulse-op 2.5s ease-in-out 2 forwards",
                }}
            >
                <svg width="80" height="80" viewBox="0 0 80 80" fill="none" opacity="0.5">
                    {[8, 14, 20, 26, 32, 38].map((r, i) => (
                        <circle
                            key={i}
                            cx="40"
                            cy="40"
                            r={r}
                            fill="none"
                            stroke="var(--err-purple-soft)"
                            strokeWidth="1.5"
                            strokeDasharray={i % 2 === 0 ? "4 3" : "6 2"}
                            style={{
                                animation: `err-twinkle ${loopDur(1.5 + i * 0.3)}s ${i * 0.2}s ease-in-out ${loopCount(1.5 + i * 0.3)} forwards`,
                            }}
                        />
                    ))}
                    <circle cx="40" cy="40" r="4" fill="var(--err-purple-soft)" opacity="0.8" />
                    {/* Scan line */}
                    <line
                        x1="2"
                        y1="40"
                        x2="78"
                        y2="40"
                        stroke="var(--err-purple-soft)"
                        strokeWidth="1.5"
                        opacity="0.6"
                        style={{
                            animation: "err-laser 1.5s ease-in-out 3 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* CLASSIFIED stamps */}
            {(
                [
                    ["DENIED", "68%", 18],
                    ["REVOKED", "78%", 28],
                ] as const
            ).map(([text, top, right], i) => (
                <div
                    key={i}
                    className="absolute font-mono font-black text-xs border-2 border-danger-400/60 text-danger-400/60 px-2 py-0.5 rounded"
                    aria-hidden="true"
                    style={{
                        right,
                        top,
                        transform: `rotate(${-8 + i * 12}deg)`,
                        animation: `err-pulse-op ${loopDur(2 + i * 0.5)}s ${i * 0.4}s ease-in-out ${loopCount(2 + i * 0.5)} forwards`,
                    }}
                >
                    {text}
                </div>
            ))}

            {/* Warning triangles */}
            <div className="absolute" style={{ right: 15, top: "88%" }}>
                <svg width="120" height="50" viewBox="0 0 120 50" fill="none">
                    {(
                        [
                            [15, 45, 20],
                            [55, 45, 16],
                            [90, 45, 12],
                        ] as const
                    ).map(([cx, cy, r], i) => (
                        <g key={i}>
                            <path
                                d={`M${cx} ${cy - r * 1.1} L${cx - r} ${cy + r * 0.6} L${cx + r} ${cy + r * 0.6}Z`}
                                fill="none"
                                stroke="var(--err-purple-soft)"
                                strokeWidth="1.8"
                                style={{
                                    animation: `err-pulse-op ${loopDur(1.5 + i * 0.4)}s ${i * 0.3}s ease-in-out ${loopCount(1.5 + i * 0.4)} forwards`,
                                }}
                            />
                            <text x={cx} y={cy + 1} textAnchor="middle" fontSize="8" fill="var(--err-purple-soft)" fontWeight="bold">
                                !
                            </text>
                        </g>
                    ))}
                </svg>
            </div>

            {/* Retinal scan eye */}
            <div
                className="absolute"
                style={{
                    right: 20,
                    top: "38%",
                    animation: "err-pulse-op 2s ease-in-out 2 forwards",
                }}
            >
                <svg width="90" height="55" viewBox="0 0 90 55" fill="none" opacity="0.55">
                    <path d="M5 27 C20 5 70 5 85 27 C70 50 20 50 5 27Z" fill="none" stroke="var(--err-purple-soft)" strokeWidth="1.5" />
                    <circle cx="45" cy="27" r="14" fill="none" stroke="var(--err-purple-soft)" strokeWidth="1.5" />
                    <circle cx="45" cy="27" r="8" fill="var(--err-purple-deep)" opacity="0.5" />
                    <circle
                        cx="45"
                        cy="27"
                        r="4"
                        fill="var(--err-purple)"
                        style={{
                            animation: "err-pulse-op 1.5s ease-in-out 3 forwards",
                        }}
                    />
                    {/* Scan lines */}
                    <line x1="5" y1="20" x2="85" y2="20" stroke="var(--err-purple-soft)" strokeWidth="0.8" opacity="0.3" />
                    <line
                        x1="5"
                        y1="27"
                        x2="85"
                        y2="27"
                        stroke="var(--err-purple-soft)"
                        strokeWidth="1"
                        opacity="0.5"
                        style={{
                            animation: "err-laser 1.8s ease-in-out 2 forwards",
                        }}
                    />
                    <line x1="5" y1="34" x2="85" y2="34" stroke="var(--err-purple-soft)" strokeWidth="0.8" opacity="0.3" />
                </svg>
            </div>

            {/* Guard tower silhouette */}
            <div className="absolute" style={{ right: 5, top: "58%" }}>
                <svg width="70" height="90" viewBox="0 0 70 90" fill="none" opacity="0.3">
                    <rect x="25" y="40" width="20" height="50" fill="var(--err-chrome-3)" />
                    <rect x="10" y="25" width="50" height="20" rx="2" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="1" />
                    {/* Battlement */}
                    {[0, 1, 2, 3, 4].map((i) => (
                        <rect key={i} x={10 + i * 10} y="15" width="7" height="12" rx="1" fill="var(--err-chrome-3)" stroke="var(--err-chrome-line)" strokeWidth="1" />
                    ))}
                    {/* Search light beam */}
                    <path
                        d="M35 30 L5 90 L25 90Z"
                        fill="var(--err-warn-soft)"
                        opacity="0.08"
                        style={{
                            animation: "err-laser 2.5s ease-in-out 2 forwards",
                        }}
                    />
                    {/* Light source */}
                    <circle
                        cx="35"
                        cy="30"
                        r="5"
                        fill="var(--err-warn-soft)"
                        opacity="0.4"
                        style={{
                            animation: "err-pulse-op 1s ease-in-out 5 forwards",
                        }}
                    />
                    {/* Window */}
                    <rect
                        x="30"
                        y="56"
                        width="10"
                        height="14"
                        rx="1"
                        fill="var(--err-warn-soft)"
                        opacity="0.3"
                        style={{
                            animation: "err-blink 2s ease-in-out 2 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Electronic fence */}
            <div className="absolute" style={{ right: 0, top: "74%" }}>
                <svg width="140" height="40" viewBox="0 0 140 40" fill="none" opacity="0.35">
                    <line x1="0" y1="15" x2="140" y2="15" stroke="var(--err-chrome-line-2)" strokeWidth="2" />
                    <line x1="0" y1="28" x2="140" y2="28" stroke="var(--err-chrome-line-2)" strokeWidth="1.5" />
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                        <g key={i}>
                            <line x1={20 + i * 20} y1="5" x2={20 + i * 20} y2="38" stroke="var(--err-chrome-line-2)" strokeWidth="2" />
                            <path
                                d={`M${14 + i * 20} 5 L${20 + i * 20} 2 L${26 + i * 20} 5`}
                                fill="none"
                                stroke="var(--err-danger)"
                                strokeWidth="1"
                                style={{
                                    animation: `err-spark ${loopDur(1.5 + i * 0.2)}s ${i * 0.15}s ease-in-out ${loopCount(1.5 + i * 0.2)} forwards`,
                                }}
                            />
                        </g>
                    ))}
                    <text x="4" y="38" fontFamily="monospace" fontSize="6" fill="var(--err-danger)" opacity="0.6">
                        HIGH VOLTAGE
                    </text>
                </svg>
            </div>
        </div>
    );
}

export function UnauthorizedIllustration() {
    return (
        <div className="relative flex items-center justify-center" style={{ width: 200, height: 200 }}>
            <div
                className="absolute border-2 border-dashed rounded-full border-purple-400/30"
                style={{
                    width: 196,
                    height: 196,
                    animation: "err-spin-slow 12s linear 0.4167 forwards",
                }}
            />
            <div
                className="absolute border rounded-full border-purple-400/20"
                style={{
                    width: 160,
                    height: 160,
                    animation: "err-spin-rev 8s linear 0.625 forwards",
                }}
            >
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                    <div
                        key={deg}
                        className="absolute w-2 h-2 rounded-full bg-purple-400/50"
                        style={{
                            top: "50%",
                            left: "50%",
                            transform: `rotate(${deg}deg) translateX(78px) translateY(-50%)`,
                        }}
                    />
                ))}
            </div>
            <div
                className="relative flex items-center justify-center border-4 border-purple-400 rounded-full bg-grey-100 dark:bg-(--bg-surface-3)"
                style={{
                    width: 120,
                    height: 120,
                    animation: "err-float 3.5s ease-in-out 1 forwards",
                }}
            >
                {[0, 45, 90, 135].map((deg) => (
                    <div
                        key={deg}
                        className="absolute bg-purple-400/60"
                        style={{
                            width: 3,
                            height: 52,
                            borderRadius: 2,
                            transform: `rotate(${deg}deg)`,
                            transformOrigin: "50% 50%",
                        }}
                    />
                ))}
                <div className="absolute z-10 flex items-center justify-center w-10 h-10 bg-purple-400 rounded-full shadow-lg shadow-purple-400/40">
                    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                        <circle cx="11" cy="8" r="4" fill="white" />
                        <path d="M8 8 L7 18 H15 L14 8" fill="white" />
                    </svg>
                </div>
            </div>
            <div className="absolute bottom-0 px-3 py-1 text-xs text-white -translate-x-1/2 rounded-full left-1/2 bg-danger-400 font-aumovio-bold" style={{ animation: "err-pulse-op 2s ease-in-out 2 forwards" }}>
                REJECTED
            </div>
        </div>
    );
}
