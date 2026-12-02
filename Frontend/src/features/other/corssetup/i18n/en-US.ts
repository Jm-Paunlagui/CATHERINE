/** CORS Setup page copy, source locale. Code sample bodies remain in the page component. */
import type { AppPath } from "@/lib/navigation/types";

const text = {
    sections: {
        overview: "Overview",
        lanIp: "Use Your LAN IP",
        findIp: "Find Your IP",
        configure: "Configure CORS",
        howItWorks: "How CORS Resolves",
        allowed: "Methods & Headers",
        production: "Production Hardening",
        troubleshooting: "Troubleshooting",
        next: "Where to Go Next",
    },
    hero: {
        kicker: "Getting Started",
        titleLead: "CORS",
        titleSuffix: "Setup",
        summary: "CATHERINE binds to **all network interfaces** by default — so you reach it at your machine's **LAN IP**, not `localhost`. This page shows how to wire the frontend, the API base URL, and the backend's `CORS_ORIGINS` so the browser is allowed to talk to the API.",
        badges: ["HOST=0.0.0.0", "allowedDevOrigins", "Credentialed CORS", "CWE-942 guarded"],
    },
    lanIp: {
        title: "Use Your LAN IP, Not localhost",
        intro: "Both servers listen on every interface (backend `HOST=0.0.0.0`; `next dev` runs without `-H`), so the app is reachable from other devices on your network at your machine's IP — e.g. frontend `http://192.168.0.193:5173`, API `http://192.168.0.193:2108`. `localhost` only works on the host machine itself.",
        cards: {
            backend: {
                title: "Backend — HOST=0.0.0.0",
                body: "Express listens on every interface (Backend/.env). Reachable at http://<your-lan-ip>:2108.",
            },
            frontend: {
                title: "Frontend — next dev on port 5173",
                body: "The Next.js dev server listens on every interface and prints a Network URL. The page loads at http://<your-lan-ip>:5173 — but dev resources need allowedDevOrigins (below).",
            },
        },
        backendEnvTitle: "Backend/.env",
        devOriginsIntro:
            "Next.js 16 blocks cross-origin access to its dev resources (`/_next/*`, the hot-reload WebSocket) from any host other than `localhost` — they answer `403` and the terminal warns `Blocked cross-origin request to Next.js dev resource`. When you open the dev server via your LAN IP, add that host to `allowedDevOrigins` in `Frontend/next.config.ts` (hostnames only — no scheme, no port; `*` matches one segment), then restart `bun run dev`. It only affects `next dev`; the static export is unaffected.",
        nextConfigTitle: "Frontend/next.config.ts",
    },
    findIp: {
        title: "Find Your Machine's IP",
        intro: "Easiest: start the frontend — `next dev` prints the **Network** URL. Or look it up directly.",
        devOutputTitle: "bun run dev — Next.js output",
        lookupTitle: "Look it up directly",
        calloutTitle: "Your IP may change",
        callout: "A DHCP-assigned LAN IP can change on reconnect. For a stable address, set a static IP or a DHCP reservation on your router, then use that everywhere below.",
    },
    configure: {
        title: "Configure CORS for Your IP",
        intro: "Two settings must point at your LAN IP. Replace `192.168.0.193` with **your** IP from the step above.",
        frontendStep: "1 — Point the frontend at the API IP",
        frontendEnvTitle: "Frontend/.env",
        backendStep: "2 — Allow the frontend origin on the backend",
        origins: "`CORS_ORIGINS` is a comma-separated allow-list of **browser origins** (scheme + host + port, no path). Add the IP origin you actually load the app from.",
        backendEnvTitle: "Backend/.env",
        restartTitle: "Restart after editing .env",
        restart: "The backend reads `Backend/.env` at startup — restart it after editing. `NEXT_PUBLIC_*` values are inlined into the bundle when `next dev` starts (and at `next build`), so restart `bun run dev` — or rebuild — after editing `Frontend/.env`.",
    },
    resolve: {
        title: "How an Origin Is Resolved",
        intro: "`CorsMiddleware` checks each request's `Origin` header in order:",
        decisions: ["No `Origin` header (same-origin requests, curl, server-to-server) → **allowed**.", "Origin is listed in `CORS_ORIGINS` → **allowed**.", "Origin matches a dynamic pattern (below) → **allowed**.", "Otherwise → **blocked** and logged (`CORS: origin blocked — …`)."],
        patternsTitle: "Dynamic patterns",
        patterns: {
            loopback: { name: "localhost · 127.0.0.1", value: "Loopback — always allowed (any port), in every environment." },
            privateRanges: {
                name: "192.168.x.x · 10.x.x.x · 172.16–31.x.x",
                value: "Private (RFC-1918) ranges — allowed in development, or when CORS_ALLOW_BROAD_PATTERNS=true. This is why your LAN IP works automatically in dev.",
            },
            intranetTlds: {
                name: "*.local · *.lan · *.corp · *.vpn · *.internal",
                value: "Intranet TLDs — same rule: development or explicit opt-in only.",
            },
        },
        developmentTitle: "In development, your LAN IP just works",
        development: "With `NODE_ENV=development`, the `192.168.x.x` pattern already allows `http://192.168.0.193:5173` without touching `CORS_ORIGINS`. You still add it explicitly for production (next section).",
    },
    allowed: {
        title: "Allowed Methods & Headers",
        intro: "The defaults baked into `CorsMiddleware` (override per-instance via constructor options):",
        rows: {
            credentials: { name: "credentials", value: "true — cookies and the Authorization header are allowed (required for the HTTP-only JWT cookie)." },
            methods: { name: "methods", value: "GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD" },
            allowedHeaders: { name: "allowedHeaders", value: "Content-Type, Authorization, X-CSRF-Token, X-Request-ID, X-Requested-With, X-Client-Username, X-Client-Id, Accept, Accept-Encoding, Accept-Language, Cache-Control" },
            exposedHeaders: { name: "exposedHeaders", value: "X-Request-ID, X-Response-Time, X-CSRF-Token, Content-Disposition, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset" },
            maxAge: { name: "maxAge", value: "86400s — browsers cache the preflight (OPTIONS) result for 24h." },
            optionsSuccessStatus: { name: "optionsSuccessStatus", value: "200 — preflight responses return 200." },
        },
    },
    production: {
        title: "Production Hardening",
        intro: "In production the broad private-network patterns are a risk (**CWE-942: Permissive Cross-domain Policy**) — an attacker on the same network segment could otherwise be trusted. So:",
        items: {
            disableBroadPatterns: {
                title: "NODE_ENV=production disables broad patterns",
                body: "Only CORS_ORIGINS (explicit) + loopback are honoured. Every real frontend origin must be listed.",
            },
            exactOrigins: {
                title: "List exact origins",
                body: "Add each scheme+host+port you serve the UI from, e.g. https://app.example.com or http://192.168.0.193:5173.",
            },
            optInPatterns: {
                title: "CORS_ALLOW_BROAD_PATTERNS=true re-enables broad patterns",
                body: "Opt-in escape hatch for trusted intranets only — never for internet-facing deployments.",
            },
        },
        envTitle: "Backend/.env (production)",
        wildcardTitle: "Never use a wildcard with credentials",
        wildcard: "Because `credentials: true`, the API echoes the specific allowed origin — it must never be `*`. Always allow-list exact origins in production.",
    },
    troubleshooting: {
        title: "Troubleshooting",
        items: {
            blockedOrigin: {
                symptom: 'Browser console: "Origin … not allowed by CORS"',
                fix: "The exact origin (scheme + host + port) isn't allowed. Add it to CORS_ORIGINS, or confirm you're on a private-network IP in development.",
            },
            failedApiCalls: {
                symptom: "UI loads but every API call fails",
                fix: "NEXT_PUBLIC_API_BASE_URL in Frontend/.env points at the wrong host/port. It must be http://<your-lan-ip>:2108/api/v1/ (with the trailing slash).",
            },
            otherDevice: {
                symptom: "Works on localhost, fails from another device",
                fix: "You opened the UI at the LAN IP but CORS_ORIGINS only lists localhost. Add the http://<your-lan-ip>:5173 origin.",
            },
            devOriginBlocked: {
                symptom: 'Terminal: "Blocked cross-origin request to Next.js dev resource" (no hot reload via the LAN IP)',
                fix: "The host you opened the dev server from is not in allowedDevOrigins. Add the hostname (e.g. 192.168.0.193, no scheme or port) to allowedDevOrigins in Frontend/next.config.ts and restart bun run dev.",
            },
            envNotUpdated: {
                symptom: "Changed .env but nothing changed",
                fix: "Restart the backend after editing Backend/.env. NEXT_PUBLIC_* values are inlined when next dev starts or at build time — restart bun run dev (or rebuild) after editing Frontend/.env.",
            },
            missingSession: {
                symptom: "Login succeeds but session/cookie missing",
                fix: "Credentialed CORS needs an exact origin (not *). CATHERINE sets credentials: true and echoes the matched origin — make sure the origin is allow-listed, not pattern-skipped in production.",
            },
        },
    },
    next: {
        title: "Where to Go Next",
        items: {
            gettingStarted: { label: "Getting Started", to: "/about/getting-started" as AppPath, desc: "Full setup — prerequisites, secrets, and running the app." },
            databaseConnection: { label: "Database Connection", to: "/about/database-connection" as AppPath, desc: "Connection registry, pools, and the built-in ORM." },
            envReference: { code: "Backend/.env.example", desc: "The CORS section — CORS_ORIGINS and CORS_ALLOW_BROAD_PATTERNS." },
            middlewareReference: { code: "Backend/src/middleware/security/CorsMiddleware.ts", desc: "The network-aware CORS implementation." },
        },
    },
    footer: "CATHERINE Template · Network-aware CORS · CWE-942 hardened",
};

export type CORSSetupText = typeof text;
export default text;
