/* Server-compatible error-page art (no hooks, no handlers, deterministic output). */
import { loopCount, loopDur, round2 } from "./shared";

/* ══════════════════════════════════════════════════════════════════════════════
   TIME DECORS  (440)
   ══════════════════════════════════════════════════════════════════════════════ */
export function TimeLeftDecor() {
    return (
        <div className="absolute inset-0">
            {/* Large ornate clock */}
            <div
                className="absolute"
                style={{
                    left: 8,
                    top: "6%",
                    animation: "err-floatxs 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="170" height="170" viewBox="0 0 170 170" fill="none">
                    <defs>
                        <radialGradient id="tm-clock-face" cx="50%" cy="40%">
                            <stop offset="0%" stopColor="var(--err-white)" />
                            <stop offset="100%" stopColor="var(--err-orange-soft)" />
                        </radialGradient>
                    </defs>
                    {/* Outer bezel */}
                    <circle cx="85" cy="85" r="80" fill="none" stroke="var(--err-orange)" strokeWidth="5" opacity="0.5" />
                    <circle cx="85" cy="85" r="74" fill="url(#tm-clock-face)" stroke="var(--err-orange-soft)" strokeWidth="2" opacity="0.9" />
                    {/* Hour markers */}
                    {Array.from({ length: 12 }, (_, i) => {
                        const angle = i * 30 - 90;
                        const r1 = 62,
                            r2 = 70;
                        const x1 = round2(85 + r1 * Math.cos((angle * Math.PI) / 180));
                        const y1 = round2(85 + r1 * Math.sin((angle * Math.PI) / 180));
                        const x2 = round2(85 + r2 * Math.cos((angle * Math.PI) / 180));
                        const y2 = round2(85 + r2 * Math.sin((angle * Math.PI) / 180));
                        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--err-orange)" strokeWidth={i % 3 === 0 ? 3 : 1.5} />;
                    })}
                    {/* Hour hand (stopped) */}
                    <line
                        x1="85"
                        y1="85"
                        x2="85"
                        y2="42"
                        stroke="var(--err-orange)"
                        strokeWidth="5"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "85px 85px",
                            animation: "err-hand-min 60s linear 0.0833 forwards",
                        }}
                    />
                    {/* Minute hand */}
                    <line
                        x1="85"
                        y1="85"
                        x2="115"
                        y2="65"
                        stroke="var(--err-orange)"
                        strokeWidth="3"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "85px 85px",
                            animation: "err-hand-sec 8s linear 0.625 forwards",
                        }}
                    />
                    {/* Second hand (red) */}
                    <line
                        x1="85"
                        y1="85"
                        x2="85"
                        y2="25"
                        stroke="var(--err-danger)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "85px 85px",
                            animation: "err-hand-sec 4s linear 1 forwards",
                        }}
                    />
                    <circle cx="85" cy="85" r="5" fill="var(--err-orange)" />
                    {/* Melting drip bottom */}
                    <path d="M65 159 C65 168 72 173 80 168 C85 173 90 168 95 173 C103 168 108 159 105 159" fill="var(--err-orange-soft)" stroke="var(--err-orange)" strokeWidth="1.5" opacity="0.6" />
                </svg>
            </div>

            {/* Falling calendar pages */}
            {[0, 1, 2].map((i) => (
                <div
                    key={i}
                    className="absolute"
                    style={{
                        left: 20 + i * 30,
                        top: `${52 + i * 10}%`,
                        animation: `err-page-fall ${loopDur(3 + i * 0.8)}s ${i * 0.7}s ease-in ${loopCount(3 + i * 0.8)} forwards`,
                    }}
                >
                    <svg width="40" height="44" viewBox="0 0 40 44" fill="none">
                        <rect x="2" y="8" width="36" height="34" rx="3" fill="white" stroke="var(--err-orange-soft)" strokeWidth="1.5" opacity="0.8" />
                        <rect x="2" y="8" width="36" height="12" rx="3" fill="var(--err-orange)" opacity="0.7" />
                        {/* Rings */}
                        <circle cx="14" cy="8" r="3" fill="none" stroke="var(--err-orange)" strokeWidth="2" />
                        <circle cx="26" cy="8" r="3" fill="none" stroke="var(--err-orange)" strokeWidth="2" />
                        <text x="20" y="31" textAnchor="middle" fontSize="12" fill="var(--err-wood-dark)" fontWeight="bold">
                            {["31", "01", "30"][i]}
                        </text>
                    </svg>
                </div>
            ))}

            {/* Alarm clock bottom */}
            <div
                className="absolute"
                style={{
                    left: 20,
                    top: "84%",
                    animation: "err-shake 1.5s ease-in-out 3 forwards",
                }}
            >
                <svg width="70" height="70" viewBox="0 0 70 70" fill="none">
                    <circle cx="35" cy="38" r="26" fill="var(--err-chrome-3)" stroke="var(--err-orange)" strokeWidth="2.5" />
                    <circle cx="35" cy="38" r="20" fill="var(--err-chrome-2)" />
                    {/* Bell ears */}
                    <path d="M12 20 C8 12 20 8 22 16" fill="none" stroke="var(--err-orange)" strokeWidth="3" strokeLinecap="round" />
                    <path d="M58 20 C62 12 50 8 48 16" fill="none" stroke="var(--err-orange)" strokeWidth="3" strokeLinecap="round" />
                    {/* Hands */}
                    <line
                        x1="35"
                        y1="38"
                        x2="35"
                        y2="24"
                        stroke="var(--err-orange)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "35px 38px",
                            animation: "err-hand-min 30s linear 0.1667 forwards",
                        }}
                    />
                    <line
                        x1="35"
                        y1="38"
                        x2="48"
                        y2="32"
                        stroke="var(--err-orange-soft)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "35px 38px",
                            animation: "err-hand-sec 6s linear 0.8333 forwards",
                        }}
                    />
                    <circle cx="35" cy="38" r="3" fill="var(--err-orange)" />
                    {/* Feet */}
                    <circle cx="25" cy="62" r="5" fill="var(--err-chrome-line)" stroke="var(--err-orange)" strokeWidth="1.5" />
                    <circle cx="45" cy="62" r="5" fill="var(--err-chrome-line)" stroke="var(--err-orange)" strokeWidth="1.5" />
                </svg>
            </div>

            {/* Pocket watch chain */}
            <div
                className="absolute"
                style={{
                    left: 55,
                    top: "5%",
                    animation: "err-floatxs 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="80" height="130" viewBox="0 0 80 130" fill="none" opacity="0.6">
                    {/* Chain links */}
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                        <ellipse key={i} cx="40" cy={10 + i * 14} rx={i % 2 === 0 ? 6 : 4} ry={i % 2 === 0 ? 4 : 6} fill="none" stroke="var(--err-orange)" strokeWidth="1.5" opacity="0.7" />
                    ))}
                    {/* Watch face */}
                    <circle cx="40" cy="118" r="12" fill="var(--err-chrome-3)" stroke="var(--err-orange)" strokeWidth="2" />
                    <circle cx="40" cy="118" r="9" fill="var(--err-chrome-2)" />
                    <line
                        x1="40"
                        y1="118"
                        x2="40"
                        y2="111"
                        stroke="var(--err-orange-soft)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "40px 118px",
                            animation: "err-hand-min 20s linear 0.25 forwards",
                        }}
                    />
                    <line
                        x1="40"
                        y1="118"
                        x2="46"
                        y2="116"
                        stroke="var(--err-orange)"
                        strokeWidth="1"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "40px 118px",
                            animation: "err-hand-sec 5s linear 1 forwards",
                        }}
                    />
                    <circle cx="40" cy="118" r="2" fill="var(--err-orange)" />
                </svg>
            </div>

            {/* Scattered clock numbers */}
            {["1", "2", "3", "4", "5", "6"].map((n, i) => (
                <div
                    key={i}
                    className="absolute select-none font-aumovio-bold text-(--accent)/20"
                    style={{
                        fontSize: [28, 18, 32, 20, 24, 16][i],
                        left: [8, 60, 15, 90, 40, 100][i],
                        top: [`${72 + i * 3}%`, `${65 + i * 2}%`, `${70 + i * 4}%`, `${68 + i * 2}%`, `${74 + i * 2}%`, `${66 + i * 3}%`][i],
                        animation: `err-drift-${i % 2 === 0 ? "l" : "r"} ${loopDur(3 + i * 0.5)}s ${i * 0.3}s ease-in-out ${loopCount(3 + i * 0.5)} forwards`,
                        transform: `rotate(${-20 + i * 8}deg)`,
                    }}
                >
                    {n}
                </div>
            ))}

            {/* Sundial */}
            <div
                className="absolute"
                style={{
                    left: 10,
                    top: "44%",
                    animation: "err-floatxs 5s 2s ease-in-out 1 forwards",
                }}
            >
                <svg width="80" height="55" viewBox="0 0 80 55" fill="none" opacity="0.45">
                    {/* Base ellipse */}
                    <ellipse cx="40" cy="45" rx="36" ry="9" fill="var(--err-wood-dark)" stroke="var(--err-orange)" strokeWidth="1.5" />
                    {/* Shadow rays */}
                    {[0, 20, 40, 60, 80, 100, 120, 140, 160].map((deg, i) => (
                        <line key={i} x1="40" y1="45" x2={round2(40 + 32 * Math.cos(((deg - 90) * Math.PI) / 180))} y2={round2(45 + 8 * Math.sin(((deg - 90) * Math.PI) / 180))} stroke="var(--err-orange)" strokeWidth="0.8" opacity={0.2 + i * 0.06} />
                    ))}
                    {/* Gnomon */}
                    <path d="M40 8 L40 45 L70 45" fill="none" stroke="var(--err-warn-soft)" strokeWidth="2" strokeLinecap="round" />
                </svg>
            </div>
        </div>
    );
}

