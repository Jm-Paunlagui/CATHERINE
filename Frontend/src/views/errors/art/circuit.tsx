/* Server-compatible error-page art (no hooks, no handlers, deterministic output). */
import { loopCount, loopDur, round2 } from "./shared";

/* ══════════════════════════════════════════════════════════════════════════════
   CIRCUIT DECORS  (498)
   ══════════════════════════════════════════════════════════════════════════════ */
export function CircuitLeftDecor() {
    return (
        <div className="absolute inset-0">
            {/* PCB circuit board traces */}
            <div className="absolute" style={{ left: 5, top: "5%" }}>
                <svg width="200" height="300" viewBox="0 0 200 300" fill="none" opacity="0.45">
                    {/* Horizontal traces */}
                    <path d="M0 40 L80 40 L80 80 L160 80 L160 120 L200 120" stroke="var(--err-green)" strokeWidth="2" strokeLinecap="round" />
                    <path d="M0 100 L50 100 L50 140 L130 140 L130 100 L200 100" stroke="var(--err-green)" strokeWidth="1.5" strokeDasharray="6 3" />
                    <path d="M0 200 L40 200 L40 160 L100 160 L100 200 L200 200" stroke="var(--err-green)" strokeWidth="2" />
                    <path d="M0 260 L70 260 L70 220 L150 220 L150 260 L200 260" stroke="var(--err-green)" strokeWidth="1.5" strokeDasharray="4 4" />
                    {/* Broken segment (red) */}
                    <path
                        d="M160 80 L160 120"
                        stroke="var(--err-danger)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        style={{
                            animation: "err-flicker 1.5s ease-in-out 3 forwards",
                        }}
                    />
                    {/* Component pads */}
                    {(
                        [
                            [80, 40],
                            [160, 80],
                            [50, 140],
                            [100, 160],
                            [70, 260],
                            [150, 220],
                        ] as const
                    ).map(([x, y], i) => (
                        <rect key={i} x={x - 5} y={y - 5} width="10" height="10" rx="2" fill={i === 1 || i === 5 ? "var(--err-danger)" : "var(--err-green)"} opacity={i === 1 || i === 5 ? 0.8 : 0.6} />
                    ))}
                    {/* IC chip */}
                    <rect x="100" y="180" width="50" height="32" rx="3" fill="none" stroke="var(--err-green-deep)" strokeWidth="2" />
                    {[0, 1, 2, 3, 4].map((i) => (
                        <g key={i}>
                            <line x1={100} y1={184 + i * 5} x2={92} y2={184 + i * 5} stroke="var(--err-green)" strokeWidth="1.5" />
                            <line x1={150} y1={184 + i * 5} x2={158} y2={184 + i * 5} stroke="var(--err-green)" strokeWidth="1.5" />
                        </g>
                    ))}
                    {/* Broken X on chip */}
                    <path
                        d="M110 188 L140 208 M140 188 L110 208"
                        stroke="var(--err-danger)"
                        strokeWidth="1.5"
                        style={{
                            animation: "err-pulse-op 1.5s ease-in-out 3 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Floating hex codes */}
            {["0xA3B2", "FF:EE:00", "0x??", "NUL\x00"].map((hex, i) => (
                <div
                    key={i}
                    className="absolute font-mono text-xs text-danger-400/50"
                    aria-hidden="true"
                    style={{
                        left: 10 + (i % 2) * 45,
                        top: `${62 + i * 8}%`,
                        animation: `err-hexfall ${loopDur(4 + i * 0.5)}s ${i * 0.6}s linear ${loopCount(4 + i * 0.5)} forwards`,
                    }}
                >
                    {hex}
                </div>
            ))}

            {/* Corrupted block cluster */}
            <div
                className="absolute"
                style={{
                    left: 20,
                    top: "87%",
                    animation: "err-corrupt 2s ease-in-out 2 forwards",
                }}
            >
                <svg width="120" height="30" viewBox="0 0 120 30" fill="none">
                    {(
                        [
                            [0, "var(--err-danger)", 0.7],
                            [12, "var(--err-danger-strong)", 0.5],
                            [22, "var(--err-danger)", 0.8],
                            [36, "var(--err-danger-strong)", 0.4],
                            [44, "var(--err-danger)", 0.6],
                            [56, "var(--err-danger-strong)", 0.7],
                            [66, "var(--err-danger)", 0.5],
                            [80, "var(--err-danger-strong)", 0.6],
                            [90, "var(--err-danger)", 0.4],
                            [102, "var(--err-danger-strong)", 0.7],
                        ] as const
                    ).map(([x, col, op], i) => (
                        <rect key={i} x={x} y={5 + (i % 3) * 7} width={8 + (i % 4) * 2} height={10 + (i % 2) * 5} rx="1" fill={col} opacity={op} />
                    ))}
                </svg>
            </div>

            {/* DNA / data helix */}
            <div
                className="absolute"
                style={{
                    left: 50,
                    top: "35%",
                    animation: "err-floatxs 4s ease-in-out 1 forwards",
                }}
            >
                <svg width="60" height="130" viewBox="0 0 60 130" fill="none" opacity="0.5">
                    {Array.from({ length: 9 }, (_, i) => {
                        const y = 8 + i * 14;
                        const x1 = round2(8 + Math.sin(i * 0.8) * 22);
                        const x2 = round2(52 - Math.sin(i * 0.8) * 22);
                        return (
                            <g key={i}>
                                <circle cx={x1} cy={y} r="4" fill={i % 2 === 0 ? "var(--err-danger)" : "var(--err-danger-strong)"} opacity="0.8" />
                                <circle cx={x2} cy={y} r="4" fill={i % 2 === 0 ? "var(--err-danger-strong)" : "var(--err-danger)"} opacity="0.8" />
                                <line x1={x1} y1={y} x2={x2} y2={y} stroke="var(--err-danger)" strokeWidth="1" opacity="0.4" />
                            </g>
                        );
                    })}
                </svg>
            </div>

            {/* Token chip schematic */}
            <div
                className="absolute"
                style={{
                    left: 5,
                    top: "58%",
                    animation: "err-floatxs 5s 1s ease-in-out 1 forwards",
                }}
            >
                <svg width="130" height="80" viewBox="0 0 130 80" fill="none" opacity="0.45">
                    <rect x="35" y="20" width="60" height="40" rx="5" fill="var(--err-chrome-3)" stroke="var(--err-danger)" strokeWidth="1.5" />
                    {/* Pins left */}
                    {[0, 1, 2, 3].map((i) => (
                        <g key={i}>
                            <line x1="10" y1={27 + i * 8} x2="35" y2={27 + i * 8} stroke="var(--err-green)" strokeWidth="1.5" />
                            <rect x="5" y={24 + i * 8} width="6" height="5" rx="1" fill="var(--err-green)" />
                        </g>
                    ))}
                    {/* Pins right */}
                    {[0, 1, 2, 3].map((i) => (
                        <g key={i}>
                            <line x1="95" y1={27 + i * 8} x2="120" y2={27 + i * 8} stroke="var(--err-green)" strokeWidth="1.5" />
                            <rect x="119" y={24 + i * 8} width="6" height="5" rx="1" fill="var(--err-green)" />
                        </g>
                    ))}
                    {/* Inner broken X */}
                    <path
                        d="M48 28 L82 52 M82 28 L48 52"
                        stroke="var(--err-danger)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        style={{
                            animation: "err-pulse-op 1.5s ease-in-out 3 forwards",
                        }}
                    />
                    <text x="52" y="44" fontFamily="monospace" fontSize="8" fill="var(--err-danger)" opacity="0.8">
                        VOID
                    </text>
                </svg>
            </div>

            {/* Error count badge cascade */}
            {["ERR 0x01", "ERR 0xFF", "ERR 0x??"].map((label, i) => (
                <div
                    key={i}
                    className="absolute font-mono text-xs border rounded px-1.5 py-0.5"
                    style={{
                        left: 8 + i * 12,
                        top: `${74 + i * 5}%`,
                        borderColor: "var(--err-danger)",
                        color: "var(--err-danger)",
                        opacity: 0.4,
                        transform: `rotate(${-3 + i * 6}deg)`,
                        animation: `err-drift-l ${loopDur(2.5 + i * 0.4)}s ${i * 0.3}s ease-in-out ${loopCount(2.5 + i * 0.4)} forwards`,
                    }}
                >
                    {label}
                </div>
            ))}
        </div>
    );
}

