const SERVICE_UNAVAILABLE_ERROR_COPY: Readonly<{ title: string; subtitle: string; cta: string }> = {
    title: "Service Unavailable",
    subtitle: "This is usually caused by a temporary network issue, server restart, or the application service being unavailable.",
    cta: "Go to home",
};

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
    helpAssistant: {
        title: "Help Assistant",
        subtitle: "Ask a question — the matching article appears here.",
        searchPlaceholder: "Search help — e.g. “session timeout”, “logging”, “metrics”…",
        tryAsking: "Try asking",
        starterPrompts: {
            lockouts: "How do password lockouts work?",
            session: "What is a session timeout?",
            metrics: "How do I read the metrics dashboard?",
            audit: "How does audit logging work?",
        },
        resultOne: "{count} article found",
        resultMany: "{count} articles found",
        cappedResults: "Showing the top {shown} of {total}. Open the full Help Center to see them all.",
        noResults: "Sorry, I couldn’t find anything for “{query}”",
        suggestion: "Did you mean {suggestion}?",
        noResultsHint: "Try a shorter keyword, or browse everything in the full Help Center.",
        clearSearch: "Clear search",
        browseHelpCenter: "Browse Help Center",
        toggleHint: "to toggle",
        openHelpCenter: "Open full Help Center",
        loading: "Loading help articles…",
        loadError: "Help articles couldn’t be loaded. Check your connection and try again.",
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
        caption: "Error",
        400: { title: "You said what now?", subtitle: "The request arrived garbled beyond comprehension. Even the server looked twice.", cta: "Start fresh" },
        401: { title: "Access denied.", subtitle: "You don't have clearance for this zone. Credentials, please.", cta: "Return to safety" },
        404: { title: "Lost in the void.", subtitle: "This page packed its bags and went exploring. We have no idea where it ended up.", cta: "Beam me home" },
        422: {
            title: "The seal has been broken.",
            subtitle: "Your request arrived intact — but the signature doesn't match. The payload may have been altered in transit, or the wrong signing key was used.",
            cta: "Start over",
        },
        429: {
            title: "Easy there — too many requests.",
            subtitle: "You've sent more requests than we allow in a short window. Nothing is broken and nothing was lost. Wait for the timer below, then continue.",
            cta: "Back to home",
        },
        440: { title: "Time stole your session.", subtitle: "You were gone a little too long. Your session slipped away while you were distracted.", cta: "Sign in again" },
        498: {
            title: "Token corrupted.",
            subtitle: "Your access token arrived in pieces. Someone's been tampering — or time ate it.",
            cta: "Get a fresh token",
        },
        523: SERVICE_UNAVAILABLE_ERROR_COPY,
    },
};

export type Dictionary = typeof enUS;

export default enUS;