export function TimeRightDecor() {
    const moonStars = [
        [30, "5%"],
        [55, "12%"],
        [20, "22%"],
        [70, "18%"],
        [45, "32%"],
        [80, "38%"],
        [15, "50%"],
    ];
    return (
        <div className="absolute inset-0">
            {/* Crescent moon */}
            <div
                className="absolute"
                style={{
                    right: 20,
                    top: "5%",
                    animation: "err-floatxs 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="90" height="90" viewBox="0 0 90 90" fill="none">
                    <path d="M55 10 C30 15 12 35 15 58 C18 80 38 92 62 86 C38 85 22 66 24 46 C26 26 42 12 55 10Z" fill="var(--err-warn-soft)" stroke="var(--err-warn-bright)" strokeWidth="1.5" opacity="0.8" />
                </svg>
            </div>

            {/* Stars around moon */}
            {moonStars.map(([right, top], i) => (
                <div
                    key={i}
                    className="absolute"
                    style={{
                        right,
                        top,
                        animation: `err-twinkle ${loopDur(1.4 + i * 0.5)}s ${i * 0.22}s ease-in-out ${loopCount(1.4 + i * 0.5)} forwards`,
                    }}
                >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M6 1 L7 5 L11 5 L8 7.5 L9 11 L6 9 L3 11 L4 7.5 L1 5 L5 5Z" fill="var(--err-warn-soft)" opacity="0.7" />
                    </svg>
                </div>
            ))}

            {/* Hourglass tilted */}
            <div
                className="absolute"
                style={{
                    right: 15,
                    top: "38%",
                    animation: "err-bob 5s ease-in-out 1 forwards",
                    transform: "rotate(15deg)",
                }}
            >
                <svg width="70" height="110" viewBox="0 0 70 110" fill="none">
                    <rect x="5" y="0" width="60" height="8" rx="4" fill="var(--err-orange)" />
                    <rect x="5" y="102" width="60" height="8" rx="4" fill="var(--err-orange)" />
                    {/* Glass shape top */}
                    <path d="M10 8 L60 8 L38 54 L38 56 L32 56 L32 54Z" fill="var(--err-white)" stroke="var(--err-orange-soft)" strokeWidth="1.5" opacity="0.8" />
                    {/* Glass shape bottom */}
                    <path d="M32 56 L38 56 L60 102 L10 102Z" fill="var(--err-white)" stroke="var(--err-orange-soft)" strokeWidth="1.5" opacity="0.8" />
                    {/* Sand (nearly empty top) */}
                    <path d="M10 8 L60 8 L42 38 L28 38Z" fill="var(--err-orange)" opacity="0.4" />
                    {/* Sand (full bottom) */}
                    <path d="M35 58 L58 102 L12 102Z" fill="var(--err-orange)" opacity="0.7" />
                    {/* Sand grain falling */}
                    <circle
                        cx="35"
                        cy="56"
                        r="1.5"
                        fill="var(--err-orange)"
                        style={{
                            animation: "err-drop 0.6s ease-in-out 8 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* EXPIRED badges */}
            {(
                [
                    ["EXPIRED", "68%", 25, -6],
                    ["TIMED OUT", "78%", 10, 4],
                ] as const
            ).map(([text, top, right, rot], i) => (
                <div
                    key={i}
                    className="absolute font-mono font-black text-xs border-2 rounded px-2 py-0.5"
                    style={{
                        right,
                        top,
                        transform: `rotate(${rot}deg)`,
                        borderColor: "var(--err-orange)",
                        color: "var(--err-orange)",
                        opacity: 0.5,
                        animation: `err-pulse-op ${loopDur(2 + i * 0.6)}s ${i * 0.4}s ease-in-out ${loopCount(2 + i * 0.6)} forwards`,
                    }}
                >
                    {text}
                </div>
            ))}

            {/* Floating clock numbers */}
            {["12", "3", "6", "9"].map((n, i) => (
                <div
                    key={i}
                    className="absolute text-2xl select-none font-aumovio-bold text-(--accent)/25"
                    style={{
                        right: [40, 10, 40, 70][i],
                        top: ["88%", "88%", "93%", "88%"][i],
                        animation: `err-drift-${i % 2 === 0 ? "l" : "r"} ${loopDur(3 + i * 0.4)}s ${i * 0.3}s ease-in-out ${loopCount(3 + i * 0.4)} forwards`,
                    }}
                >
                    {n}
                </div>
            ))}

            {/* Timer countdown display */}
            <div
                className="absolute"
                style={{
                    right: 12,
                    top: "55%",
                    animation: "err-floatxs 4s ease-in-out 1 forwards",
                }}
            >
                <svg width="110" height="50" viewBox="0 0 110 50" fill="none" opacity="0.55">
                    <rect x="0" y="0" width="110" height="50" rx="6" fill="var(--err-chrome-2)" stroke="var(--err-orange)" strokeWidth="1.5" />
                    <text x="10" y="30" fontFamily="monospace" fontSize="22" fontWeight="bold" fill="var(--err-orange)" style={{ animation: "err-blink 1s step-end 5 forwards" }}>
                        00:00
                    </text>
                    <text x="75" y="18" fontFamily="monospace" fontSize="8" fill="var(--err-chrome-text)">
                        SESSION
                    </text>
                    <text x="75" y="30" fontFamily="monospace" fontSize="8" fill="var(--err-danger)">
                        EXPIRED
                    </text>
                </svg>
            </div>

            {/* Wristwatch */}
            <div
                className="absolute"
                style={{
                    right: 18,
                    top: "26%",
                    animation: "err-bob 5s 1s ease-in-out 1 forwards",
                }}
            >
                <svg width="60" height="90" viewBox="0 0 60 90" fill="none" opacity="0.6">
                    {/* Band top */}
                    <rect x="20" y="0" width="20" height="22" rx="3" fill="var(--err-chrome-line)" />
                    {[4, 10, 16].map((y) => (
                        <line key={y} x1="20" y1={y} x2="40" y2={y} stroke="var(--err-chrome-line-2)" strokeWidth="0.8" />
                    ))}
                    {/* Watch face */}
                    <circle cx="30" cy="42" r="22" fill="var(--err-chrome-3)" stroke="var(--err-orange)" strokeWidth="2" />
                    <circle cx="30" cy="42" r="18" fill="var(--err-chrome-2)" />
                    {Array.from({ length: 12 }, (_, i) => {
                        const a = ((i * 30 - 90) * Math.PI) / 180;
                        return <circle key={i} cx={round2(30 + 15 * Math.cos(a))} cy={round2(42 + 15 * Math.sin(a))} r={i % 3 === 0 ? 2 : 1} fill="var(--err-orange)" opacity={i % 3 === 0 ? 0.8 : 0.4} />;
                    })}
                    <line
                        x1="30"
                        y1="42"
                        x2="30"
                        y2="30"
                        stroke="var(--err-orange-soft)"
                        strokeWidth="2"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "30px 42px",
                            animation: "err-hand-min 20s linear 0.25 forwards",
                        }}
                    />
                    <line
                        x1="30"
                        y1="42"
                        x2="40"
                        y2="42"
                        stroke="var(--err-orange)"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        style={{
                            transformOrigin: "30px 42px",
                            animation: "err-hand-sec 5s linear 1 forwards",
                        }}
                    />
                    <circle cx="30" cy="42" r="2.5" fill="var(--err-orange)" />
                    {/* Band bottom */}
                    <rect x="20" y="64" width="20" height="26" rx="3" fill="var(--err-chrome-line)" />
                    {[68, 74, 80].map((y) => (
                        <line key={y} x1="20" y1={y} x2="40" y2={y} stroke="var(--err-chrome-line-2)" strokeWidth="0.8" />
                    ))}
                    {/* Buckle */}
                    <rect x="22" y="76" width="16" height="8" rx="2" fill="none" stroke="var(--err-chrome-text)" strokeWidth="1.2" />
                    <line x1="30" y1="76" x2="30" y2="84" stroke="var(--err-chrome-text)" strokeWidth="1" />
                </svg>
            </div>

            {/* Sand timer silhouettes scatter */}
            <div
                className="absolute"
                style={{
                    right: 40,
                    top: "73%",
                    animation: "err-floatxs 5s 2s ease-in-out 1 forwards",
                    transform: "rotate(20deg)",
                }}
            >
                <svg width="28" height="44" viewBox="0 0 28 44" fill="none" opacity="0.35">
                    <rect x="2" y="0" width="24" height="4" rx="2" fill="var(--err-orange)" />
                    <rect x="2" y="40" width="24" height="4" rx="2" fill="var(--err-orange)" />
                    <path d="M4 4 L24 4 L16 22 L16 22 L14 22 L14 22Z" fill="var(--err-orange)" opacity="0.4" />
                    <path d="M14 22 L24 40 L4 40Z" fill="var(--err-orange)" opacity="0.7" />
                </svg>
            </div>
        </div>
    );
}

export function LoginTimeOutIllustration() {
    return (
        <div className="relative flex items-center justify-center" style={{ width: 200, height: 220 }}>
            <div className="relative flex flex-col items-center" style={{ animation: "err-float 3s ease-in-out 1 forwards" }}>
                <div className="w-24 h-3 bg-(--accent) rounded-t-lg" />
                <div
                    className="relative overflow-hidden border-l-2 border-r-2 bg-orange-50 dark:bg-orange-950/40 border-(--accent)/50"
                    style={{
                        width: 96,
                        height: 72,
                        clipPath: "polygon(0 0, 100% 0, 50% 100%, 50% 100%)",
                    }}
                >
                    <div
                        className="absolute bottom-0 left-0 right-0 bg-(--accent)"
                        style={{
                            height: "30%",
                            animation: "err-sand 2s ease-in-out 2 forwards alternate",
                        }}
                    />
                </div>
                <div className="flex flex-col items-center">
                    <div className="w-1 h-4 bg-(--accent)/60" />
                    <div
                        className="w-2 h-2 bg-(--accent) rounded-full"
                        style={{
                            animation: "err-drop 0.8s ease-in-out 6 forwards",
                        }}
                    />
                </div>
                <div
                    className="relative overflow-hidden border-l-2 border-r-2 bg-orange-50 dark:bg-orange-950/40 border-(--accent)/50"
                    style={{
                        width: 96,
                        height: 72,
                        clipPath: "polygon(50% 0, 50% 0, 100% 100%, 0 100%)",
                    }}
                >
                    <div className="absolute bottom-0 left-0 right-0 bg-(--accent) rounded-b" style={{ height: "65%" }} />
                </div>
                <div className="w-24 h-3 bg-(--accent) rounded-b-lg" />
            </div>
            <div
                className="absolute border border-dashed rounded-full border-(--accent)/25"
                style={{
                    width: 190,
                    height: 190,
                    animation: "err-spin-slow 20s linear 0.25 forwards",
                }}
            />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, i) => (
                <div
                    key={deg}
                    className="absolute text-xs font-aumovio-bold text-(--accent)/40"
                    style={{
                        width: 190,
                        height: 190,
                        top: 0,
                        left: 0,
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "center",
                        transform: `rotate(${deg}deg)`,
                        transformOrigin: "center center",
                        position: "absolute",
                        paddingTop: 4,
                    }}
                >
                    {i % 3 === 0 ? "—" : "·"}
                </div>
            ))}
            <div className="absolute px-3 py-1 text-xs text-(--on-accent-text) bg-(--accent) rounded-full -bottom-2 font-aumovio-bold" style={{ animation: "err-pulse-op 1.5s ease-in-out 3 forwards" }}>
                SESSION EXPIRED
            </div>
        </div>
    );
}