export function CircuitRightDecor() {
    return (
        <div className="absolute inset-0">
            {/* Falling hex rain */}
            {["3F", "A9", "00", "FF", "B2", "7C", "E1", "44"].map((hex, i) => (
                <div
                    key={i}
                    className="absolute font-mono text-xs font-bold text-danger-400/60"
                    aria-hidden="true"
                    style={{
                        right: 8 + (i % 4) * 18,
                        top: `${i * 12}%`,
                        animation: `err-hexfall ${loopDur(3 + i * 0.6)}s ${i * 0.4}s linear ${loopCount(3 + i * 0.6)} forwards`,
                    }}
                >
                    {hex}
                </div>
            ))}

            {/* Broken barcode */}
            <div
                className="absolute"
                style={{
                    right: 10,
                    top: "30%",
                    animation: "err-static 1.2s ease-in-out 4 forwards",
                }}
            >
                <svg width="120" height="70" viewBox="0 0 120 70" fill="none">
                    {Array.from({ length: 25 }, (_, i) => (
                        <rect key={i} x={i * 4.5} y={8} width={i % 4 === 0 ? 3 : 1.5} height={i === 12 ? 40 : 50} rx="0.5" fill={i === 12 ? "var(--err-danger)" : i % 5 === 0 ? "var(--err-danger-strong)" : "var(--err-chrome-3)"} opacity={i === 12 ? 0.8 : 0.6} />
                    ))}
                    <text x="8" y="66" fontFamily="monospace" fontSize="7" fill="var(--err-chrome-text)">
                        4 8 0 ??? 2 2 X X
                    </text>
                    {/* Glitch slash */}
                    <path d="M0 0 L120 70" stroke="var(--err-danger)" strokeWidth="2" opacity="0.4" />
                </svg>
            </div>

            {/* Error matrix grid */}
            <div
                className="absolute"
                style={{
                    right: 5,
                    top: "55%",
                    animation: "err-corrupt 3s ease-in-out 1 forwards",
                }}
            >
                <svg width="130" height="100" viewBox="0 0 130 100" fill="none">
                    {Array.from({ length: 6 }, (_, row) =>
                        Array.from({ length: 8 }, (_, col) => {
                            const isErr = (row + col) % 3 === 0;
                            return <rect key={`${row}-${col}`} x={col * 16 + 2} y={row * 15 + 2} width="13" height="12" rx="2" fill={isErr ? "var(--err-danger-strong)" : "var(--err-chrome-3)"} opacity={isErr ? 0.7 : 0.3} stroke={isErr ? "var(--err-danger)" : "none"} strokeWidth="0.8" />;
                        }),
                    )}
                    {/* Scanning line */}
                    <line
                        x1="0"
                        y1="50"
                        x2="130"
                        y2="50"
                        stroke="var(--err-danger)"
                        strokeWidth="1.5"
                        opacity="0.5"
                        style={{
                            animation: "err-laser 2s ease-in-out 2 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Warning labels */}
            {["CORRUPTED", "INVALID"].map((label, i) => (
                <div
                    key={i}
                    className="absolute font-mono font-black text-xs border-2 rounded px-2 py-0.5"
                    style={{
                        right: 10 + i * 15,
                        top: `${80 + i * 6}%`,
                        borderColor: "var(--err-danger)",
                        color: "var(--err-danger)",
                        opacity: 0.4,
                        transform: `rotate(${-5 + i * 10}deg)`,
                        animation: `err-pulse-op ${loopDur(2 + i * 0.5)}s ${i * 0.4}s ease-in-out ${loopCount(2 + i * 0.5)} forwards`,
                    }}
                >
                    {label}
                </div>
            ))}

            {/* JWT decode panel */}
            <div
                className="absolute"
                style={{
                    right: 5,
                    top: "42%",
                    animation: "err-floatxs 4s 2s ease-in-out 1 forwards",
                }}
            >
                <svg width="140" height="75" viewBox="0 0 140 75" fill="none" opacity="0.5">
                    <rect x="0" y="0" width="140" height="75" rx="5" fill="var(--err-chrome-2)" stroke="var(--err-chrome-line)" strokeWidth="1" />
                    <rect x="0" y="0" width="140" height="16" rx="5" fill="var(--err-chrome-3)" />
                    <text x="6" y="11" fontFamily="monospace" fontSize="7" fill="var(--err-chrome-text)">
                        JWT PAYLOAD
                    </text>
                    <text x="6" y="25" fontFamily="monospace" fontSize="6" fill="var(--err-danger)">
                        {"{"}
                    </text>
                    <text x="12" y="35" fontFamily="monospace" fontSize="6" fill="var(--err-warn-bright)">
                        "sub": "███████",
                    </text>
                    <text x="12" y="44" fontFamily="monospace" fontSize="6" fill="var(--err-warn-bright)">
                        "exp": <tspan fill="var(--err-danger)">INVALID</tspan>,
                    </text>
                    <text x="12" y="53" fontFamily="monospace" fontSize="6" fill="var(--err-warn-bright)">
                        "sig": "???",
                    </text>
                    <text x="6" y="62" fontFamily="monospace" fontSize="6" fill="var(--err-danger)">
                        {"}"} ← TAMPERED
                    </text>
                    <line x1="0" y1="67" x2="140" y2="67" stroke="var(--err-chrome-line)" strokeWidth="0.8" />
                    <text x="5" y="73" fontFamily="monospace" fontSize="6" fill="var(--err-danger)">
                        SIGNATURE MISMATCH
                    </text>
                </svg>
            </div>

            {/* Falling crypto symbols */}
            {["🔑", "🔐", "🔒", "⚠️"].map((sym, i) => (
                <div
                    key={i}
                    className="absolute text-sm select-none"
                    style={{
                        right: 8 + i * 22,
                        top: `${10 + i * 8}%`,
                        opacity: 0.25 + i * 0.08,
                        animation: `err-hexfall ${loopDur(4 + i * 0.7)}s ${i * 0.5}s linear ${loopCount(4 + i * 0.7)} forwards`,
                    }}
                >
                    {sym}
                </div>
            ))}

            {/* Network packet loss visual */}
            <div className="absolute" style={{ right: 8, top: "68%" }}>
                <svg width="130" height="35" viewBox="0 0 130 35" fill="none" opacity="0.45">
                    {/* Packet flow with gaps */}
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                        <rect key={i} x={i * 18} y="10" width="12" height="14" rx="2" fill={i === 2 || i === 4 ? "var(--err-danger)" : "var(--err-chrome-3)"} stroke={i === 2 || i === 4 ? "var(--err-danger)" : "var(--err-chrome-line)"} strokeWidth="1" opacity={i === 2 || i === 4 ? 0.3 : 0.7} />
                    ))}
                    <text x="0" y="32" fontFamily="monospace" fontSize="6" fill="var(--err-chrome-text)">
                        PKT LOSS: 28.5%
                    </text>
                    {/* Arrow */}
                    <path d="M125 17 L130 17 M128 14 L130 17 L128 20" stroke="var(--err-chrome-text)" strokeWidth="1" fill="none" />
                </svg>
            </div>
        </div>
    );
}

