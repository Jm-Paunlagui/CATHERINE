/** Getting Started page copy, source locale. Code sample bodies remain in the page component. */
import type { AppPath } from "@/lib/navigation/types";

const text = {
    labels: { optional: "Optional" },
    sections: {
        overview: "Overview",
        prerequisites: "Prerequisites",
        quickStart: "Quick Start (Demo)",
        backendSetup: "Backend Setup",
        secrets: "Generate Secrets",
        database: "Database Setup",
        frontendSetup: "Frontend Setup",
        running: "Running the App",
        demoAccounts: "Demo Accounts",
        features: "Features to Explore",
        troubleshooting: "Troubleshooting",
    },
    hero: {
        kicker: "Getting Started",
        titleLead: "Set up the",
        titleSuffix: "Template",
        summary:
            "A production-grade full-stack starter with **React 19 + Vite + Tailwind v4** on the frontend and **Node.js + Express 5 + OracleDB** on the backend — complete with JWT auth, RBAC, audit logging, an observability dashboard, admin management, and version history.",
        badges: ["Express 5", "React 19", "Tailwind v4", "Argon2id", "OracleDB", "JWT + RBAC"],
    },
    prerequisites: {
        title: "Prerequisites",
        items: {
            bun: { name: "Bun", version: "1.4+", note: "Runtime, package manager and test runner for both frontend and backend." },
            oracle: { name: "Oracle Database", version: "12c+", note: "Oracle XE 21c is ideal for local dev. Not needed in Demo Mode." },
            instantClient: { name: "Oracle Instant Client", version: "23.x", note: "Required for node-oracledb Thick mode. Not needed in Demo Mode." },
            git: { name: "Git", version: "Any", note: "To clone the repository." },
            sqlClient: { name: "SQL Client", version: "Any", note: "SQL Developer or SQLcl to run the schema scripts." },
        },
    },
    quickStart: {
        title: "Quick Start — Demo Mode",
        intro: "Want to see the template in action **without setting up a database**? Demo Mode runs the entire app with in-memory fixtures — same auth flow, same audit logs, same UI.",
        steps: {
            clone: "Clone & install",
            env: "Create .env files",
            demo: "Enable Demo Mode",
            servers: "Start both servers",
            open: "Open the app",
        },
        copyExamples: "Copy the example files and generate the required secrets.",
        generateEachSecret: "Generate each secret (run this command once per secret):",
        setThese: "Set these in",
        variable: "Variable",
        purpose: "Purpose",
        envRows: {
            jwt: "Signs/verifies access + refresh JWTs.",
            csrf: "Double-submit CSRF token secret.",
            cookie: "Signs HTTP-only cookies (≥32 chars).",
            pepper: "Server-side pepper for password hashes (≥32 chars).",
            signing: "HMAC key for tamper-evident admin row signatures.",
            changelog: "AES-256-GCM key for encrypted changelog (64-hex).",
        },
        addLine: "Add this line to",
        openMachine: "Open",
        openMachineRest:
            "— your machine's LAN IP. CATHERINE binds to `0.0.0.0`, so use the IP, not localhost (see the **CORS Setup** guide). Log in with the demo credentials below to see the full observability dashboard, admin management, and changelog — all running without a database.",
        terminals: "Two terminals",
        concurrently: "Concurrently",
    },
    backend: {
        title: "Backend Setup",
        intro: "For production or when you need a real database, follow these steps instead of Demo Mode.",
        steps: {
            install: "Install dependencies",
            env: "Create your .env",
            database: "Configure the database connection",
        },
        setThese: "Set these in",
    },
    secrets: {
        title: "Generate Secrets",
        intro: "Several secrets must be **≥ 32 characters** and unique. Generate each with:",
        variable: "Variable",
        purpose: "Purpose",
        rows: {
            jwt: "Signs/verifies access + refresh JWTs.",
            csrf: "Double-submit CSRF token secret.",
            cookie: "Signs HTTP-only cookies (≥32 chars).",
            pepper: "Server-side pepper mixed into every password hash (≥32 chars). Rotating this invalidates all hashes.",
            signing: "HMAC key for tamper-evident SYSSIGNATURE on admin rows. Rotating invalidates all signatures.",
            changelog: "AES-256-GCM key for the encrypted changelog file (64-hex chars).",
        },
        important: "⚠ Important",
        warning:
            "Rotating `ARGON2_PEPPER` invalidates all password hashes. Rotating `DATA_SIGNING_SECRET` invalidates all admin row signatures. Treat them like encryption keys.",
    },
    database: {
        title: "Database Setup",
        intro: "The template ships with a self-contained SQL schema — three tables, no external dependencies. Skip this section if you're using Demo Mode.",
        glance: "Schema at a glance",
        tables: {
            users: { table: "T_USERS_DEV", desc: "Regular end-user accounts with Argon2id password hashes.", color: "blue" },
            admins: { table: "T_ADMINS_DEV", desc: "Privileged accounts with RBAC (SUPER_ADMIN / ADMIN / USER) + tamper-evident SYSSIGNATURE.", color: "purple" },
            audit: { table: "T_AUDIT_LOGS_DEV", desc: "Per-request audit trail powering the Logging & Observability dashboard.", color: "orange" },
        },
        steps: {
            schema: "Run the schema script",
            audit: "Seed sample audit data (optional)",
            accounts: "Seed demo accounts (Argon2id)",
        },
        seedAudit: "Fills T_AUDIT_LOGS_DEV with ~200 synthetic rows so the observability dashboard renders charts immediately.",
        seedAccounts:
            "Creates the `admin` and `user` accounts with Argon2id-hashed passwords and HMAC-signed admin rows. Must run through the app (not raw SQL).",
    },
    frontend: {
        title: "Frontend Setup",
        steps: {
            install: "Install & configure",
            variables: "Set environment variables",
        },
        keyVariables: "Key variables in",
        variable: "Variable",
        setTo: "Set to",
        envRows: {
            api: "Backend API base with trailing slash — use your LAN IP, e.g. http://192.168.0.193:2108/api/v1/",
            name: "Display name (default: CATHERINE).",
            timeout: "Match the backend JWT_EXPIRES_IN (e.g. 1800000 = 30 min).",
        },
        tip:
            "💡 The example file ships `http://localhost:2108/api/v1/` (the backend's default port, plain http) — to reach it from other devices, change it to your machine's LAN IP, e.g. `http://192.168.0.193:2108/api/v1/`. Also add your frontend origin (e.g. `http://192.168.0.193:5173`) to `CORS_ORIGINS` in the backend — see the **CORS Setup** guide.",
    },
    running: {
        title: "Running the App",
        intro: "Open two terminals:",
        bodyBefore: "Both servers bind to `0.0.0.0`, so use your machine's **LAN IP** (shown in Vite's ",
        network: "Network",
        bodyAfter: " line), not localhost. Health check: open `http://192.168.0.193:2108/api/v1/health` — it should return `{ \"status\": \"success\" }`. See the **CORS Setup** guide for details.",
    },
    demoAccounts: {
        title: "Demo Accounts",
        intro: "Available in Demo Mode (or after running",
        introEnd: "):",
        headers: { username: "Username", password: "Password", role: "Role", access: "Access" },
        rows: {
            admin: "Everything: observability, admin mgmt, changelog",
            manager: "Admin management, observability",
            user: "Standard user views",
        },
    },
    features: {
        title: "Features to Explore",
        items: {
            observability: { title: "Logging & Observability", desc: "Golden-signal charts, audit log browser, per-request detail, real-time SSE updates, metrics dashboard, and health probes." },
            admin: { title: "Admin Management", desc: "RBAC user/admin CRUD with tamper-evident SYSSIGNATURE, progressive login lockout, and default-password enforcement." },
            history: { title: "Version History", desc: "Encrypted changelog with release-train controls (draft → promote → cut), semver tagging, and a timeline UI." },
            security: { title: "Security Stack", desc: "14-layer middleware: Helmet, CORS, CSRF double-submit, rate limiting, IP filtering, security filter, Argon2id, and HMAC row signing." },
        },
    },
    commands: {
        title: "Useful Commands",
        command: "Command",
        whatItDoes: "What it does",
        backend: {
            title: "Backend",
            start: "Start the API (bun server.ts).",
            test: "Run the full test suite.",
            unit: "Unit tests only.",
            seed: "Seed demo admin + user accounts (Argon2id).",
            build: "Compile a standalone .exe with bun build --compile.",
        },
        frontend: {
            title: "Frontend",
            dev: "Vite dev server.",
            build: "Production build.",
            lint: "ESLint.",
            preview: "Preview the production build.",
        },
    },
    troubleshooting: {
        title: "Troubleshooting",
        items: {
            oracle: { symptom: "DPI-1047 / Oracle Client library not found", fix: "Install Oracle Instant Client and set ORACLE_INSTANT_CLIENT to its folder in Backend/.env." },
            pepper: { symptom: "[CryptoVault] ARGON2_PEPPER must be ≥ 32 chars", fix: "Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\" and set it in Backend/.env." },
            cors: { symptom: "Login works but the app can't call the API (CORS)", fix: "Add your frontend origin (e.g. http://192.168.0.193:5173) to CORS_ORIGINS in Backend/.env. See the CORS Setup guide." },
            port: { symptom: "Frontend hits the wrong port", fix: "Set VITE_API_BASE_URL in Frontend/.env to your backend port (with trailing slash)." },
            database: { symptom: "Health check OK but DB calls fail", fix: "Check the Oracle service name + credentials in Backend/.env. The pool retries lazily on first request." },
            empty: { symptom: "Observability dashboard is empty", fix: "Run Backend/sql/02_seed_demo.sql, or use Demo Mode (DEMO_MODE=true) which pre-populates 200 audit rows." },
        },
    },
    next: {
        title: "Where to Go Next",
        items: {
            database: { label: "Database Connection", to: "/about/database-connection" as AppPath, desc: "Configure .env, the connection registry, and the built-in ORM." },
            cors: { label: "CORS Setup", to: "/about/cors-setup" as AppPath, desc: "LAN IP access and the CORS_ORIGINS allow-list." },
            sql: { code: "Backend/sql/README.md", desc: "The sample database in detail." },
            backend: { code: "Backend/CLAUDE.md", desc: "Backend architecture, conventions, and the testing guide." },
            frontend: { code: "Frontend/CLAUDE.md", desc: "UI component library, design tokens, and feature workflow." },
            orm: { code: "Backend/src/utils/oracle-mongo-wrapper/README.md", desc: "The MongoDB-style Oracle API." },
        },
    },
    footer: "CATHERINE Template · Built with Express 5 + React 19 + Tailwind v4",
};

export type GettingStartedText = typeof text;
export default text;
