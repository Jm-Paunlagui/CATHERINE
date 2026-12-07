/* Server-compatible error-page art (no hooks, no handlers, deterministic output). */
import { loopCount, loopDur, round2 } from "./shared";

/* ══════════════════════════════════════════════════════════════════════════════
   SPACE DECORS  (404)
   ══════════════════════════════════════════════════════════════════════════════ */
export function SpaceLeftDecor() {
    const stars = [
        [22, "8%"],
        [68, "14%"],
        [12, "28%"],
        [88, "22%"],
        [45, "42%"],
        [80, "50%"],
        [30, "63%"],
        [92, "70%"],
        [18, "85%"],
        [70, "90%"],
        [50, "96%"],
    ];
    return (
        <div className="absolute inset-0">
            {/* Large ringed planet (Saturn-like) */}
            <div
                className="absolute"
                style={{
                    left: -30,
                    top: "12%",
                    animation: "err-float 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="180" height="160" viewBox="0 0 180 160" fill="none">
                    <defs>
                        <radialGradient id="sp-planet" cx="35%" cy="32%">
                            <stop offset="0%" stopColor="var(--err-purple)" />
                            <stop offset="55%" stopColor="var(--err-purple)" />
                            <stop offset="100%" stopColor="var(--err-purple-deep)" />
                        </radialGradient>
                        <linearGradient id="sp-ring1" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="var(--err-purple-soft)" stopOpacity="0" />
                            <stop offset="25%" stopColor="var(--err-purple-soft)" stopOpacity="0.7" />
                            <stop offset="75%" stopColor="var(--err-purple-soft)" stopOpacity="0.7" />
                            <stop offset="100%" stopColor="var(--err-purple-soft)" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id="sp-ring2" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="var(--err-purple-soft)" stopOpacity="0" />
                            <stop offset="50%" stopColor="var(--err-purple-soft)" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="var(--err-purple-soft)" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    {/* Ring shadow behind planet */}
                    <ellipse cx="90" cy="80" rx="86" ry="20" fill="none" stroke="var(--err-purple)" strokeWidth="10" opacity="0.3" />
                    {/* Planet body */}
                    <circle cx="90" cy="80" r="56" fill="url(#sp-planet)" opacity="0.9" />
                    {/* Surface bands */}
                    <ellipse cx="74" cy="64" rx="20" ry="9" fill="rgba(139,92,246,0.25)" />
                    <ellipse cx="100" cy="96" rx="26" ry="8" fill="rgba(99,102,241,0.2)" />
                    {/* Highlight */}
                    <ellipse cx="70" cy="58" rx="16" ry="10" fill="rgba(255,255,255,0.12)" />
                    {/* Rings in front */}
                    <ellipse cx="90" cy="80" rx="86" ry="20" fill="none" stroke="url(#sp-ring1)" strokeWidth="7" />
                    <ellipse cx="90" cy="80" rx="74" ry="16" fill="none" stroke="url(#sp-ring2)" strokeWidth="3.5" />
                </svg>
            </div>

            {/* Constellation */}
            <svg className="absolute" style={{ left: 60, top: "48%" }} width="130" height="110" viewBox="0 0 130 110" fill="none">
                {(
                    [
                        [12, 22],
                        [54, 10],
                        [84, 42],
                        [62, 74],
                        [18, 62],
                        [96, 82],
                        [48, 48],
                    ] as const
                ).map(([x, y], i) => (
                    <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r={i === 2 || i === 4 ? 3 : 2}
                        fill="var(--err-blue-bright)"
                        style={{
                            animation: `err-twinkle ${loopDur(1.4 + i * 0.45)}s ${i * 0.28}s ease-in-out ${loopCount(1.4 + i * 0.45)} forwards`,
                        }}
                    />
                ))}
                <path d="M12 22 L54 10 L84 42 L96 82 M84 42 L62 74 L18 62 L12 22 M54 10 L48 48 L62 74" stroke="var(--err-blue-bright)" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.3" />
            </svg>

            {/* Asteroid 1 */}
            <div
                className="absolute"
                style={{
                    left: 35,
                    top: "72%",
                    animation: "err-wander 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="38" height="26" viewBox="0 0 38 26" fill="none">
                    <path d="M4 13 C4 8 8 3 16 2 C24 1 34 6 36 13 C38 20 32 24 22 25 C12 26 4 18 4 13Z" fill="var(--err-rock)" opacity="0.7" />
                    <circle cx="10" cy="10" r="2.5" fill="var(--err-rock-dark)" opacity="0.8" />
                    <circle cx="24" cy="16" r="2" fill="var(--err-rock-dark)" opacity="0.7" />
                    <circle cx="18" cy="8" r="1.5" fill="var(--err-rock-dark)" opacity="0.6" />
                </svg>
            </div>

            {/* Asteroid 2 */}
            <div
                className="absolute"
                style={{
                    left: 8,
                    top: "83%",
                    animation: "err-wander 5s 1.5s ease-in-out 1 forwards",
                }}
            >
                <svg width="24" height="16" viewBox="0 0 24 16" fill="none">
                    <path d="M2 8 C2 4 5 1 12 1 C19 1 22 5 22 8 C22 11 19 15 12 15 C5 15 2 12 2 8Z" fill="var(--err-rock)" opacity="0.55" />
                    <circle cx="7" cy="6" r="1.5" fill="var(--err-rock-dark)" opacity="0.7" />
                </svg>
            </div>

            {/* Nebula wisp top-left */}
            <div className="absolute" style={{ left: -10, top: "35%" }}>
                <svg width="120" height="70" viewBox="0 0 120 70" fill="none" opacity="0.15">
                    <defs>
                        <radialGradient id="sp-neb1">
                            <stop offset="0%" stopColor="var(--err-purple)" stopOpacity="0.9" />
                            <stop offset="100%" stopColor="var(--err-purple-soft)" stopOpacity="0" />
                        </radialGradient>
                    </defs>
                    <ellipse cx="60" cy="35" rx="58" ry="30" fill="url(#sp-neb1)" />
                </svg>
            </div>

            {/* Satellite */}
            <div
                className="absolute"
                style={{
                    left: 60,
                    top: "30%",
                    animation: "err-wander 5s 1s ease-in-out 1 forwards",
                }}
            >
                <svg width="70" height="50" viewBox="0 0 70 50" fill="none" opacity="0.7">
                    {/* Solar panels */}
                    <rect x="0" y="16" width="22" height="18" rx="2" fill="none" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    {[0, 1, 2].map((i) => (
                        <line key={i} x1={7 + i * 7} y1="16" x2={7 + i * 7} y2="34" stroke="var(--err-blue-soft)" strokeWidth="0.8" opacity="0.5" />
                    ))}
                    <rect x="48" y="16" width="22" height="18" rx="2" fill="none" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    {[0, 1, 2].map((i) => (
                        <line key={i} x1={55 + i * 7} y1="16" x2={55 + i * 7} y2="34" stroke="var(--err-blue-soft)" strokeWidth="0.8" opacity="0.5" />
                    ))}
                    {/* Body */}
                    <rect x="22" y="18" width="26" height="14" rx="3" fill="var(--err-chrome-4)" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    {/* Connector arms */}
                    <line x1="22" y1="25" x2="0" y2="25" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    <line x1="48" y1="25" x2="70" y2="25" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                    {/* Antenna */}
                    <line x1="35" y1="18" x2="35" y2="8" stroke="var(--err-blue-bright)" strokeWidth="1.2" />
                    <circle
                        cx="35"
                        cy="6"
                        r="2.5"
                        fill="var(--err-blue-bright)"
                        style={{
                            animation: "err-pulse-op 1.5s ease-in-out 3 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Comet */}
            <div
                className="absolute"
                style={{
                    left: 5,
                    top: "56%",
                    animation: "err-drift-r 4s 2s ease-in-out 1 forwards",
                }}
            >
                <svg width="100" height="20" viewBox="0 0 100 20" fill="none">
                    <defs>
                        <linearGradient id="sp-comet-l" x1="100%" y1="0%" x2="0%" y2="0%">
                            <stop offset="0%" stopColor="var(--err-star)" />
                            <stop offset="100%" stopColor="var(--err-star)" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <path d="M100 10 L0 10" stroke="url(#sp-comet-l)" strokeWidth="2" opacity="0.5" />
                    <circle cx="98" cy="10" r="4" fill="var(--err-star)" opacity="0.9" />
                    <ellipse cx="94" cy="10" rx="6" ry="3" fill="var(--err-star)" opacity="0.2" />
                </svg>
            </div>

            {/* Space debris / small rocks */}
            {(
                [
                    [14, "95%", 8],
                    [55, "97%", 5],
                    [80, "93%", 6],
                ] as const
            ).map(([left, top, size], i) => (
                <div
                    key={i}
                    className="absolute"
                    style={{
                        left,
                        top,
                        animation: `err-wander ${loopDur(4 + i * 1.5)}s ${i}s ease-in-out ${loopCount(4 + i * 1.5)} forwards`,
                    }}
                >
                    <svg width={size * 2} height={size * 1.4} viewBox={`0 0 ${size * 2} ${size * 1.4}`} fill="none">
                        <ellipse cx={size} cy={size * 0.7} rx={size * 0.9} ry={size * 0.6} fill="var(--err-rock)" opacity="0.55" />
                    </svg>
                </div>
            ))}

            {/* Twinkling stars */}
            {stars.map(([left, top], i) => (
                <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                        left,
                        top,
                        background: "var(--err-star)",
                        width: i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5,
                        height: i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5,
                        animation: `err-twinkle ${loopDur(1.2 + i * 0.4)}s ${i * 0.18}s ease-in-out ${loopCount(1.2 + i * 0.4)} forwards`,
                    }}
                />
            ))}

            {/* Deep space dust lane */}
            <div className="absolute" style={{ left: -20, top: "20%" }}>
                <svg width="140" height="180" viewBox="0 0 140 180" fill="none" opacity="0.08">
                    <defs>
                        <radialGradient id="sp-dust-l">
                            <stop offset="0%" stopColor="var(--err-purple-soft)" stopOpacity="1" />
                            <stop offset="100%" stopColor="var(--err-purple-soft)" stopOpacity="0" />
                        </radialGradient>
                    </defs>
                    <ellipse cx="70" cy="90" rx="70" ry="88" fill="url(#sp-dust-l)" />
                </svg>
            </div>
        </div>
    );
}

export function SpaceRightDecor() {
    const stars = [
        [25, "6%"],
        [62, "12%"],
        [18, "26%"],
        [78, "20%"],
        [40, "38%"],
        [85, "48%"],
        [22, "60%"],
        [60, "68%"],
        [10, "80%"],
        [75, "88%"],
        [45, "94%"],
    ];
    return (
        <div className="absolute inset-0">
            {/* Rocket ship */}
            <div
                className="absolute"
                style={{
                    right: 30,
                    top: "8%",
                    animation: "err-fly 5s ease-in-out 1 forwards",
                }}
            >
                <svg width="58" height="130" viewBox="0 0 58 130" fill="none">
                    <defs>
                        <linearGradient id="sp-rocket-body" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="var(--err-metal-light)" />
                            <stop offset="100%" stopColor="var(--err-metal-light)" />
                        </linearGradient>
                    </defs>
                    {/* Body */}
                    <path d="M29 4 C18 28 14 52 14 72 L44 72 C44 52 40 28 29 4Z" fill="url(#sp-rocket-body)" stroke="var(--err-metal)" strokeWidth="1" />
                    {/* Nose */}
                    <path d="M29 4 C22 18 18 30 18 38 L40 38 C40 30 36 18 29 4Z" fill="var(--err-orange)" />
                    {/* Window */}
                    <circle cx="29" cy="54" r="9" fill="var(--err-blue-bright)" stroke="var(--err-blue-bright)" strokeWidth="2" />
                    <circle cx="29" cy="54" r="5.5" fill="var(--err-blue-soft)" opacity="0.6" />
                    <circle cx="27" cy="52" r="2" fill="white" opacity="0.4" />
                    {/* Left fin */}
                    <path d="M14 72 L2 95 L14 88Z" fill="var(--err-orange)" />
                    {/* Right fin */}
                    <path d="M44 72 L56 95 L44 88Z" fill="var(--err-orange)" />
                    {/* Exhaust */}
                    <path
                        d="M18 72 C21 88 25 100 29 112 C33 100 37 88 40 72Z"
                        fill="var(--err-orange-soft)"
                        opacity="0.85"
                        style={{
                            animation: "err-pulse-op 0.35s ease-in-out 14 forwards",
                        }}
                    />
                    <path
                        d="M22 76 C25 90 27 102 29 112 C31 102 33 90 36 76Z"
                        fill="var(--err-warn-soft)"
                        opacity="0.95"
                        style={{
                            animation: "err-pulse-op 0.28s .08s ease-in-out 17 forwards",
                        }}
                    />
                    <path
                        d="M25 80 C27 92 28 104 29 112 C30 104 31 92 33 80Z"
                        fill="white"
                        opacity="0.6"
                        style={{
                            animation: "err-pulse-op 0.22s .05s ease-in-out 22 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Galaxy spiral */}
            <div
                className="absolute"
                style={{
                    right: 5,
                    top: "38%",
                    animation: "err-spin-slow 40s linear 0.125 forwards",
                    opacity: 0.35,
                }}
            >
                <svg width="110" height="110" viewBox="0 0 110 110" fill="none">
                    <defs>
                        <linearGradient id="sp-galaxy" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="var(--err-purple)" />
                            <stop offset="50%" stopColor="var(--err-purple-soft)" />
                            <stop offset="100%" stopColor="var(--err-purple-soft)" />
                        </linearGradient>
                    </defs>
                    <path d="M55 55 C62 42 76 36 84 48 C92 60 78 74 64 76 C44 80 26 64 30 46 C34 28 56 16 74 24 C92 32 102 56 94 74 C86 92 60 102 42 94" stroke="url(#sp-galaxy)" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.8" />
                    <circle cx="55" cy="55" r="5" fill="white" opacity="0.9" />
                    <circle cx="55" cy="55" r="10" fill="url(#sp-galaxy)" opacity="0.3" />
                    {[0, 60, 120, 180, 240, 300].map((deg, i) => (
                        <circle key={i} cx={round2(55 + 18 * Math.cos((deg * Math.PI) / 180))} cy={round2(55 + 18 * Math.sin((deg * Math.PI) / 180))} r="1.5" fill="white" opacity={0.4 + i * 0.08} />
                    ))}
                </svg>
            </div>

            {/* Orange planet (Mars-like) */}
            <div
                className="absolute"
                style={{
                    right: 55,
                    top: "28%",
                    animation: "err-floatxs 4s ease-in-out 1 forwards",
                }}
            >
                <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
                    <defs>
                        <radialGradient id="sp-mars" cx="35%" cy="32%">
                            <stop offset="0%" stopColor="var(--err-orange-soft)" />
                            <stop offset="100%" stopColor="var(--err-wood-dark)" />
                        </radialGradient>
                    </defs>
                    <circle cx="21" cy="21" r="19" fill="url(#sp-mars)" />
                    <ellipse cx="15" cy="14" rx="6" ry="4" fill="rgba(255,255,255,0.1)" />
                    <ellipse cx="26" cy="26" rx="8" ry="3" fill="rgba(0,0,0,0.15)" />
                </svg>
            </div>

            {/* Small teal planet */}
            <div
                className="absolute"
                style={{
                    right: 18,
                    top: "60%",
                    animation: "err-float 5s 2s ease-in-out 1 forwards",
                }}
            >
                <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
                    <defs>
                        <radialGradient id="sp-teal" cx="35%" cy="32%">
                            <stop offset="0%" stopColor="var(--err-teal)" />
                            <stop offset="100%" stopColor="var(--err-green-deep)" />
                        </radialGradient>
                    </defs>
                    <circle cx="15" cy="15" r="13" fill="url(#sp-teal)" />
                    <ellipse cx="10" cy="10" rx="4" ry="3" fill="rgba(255,255,255,0.12)" />
                </svg>
            </div>

            {/* Shooting star */}
            <div
                className="absolute"
                style={{
                    right: 80,
                    top: "18%",
                    animation: "err-shoot 4s 1.5s ease-in-out 1 forwards",
                }}
            >
                <svg width="50" height="12" viewBox="0 0 50 12" fill="none">
                    <defs>
                        <linearGradient id="sp-shoot" x1="100%" y1="0%" x2="0%" y2="0%">
                            <stop offset="0%" stopColor="white" />
                            <stop offset="100%" stopColor="white" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <path d="M50 6 L0 6" stroke="url(#sp-shoot)" strokeWidth="1.5" />
                    <circle cx="50" cy="6" r="3.5" fill="white" style={{ filter: "blur(1px)" }} />
                </svg>
            </div>

            {/* Second shooting star */}
            <div
                className="absolute"
                style={{
                    right: 40,
                    top: "72%",
                    animation: "err-shoot 5s 3s ease-in-out 1 forwards",
                }}
            >
                <svg width="35" height="8" viewBox="0 0 35 8" fill="none">
                    <defs>
                        <linearGradient id="sp-shoot2" x1="100%" y1="0%" x2="0%" y2="0%">
                            <stop offset="0%" stopColor="var(--err-blue-bright)" />
                            <stop offset="100%" stopColor="var(--err-blue-bright)" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <path d="M35 4 L0 4" stroke="url(#sp-shoot2)" strokeWidth="1.2" />
                    <circle cx="35" cy="4" r="2.5" fill="var(--err-blue-bright)" />
                </svg>
            </div>

            {/* Nebula bottom-right */}
            <div className="absolute" style={{ right: -20, top: "78%" }}>
                <svg width="150" height="90" viewBox="0 0 150 90" fill="none" opacity="0.18">
                    <defs>
                        <radialGradient id="sp-neb2">
                            <stop offset="0%" stopColor="var(--err-purple)" stopOpacity="0.9" />
                            <stop offset="100%" stopColor="var(--err-purple-soft)" stopOpacity="0" />
                        </radialGradient>
                    </defs>
                    <ellipse cx="75" cy="45" rx="72" ry="38" fill="url(#sp-neb2)" />
                </svg>
            </div>

            {/* Stars */}
            {stars.map(([right, top], i) => (
                <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                        right,
                        top,
                        background: "var(--err-star)",
                        width: i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5,
                        height: i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5,
                        animation: `err-twinkle ${loopDur(1.3 + i * 0.38)}s ${i * 0.22}s ease-in-out ${loopCount(1.3 + i * 0.38)} forwards`,
                    }}
                />
            ))}

            {/* Alien planet bottom-right */}
            <div
                className="absolute"
                style={{
                    right: -20,
                    top: "85%",
                    animation: "err-floatxs 5s 1s ease-in-out 1 forwards",
                }}
            >
                <svg width="110" height="80" viewBox="0 0 110 80" fill="none">
                    <defs>
                        <radialGradient id="sp-alien" cx="35%" cy="32%">
                            <stop offset="0%" stopColor="var(--err-green-soft)" />
                            <stop offset="100%" stopColor="var(--err-green-deep)" />
                        </radialGradient>
                        <linearGradient id="sp-alien-ring" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="var(--err-green-soft)" stopOpacity="0" />
                            <stop offset="50%" stopColor="var(--err-green-soft)" stopOpacity="0.6" />
                            <stop offset="100%" stopColor="var(--err-green-soft)" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <ellipse cx="55" cy="45" rx="50" ry="12" fill="none" stroke="url(#sp-alien-ring)" strokeWidth="5" opacity="0.7" />
                    <circle cx="55" cy="45" r="34" fill="url(#sp-alien)" opacity="0.85" />
                    <ellipse cx="44" cy="36" rx="10" ry="7" fill="rgba(255,255,255,0.1)" />
                    <ellipse cx="62" cy="52" rx="14" ry="5" fill="rgba(0,0,0,0.15)" />
                    <ellipse cx="55" cy="45" rx="50" ry="12" fill="none" stroke="url(#sp-alien-ring)" strokeWidth="3" opacity="0.4" />
                </svg>
            </div>

            {/* Space telescope */}
            <div
                className="absolute"
                style={{
                    right: 48,
                    top: "52%",
                    animation: "err-wander 5s 2s ease-in-out 1 forwards",
                }}
            >
                <svg width="55" height="70" viewBox="0 0 55 70" fill="none" opacity="0.65">
                    {/* Main tube */}
                    <rect x="18" y="10" width="20" height="45" rx="3" fill="var(--err-chrome-4)" stroke="var(--err-blue-soft)" strokeWidth="1.2" />
                    {/* Aperture */}
                    <ellipse cx="28" cy="10" rx="12" ry="5" fill="var(--err-chrome-4)" stroke="var(--err-blue-soft)" strokeWidth="1.2" />
                    {/* Solar panel */}
                    <rect x="0" y="22" width="15" height="22" rx="2" fill="none" stroke="var(--err-purple)" strokeWidth="1.2" />
                    {[0, 1, 2].map((i) => (
                        <line key={i} x1={5 + i * 5} y1="22" x2={5 + i * 5} y2="44" stroke="var(--err-purple)" strokeWidth="0.7" opacity="0.5" />
                    ))}
                    <line x1="15" y1="33" x2="18" y2="33" stroke="var(--err-purple)" strokeWidth="1" />
                    {/* Thruster */}
                    <path
                        d="M24 55 L20 65 L28 62 L36 65 L32 55Z"
                        fill="var(--err-orange)"
                        opacity="0.5"
                        style={{
                            animation: "err-pulse-op 0.4s ease-in-out 12 forwards",
                        }}
                    />
                </svg>
            </div>

            {/* Star cluster */}
            <div className="absolute" style={{ right: 5, top: "80%" }}>
                <svg width="90" height="50" viewBox="0 0 90 50" fill="none">
                    {(
                        [
                            [15, 25, 4],
                            [30, 10, 3],
                            [50, 30, 5],
                            [65, 15, 3],
                            [75, 38, 4],
                            [40, 42, 3],
                            [10, 40, 2],
                        ] as const
                    ).map(([cx, cy, r], i) => (
                        <circle
                            key={i}
                            cx={cx}
                            cy={cy}
                            r={r}
                            fill="white"
                            opacity={0.3 + i * 0.08}
                            style={{
                                animation: `err-twinkle ${loopDur(1.2 + i * 0.4)}s ${i * 0.2}s ease-in-out ${loopCount(1.2 + i * 0.4)} forwards`,
                            }}
                        />
                    ))}
                    {/* Cluster glow */}
                    <ellipse cx="44" cy="26" rx="40" ry="22" fill="white" opacity="0.04" />
                </svg>
            </div>

            {/* Space station ring */}
            <div
                className="absolute"
                style={{
                    right: 15,
                    top: "42%",
                    animation: "err-spin-slow 25s linear 0.2 forwards",
                }}
            >
                <svg width="50" height="50" viewBox="0 0 50 50" fill="none" opacity="0.4">
                    <circle cx="25" cy="25" r="20" fill="none" stroke="var(--err-blue-bright)" strokeWidth="2" strokeDasharray="6 4" />
                    <circle cx="25" cy="5" r="4" fill="var(--err-blue-soft)" />
                    <circle cx="25" cy="45" r="4" fill="var(--err-blue-soft)" />
                    <circle cx="5" cy="25" r="4" fill="var(--err-blue-soft)" />
                    <circle cx="45" cy="25" r="4" fill="var(--err-blue-soft)" />
                    <circle cx="25" cy="25" r="5" fill="var(--err-blue-deep)" stroke="var(--err-blue-soft)" strokeWidth="1.5" />
                </svg>
            </div>
        </div>
    );
}

export function PageNotFoundIllustration() {
    return (
        <div className="relative flex items-center justify-center" style={{ width: 220, height: 220 }}>
            {(
                [
                    [20, 30],
                    [180, 20],
                    [40, 160],
                    [190, 150],
                    [100, 10],
                    [160, 90],
                ] as const
            ).map(([cx, cy], i) => (
                <div
                    key={i}
                    className="absolute bg-blue-400 rounded-full"
                    style={{
                        width: i % 2 ? 3 : 2,
                        height: i % 2 ? 3 : 2,
                        left: cx,
                        top: cy,
                        animation: `err-pulse-op ${loopDur(1 + i * 0.3)}s ${i * 0.2}s ease-in-out ${loopCount(1 + i * 0.3)} forwards`,
                    }}
                />
            ))}
            <div className="absolute border border-dashed rounded-full border-blue-400/20" style={{ width: 180, height: 180 }} />
            <div
                className="absolute"
                style={{
                    width: 180,
                    height: 180,
                    animation: "err-orbit 6s linear 0.8333 forwards",
                }}
            >
                <div className="w-5 h-5 rounded-full bg-(--accent) shadow-lg shadow-(--accent)/40 -mt-2.5" />
            </div>
            <div
                className="relative border-2 rounded-full bg-linear-to-br from-blue-300 to-blue-500 dark:from-blue-700 dark:to-blue-900 border-blue-400/40"
                style={{
                    width: 90,
                    height: 90,
                    animation: "err-float 4s ease-in-out 1 forwards",
                }}
            >
                <div className="absolute w-5 h-5 border rounded-full border-blue-400/30 dark:border-blue-300/20" style={{ top: 16, left: 14 }} />
                <div className="absolute w-3 h-3 border rounded-full border-blue-400/30 dark:border-blue-300/20" style={{ top: 44, left: 52 }} />
                <div className="absolute inset-0 flex items-center justify-center text-2xl text-white font-aumovio-bold">?</div>
            </div>
            <div
                className="absolute"
                style={{
                    right: 8,
                    top: 30,
                    animation: "err-wander 5s ease-in-out 1 forwards",
                }}
            >
                <div className="relative">
                    <div className="flex items-center justify-center w-10 h-10 border-2 rounded-full bg-grey-200 dark:bg-grey-700 border-grey-300 dark:border-grey-600">
                        <div className="w-6 h-6 bg-blue-100 border border-blue-300 rounded-full dark:bg-blue-900 dark:border-blue-600" />
                    </div>
                    <div className="w-8 mx-auto -mt-1 border-2 rounded-b-lg h-9 bg-grey-200 dark:bg-grey-700 border-grey-300 dark:border-grey-600" />
                    <div className="absolute w-3 h-2 border rounded-full bg-grey-200 dark:bg-grey-700 border-grey-300 dark:border-grey-600 -left-3 top-10" style={{ transform: "rotate(-20deg)" }} />
                    <div className="absolute w-3 h-2 border rounded-full bg-grey-200 dark:bg-grey-700 border-grey-300 dark:border-grey-600 -right-3 top-10" style={{ transform: "rotate(20deg)" }} />
                </div>
            </div>
        </div>
    );
}