export function InvalidTokenIllustration() {
    return (
        <div className="relative flex items-center justify-center" style={{ width: 220, height: 200 }}>
            <div
                className="absolute"
                style={{
                    left: 30,
                    top: 30,
                    animation: "err-drift-l 2.5s ease-in-out 2 forwards",
                }}
            >
                <svg width="70" height="70" viewBox="0 0 70 70" fill="none">
                    <circle cx="35" cy="35" r="24" stroke="var(--err-danger)" strokeWidth="5" strokeDasharray="8 3" opacity=".8" />
                    <circle cx="35" cy="35" r="14" stroke="var(--err-danger)" strokeWidth="3" opacity=".4" />
                    <path d="M35 11 L32 25 L38 35 L30 50" stroke="var(--err-danger)" strokeWidth="2" strokeLinecap="round" opacity=".9" />
                </svg>
            </div>
            <div
                className="absolute"
                style={{
                    right: 20,
                    bottom: 30,
                    animation: "err-drift-r 3s ease-in-out 1 forwards",
                }}
            >
                <svg width="100" height="50" viewBox="0 0 100 50" fill="none">
                    <rect x="0" y="20" width="60" height="10" rx="2" fill="var(--err-danger)" opacity=".7" />
                    <rect x="12" y="12" width="8" height="8" rx="1" fill="var(--err-danger)" opacity=".8" />
                    <rect x="28" y="12" width="8" height="8" rx="1" fill="var(--err-danger)" opacity=".6" />
                    <rect x="42" y="12" width="8" height="8" rx="1" fill="var(--err-danger)" opacity=".7" />
                    <path d="M60 18 L68 22 L63 26 L72 30" stroke="var(--err-danger)" strokeWidth="2" strokeLinecap="round" opacity=".6" />
                    <rect
                        x="72"
                        y="16"
                        width="22"
                        height="14"
                        rx="2"
                        fill="var(--err-danger)"
                        opacity=".3"
                        style={{
                            animation: "err-static 1.5s ease-in-out 3 forwards",
                        }}
                    />
                </svg>
            </div>
            <div
                className="absolute border rounded-full bg-danger-400/15 border-danger-400/30"
                style={{
                    width: 90,
                    height: 90,
                    animation: "err-pulse-op 1.8s ease-in-out 2 forwards",
                }}
            >
                <div
                    className="absolute border rounded-full inset-4 bg-danger-400/20 border-danger-400/40"
                    style={{
                        animation: "err-pulse-op 1.8s .4s ease-in-out 2 forwards",
                    }}
                />
            </div>
            {["0xA3", "FF", "??", "NaN", "err"].map((t, i) => (
                <div
                    key={i}
                    className="absolute font-mono text-xs text-danger-400/60 font-aumovio-bold"
                    aria-hidden="true"
                    style={{
                        top: [10, 60, 140, 20, 160][i],
                        left: [120, 160, 140, 60, 40][i],
                        animation: `err-${i % 2 ? "drift-l" : "drift-r"} ${loopDur(2 + i * 0.3)}s ${i * 0.2}s ease-in-out ${loopCount(2 + i * 0.3)} forwards`,
                        transform: `rotate(${[-15, 20, -10, 25, -5][i]}deg)`,
                    }}
                >
                    {t}
                </div>
            ))}
            <div aria-hidden="true" className="absolute bottom-0 px-3 py-1 text-xs -translate-x-1/2 border rounded-md left-1/2 bg-danger-100 dark:bg-danger-400/15 border-danger-400/30 text-danger-400 font-aumovio-bold whitespace-nowrap">
                VERIFICATION FAILED
            </div>
        </div>
    );
}
