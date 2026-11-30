/**
 * en-US — source-of-truth dictionary. Its shape defines `Dictionary`; every other
 * locale must satisfy that type, so a missing key is a compile error.
 *
 * `nav.items` is keyed by the locale-free route href (nav.config.tsx), so the nav
 * config stays the single source of routes and this file only owns wording.
 *
 * `meta.pages` is keyed by locale-free route, one per page.tsx under src/app/[lang]
 * (except the / redirect); enforced by test/unit/app/pageMetadataCoverage.test.ts.
 */
const enUS = {
    meta: {
        title: "CATHERINE",
        description: "CATHERINE — Next.js + Express + Oracle application template.",
        pages: {
            "/home": "Home",
            "/dashboard": "Dashboard",
            "/auth": "Sign in",
            "/auth/change-password": "Change password",
            "/user/logout": "Signing out",
            "/about/getting-started": "Getting Started",
            "/about/help": "Help Center",
            "/about/database-connection": "Database Connection",
            "/about/mira-orm": "Mira ORM",
            "/about/money": "Money and Currency",
            "/about/cors-setup": "CORS Setup",
            "/about/changelog": "Version History",
            "/system/admin-management": "Admin Management",
            "/system/logging-and-observability": "Logging and Observability",
            "/system/data-integrity": "Data Integrity",
            "/system/data-purge": "Data Management",
            "/support/dev-docs": "Dev Docs",
            "/support/architecture": "Architecture",
            "/support/runtime": "Runtime",
            "/bad-request": "Bad request",
            "/unauthorized": "Unauthorized",
            "/page-not-found": "Page not found",
            "/login-timeout": "Session timed out",
            "/invalid-token": "Invalid token",
            "/too-many-requests": "Too many requests",
            "/service-is-currently-unavailable": "Service unavailable",
            "/signature-mismatch": "Signature mismatch",
        },
    },
    common: {
        loading: "Loading…",
        retry: "Try again",
        close: "Close",
        cancel: "Cancel",
        save: "Save",
        signIn: "Sign In",
        signOut: "Sign out",
        profile: "Profile",
        yourProfile: "Your Profile",
    },
    localeSwitcher: {
        label: "Language",
    },
    nav: {
        groups: {
            Reference: "Reference",
            System: "System",
            Support: "Support",
        },
        items: {
            "/home": { name: "Home" },
            "/dashboard": { name: "Dashboard" },
            "/auth": { name: "Sign In" },
            "/about/getting-started": { name: "Getting Started", description: "Set-up walkthrough and where to go next" },
            "/about/help": { name: "Help Center", description: "Searchable answers about accounts, sessions, logging, and more" },
            "/about/database-connection": { name: "Database Connection", description: "How the app connects to Oracle and manages pooled connections" },
            "/about/mira-orm": { name: "Mira ORM", description: "The oracle-mongo-wrapper query layer and how models map to tables" },
            "/about/money": { name: "Money and Currency", description: "Exact-decimal money, ISO 4217 currencies, and the accounting rules a copier must not break" },
            "/about/cors-setup": { name: "CORS Setup", description: "Cross-origin request configuration for the API and the SPA" },
            "/about/changelog": { name: "Version History", description: "What's changed in each release" },
            "/system/admin-management": { name: "Admin Management", description: "Provision administrator accounts and assign their roles" },
            "/system/logging-and-observability": { name: "Logging and Observability", description: "Four Golden Signals, deep trace inspection, and log retention" },
            "/system/data-integrity": { name: "Data Integrity", description: "Per-table HMAC tamper monitoring with live change streams" },
            "/system/data-purge": { name: "Data Management", description: "Scheduled backups, backup-gated purge, and archive restore" },
            "/support/dev-docs": { name: "Dev Docs", description: "Internal architecture reference" },
            "/support/architecture": { name: "Architecture", description: "Interactive system map and request flows" },
            "/support/runtime": { name: "Runtime", description: "Scheduling, backup, resilience and shutdown — as the server simulation runs them" },
        } as Record<string, { name: string; description?: string }>,
    },
    docs: {
        onThisPage: "On This Page",
        copy: "Copy",
        copied: "Copied!",
    },
    errors: {
        400: { title: "You said what now?", subtitle: "The request arrived garbled beyond comprehension. Even the server looked twice." },
        401: { title: "Access denied.", subtitle: "You don't have clearance for this zone. Credentials, please." },
        404: { title: "Lost in the void.", subtitle: "This page packed its bags and went exploring. We have no idea where it ended up." },
        440: { title: "Time stole your session.", subtitle: "You were gone a little too long. Your session slipped away while you were distracted." },
    },
};

export type Dictionary = typeof enUS;

export default enUS;
