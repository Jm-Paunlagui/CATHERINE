/**
 * Help Center text, source locale: UI strings plus the article corpus.
 *
 * UI values are byte-identical to the former JSX literals. The corpus (questions, answers, tags,
 * highlight phrases, rich-detail text) is byte-identical to the former `help.data.tsx` copy; the
 * server loader (`./index.ts → getHelpArticles`) emits it as JSON (static `/<lang>/help-articles.json`
 * + the Help Center seed) and the client merges it with icon/colour/role metadata by ID and renders
 * the detail. Plain strings only — no JSX, no HTML.
 */
import type { HelpCorpusCopy } from "@/features/support/help/help.types";

/** Ordered article corpus. Category/article order and IDs must match every locale. */
const corpus: HelpCorpusCopy = [
    {
        id: "account-login",
        label: "Account & Login",
        description: "Passwords, sign-in, sessions, and account security",
        articles: [
            {
                id: "lockout-policy",
                question: "What happens if I enter the wrong password too many times?",
                answer: "After several failed sign-in attempts your account is temporarily locked. The lockout is progressive — each subsequent cycle reduces the number of tries you are allowed and lengthens the wait before you can try again. If you exhaust every lockout cycle, the account stops accepting sign-ins entirely and stays that way until an administrator resets your password.",
                highlight: [
                    { phrase: "your account is temporarily locked", tone: "key" },
                    { phrase: "each subsequent cycle reduces the number of tries you are allowed and lengthens the wait", tone: "key" },
                    { phrase: "until an administrator resets your password", tone: "bad" },
                ],
                tags: ["password", "lockout", "login", "locked out", "failed attempts", "blocked", "reset"],
            },
            {
                id: "lockout-escalation",
                question: "How long does a sign-in lockout last, and does it get harsher each time?",
                answer: "Yes, it escalates on purpose. The first lockout is short — a brief cooling-off wait, then you can try again. But each time you get locked out again, two things tighten: you are allowed fewer tries before the next lock, and the wait before you can retry gets longer. This is designed to slow down someone guessing at your password while barely inconveniencing you if you simply mistyped once or twice. If you keep failing through every stage, the account stops accepting sign-ins altogether and can only be reopened by an administrator resetting your password — at that point waiting no longer helps.",
                highlight: [
                    { phrase: "The first lockout is short", tone: "good" },
                    { phrase: "each time you get locked out again, two things tighten", tone: "key" },
                    { phrase: "the account stops accepting sign-ins altogether", tone: "bad" },
                ],
                tags: ["lockout", "escalation", "progressive", "wait time", "retry", "attempts"],
            },
            {
                id: "session-timeout",
                question: "Why was I signed out after being idle?",
                answer: "Your session runs on a short-lived access credential that expires after about thirty minutes. When it expires the server responds with a session-timeout signal and the app returns you to the sign-in screen so nobody can use an unattended session. A longer-lived credential quietly renews the short one in the background while you are active, so a normal working session keeps going without asking you to sign in again.",
                highlight: [
                    { phrase: "expires after about thirty minutes", tone: "key" },
                    { phrase: "returns you to the sign-in screen", tone: "key" },
                    { phrase: "quietly renews the short one in the background while you are active", tone: "good" },
                ],
                tags: ["session", "timeout", "idle", "signed out", "expiry", "token"],
            },
            {
                id: "credentials-safe",
                question: "Where is my password stored, and can the page read my sign-in token?",
                answer: "Your password is never stored in plain text — only a one-way cryptographic hash of it is kept, so even an administrator cannot read it back. When you sign in successfully the server sets your session in a secure, browser-managed cookie that JavaScript on the page cannot read. That means a script running in your browser can never lift your session token, and the credential travels automatically with every request without the page ever holding it.",
                highlight: [
                    { phrase: "never stored in plain text", tone: "good" },
                    { phrase: "a secure, browser-managed cookie that JavaScript on the page cannot read", tone: "good" },
                ],
                tags: ["password", "hash", "cookie", "token", "security", "credentials", "httponly"],
            },
            {
                id: "wrong-password-message",
                question: "Why does a wrong username show the same error as a wrong password?",
                answer: "It is deliberate. An unknown username and a correct username with the wrong password return exactly the same message. If the app said “no such user” for one and “wrong password” for the other, someone could probe the sign-in form to discover which usernames exist. Returning one identical response for both keeps that information private.",
                highlight: [{ phrase: "return exactly the same message", tone: "key" }],
                tags: ["error", "invalid credentials", "username", "enumeration", "security", "login"],
            },
        ],
    },
    {
        id: "getting-started",
        label: "Getting Started",
        description: "A quick orientation to the app and where things live",
        articles: [
            {
                id: "what-is-this",
                question: "What is this application?",
                answer: "It is a starter template — a fully working web application shell you build a real product on top of. It ships the parts every serious app needs but nobody wants to rebuild: secure sign-in, role-based access, a themeable design system, request logging, live metrics, error handling, and a database layer. The example screens you see are reference material showing how each piece works.",
                highlight: [
                    { phrase: "a starter template", tone: "key" },
                    { phrase: "secure sign-in, role-based access, a themeable design system, request logging, live metrics", tone: "key" },
                ],
                tags: ["getting started", "template", "overview", "introduction", "what is"],
            },
            {
                id: "landing-pages",
                question: "Where do I land when I open the app or after I sign in?",
                answer: "Opening the app takes you to the public Home page. After you sign in, a super administrator goes to Logging and Observability, and everyone else goes to the Help Center.",
                highlight: [
                    { phrase: "the public Home page", tone: "key" },
                    { phrase: "Logging and Observability", tone: "key" },
                    { phrase: "the Help Center", tone: "key" },
                ],
                tags: ["home", "landing", "sign in", "navigation"],
            },
            {
                id: "find-help",
                question: "How do I find answers to questions like these?",
                answer: "Two ways. This Help Center is the full library — browse by category on the right, or search the box at the top to jump straight to an answer. Everywhere else in the app there is a floating help button in the bottom-right corner: click it (or press Ctrl+K) to search the same answers without leaving the page you are on.",
                highlight: [
                    { phrase: "search the box at the top", tone: "key" },
                    { phrase: "a floating help button in the bottom-right corner", tone: "key" },
                ],
                tags: ["help", "search", "assistant", "getting started", "support", "ctrl+k"],
            },
        ],
    },
    {
        id: "appearance",
        label: "Appearance & Personalization",
        description: "Light/dark mode, accent palettes, layout, and transparency",
        articles: [
            {
                id: "dark-mode",
                question: "How do I switch between light and dark mode?",
                answer: "Open the personalization panel and pick a color-scheme mode: Light, Dark, or System. System follows your operating system's preference and updates live if you flip your OS between light and dark. Your choice is saved on this device, so it sticks the next time you visit.",
                highlight: [
                    { phrase: "Light, Dark, or System", tone: "key" },
                    { phrase: "System follows your operating system's preference", tone: "good" },
                ],
                tags: ["dark mode", "light mode", "theme", "appearance", "system", "color scheme"],
            },
            {
                id: "accent-palette",
                question: "Can I change the app's accent colors?",
                answer: "Yes. Choose one of the named palettes, or pick a single custom color and the app derives a whole matching scheme from it. The moment you choose, every accent across the app repaints — buttons, links, highlights, charts — because they all reference the same color variables. Text and icons stay readable on any palette because the app recalculates contrast automatically for both light and dark mode.",
                highlight: [
                    { phrase: "pick a single custom color and the app derives a whole matching scheme", tone: "key" },
                    { phrase: "recalculates contrast automatically", tone: "good" },
                ],
                tags: ["palette", "accent", "color", "custom color", "appearance", "theme"],
            },
            {
                id: "layout-transparency",
                question: "What are the layout and transparency options for?",
                answer: "Layout switches the app shell between a left sidebar and a top navigation bar — pick whichever you prefer to work with. Transparency toggles the frosted, blurred backdrop effects behind panels and modals; turning it off gives you flat, solid surfaces, which some people find calmer or faster on older hardware. Both preferences are saved on this device.",
                highlight: [
                    { phrase: "a left sidebar and a top navigation bar", tone: "key" },
                    { phrase: "Transparency toggles the frosted, blurred backdrop effects", tone: "key" },
                ],
                tags: ["layout", "sidebar", "top bar", "transparency", "blur", "appearance"],
            },
            {
                id: "personalize-stored",
                question: "Do my appearance settings sync across devices?",
                answer: "No — personalization is entirely local. Your mode, palette, layout, and transparency choices are stored in this browser only and never sent to the server. That means they load instantly and work even before you sign in, but you will set them again on a different device or browser.",
                highlight: [
                    { phrase: "stored in this browser only", tone: "key" },
                    { phrase: "never sent to the server", tone: "good" },
                ],
                tags: ["personalize", "sync", "local", "storage", "device", "settings"],
            },
        ],
    },
    {
        id: "version-history",
        label: "Version History",
        description: "Release notes, the version badge, and the release train",
        articles: [
            {
                id: "where-changelog",
                question: "Where can I see what changed between releases?",
                answer: "The Version History page lists every release entry — a date, a version number, a headline, and a bullet list of what changed. It is public, so you can read it before signing in, and the version badge shown around the app comes from the newest entry there.",
                highlight: [
                    { phrase: "a date, a version number, a headline, and a bullet list of what changed", tone: "key" },
                    { phrase: "It is public", tone: "good" },
                ],
                tags: ["changelog", "version", "release notes", "history", "updates"],
            },
            {
                id: "version-badge",
                question: "What does the version badge next to the app name mean?",
                answer: "It shows the current version and its release stage. A release moves along a ladder — development, alpha, beta, release candidate, then stable — and the badge reflects where the newest published entry sits. A pre-stable badge signals the build is still maturing; a stable badge means it is a finished release.",
                highlight: [
                    { phrase: "development, alpha, beta, release candidate, then stable", tone: "key" },
                    { phrase: "a stable badge means it is a finished release", tone: "good" },
                ],
                tags: ["version", "badge", "stage", "stable", "beta", "release train", "semver"],
            },
        ],
    },
    {
        id: "errors-troubleshooting",
        label: "Errors & Troubleshooting",
        description: "What error screens mean and when the whole page reloads",
        articles: [
            {
                id: "full-page-vs-inline",
                question: "Why do some errors take over the whole screen while others stay in place?",
                answer: "The app tells apart two kinds of failure. A full-page takeover happens only when the current screen genuinely cannot continue — your session has ended, the whole app is being rate-limited, or the server is not responding. Everything else — a validation message, a permission refusal, a record conflict — stays inline right where you are working, so you never lose a half-filled form to see what amounts to a form-validation message.",
                highlight: [
                    { phrase: "A full-page takeover happens only when the current screen genuinely cannot continue", tone: "key" },
                    { phrase: "stays inline right where you are working", tone: "good" },
                    { phrase: "you never lose a half-filled form", tone: "good" },
                ],
                tags: ["error", "full page", "inline", "takeover", "validation", "troubleshooting"],
            },
            {
                id: "error-envelope",
                question: "Why do error messages look consistent and never show raw technical detail?",
                answer: "Every failure on the server passes through one classifier and comes back in a single, predictable shape: a status, a stable code, a title, and a friendly message. The raw database text, the query, and the stack trace stay in the server log where operators can find them — you only ever see the sanitized, safe version. That keeps sensitive internals out of the browser while still giving support a request ID to trace the exact failure.",
                highlight: [
                    { phrase: "one classifier", tone: "key" },
                    { phrase: "The raw database text, the query, and the stack trace stay in the server log", tone: "good" },
                    { phrase: "a request ID to trace the exact failure", tone: "key" },
                ],
                tags: ["error", "message", "envelope", "request id", "troubleshooting", "log"],
            },
            {
                id: "what-to-do",
                question: "I hit an error — what should I do?",
                answer: "First, read the message: most are validation or permission notices that tell you exactly what to fix. If the app returned you to the sign-in screen, your session simply expired — sign in again and continue. If you see a service-unavailable screen, wait a moment and retry; it usually clears on its own. If it persists, note the request ID shown on the error and give it to your administrator so they can find the matching server log line.",
                highlight: [
                    { phrase: "read the message", tone: "key" },
                    { phrase: "sign in again and continue", tone: "good" },
                    { phrase: "note the request ID", tone: "key" },
                ],
                tags: ["error", "troubleshooting", "what to do", "retry", "request id", "support"],
            },
            {
                id: "server-outage-lock",
                question: "Why does the page fade, show “Redirecting in”, and then move me while the server is unavailable?",
                answer: "That is on purpose. While the message at the top says the server is restarting or can't be reached, the buttons, links and boxes on the page are paused: they look faded and clicking them does nothing, so you don't fill in a form only to see Save fail. You can still read and scroll, and the message at the top, pop-up notices, the light/dark button and the × that closes an open window keep working. Next to the message a countdown (“Redirecting in 57s”) runs to one minute after the problem started; at zero you are taken to the “Service Unavailable” screen, which remembers the page you were on so Continue brings you back once the server recovers. If the server answers before the countdown ends, the message says “Back online.” and everything works again without a refresh. The pause is only a visual aid: the server still checks every request on its own.",
                highlight: [
                    { phrase: "That is on purpose.", tone: "key" },
                    { phrase: "You can still read and scroll", tone: "good" },
                    { phrase: "one minute after the problem started", tone: "key" },
                    { phrase: "Continue brings you back once the server recovers", tone: "good" },
                    { phrase: "everything works again without a refresh", tone: "good" },
                ],
                tags: ["grayed out", "faded", "can't click", "paused", "locked", "outage", "server unavailable", "redirecting", "countdown", "service unavailable", "back online"],
            },
        ],
    },
    {
        id: "caching",
        label: "Caching",
        description: "How the app caches reads and keeps cached data fresh",
        articles: [
            {
                id: "how-cache-works",
                question: "How does caching work in this app?",
                answer: "The backend keeps an in-process cache: certain read requests are remembered for a short time so a repeat request can be answered from memory instead of hitting the database again. Each cached area lives under a named store with its own settings. There is no external cache server — the cache lives inside the running app.",
                highlight: [
                    { phrase: "an in-process cache", tone: "key" },
                    { phrase: "answered from memory instead of hitting the database again", tone: "good" },
                ],
                tags: ["cache", "caching", "performance", "read", "store", "memory"],
            },
            {
                id: "cache-invalidation",
                question: "How does the app avoid serving stale cached data after a change?",
                answer: "The hard part of caching is not storing data — it is knowing when to throw it away. When a request changes data, the app clears the affected cache entries so the next read rebuilds them from the source. When the app runs as several worker processes, an invalidation on one worker is relayed to the others, so no worker keeps serving an old copy after a change.",
                highlight: [
                    { phrase: "clears the affected cache entries", tone: "key" },
                    { phrase: "relayed to the others", tone: "good" },
                    { phrase: "no worker keeps serving an old copy", tone: "good" },
                ],
                tags: ["cache", "invalidation", "stale", "fresh", "workers", "cluster"],
            },
            {
                id: "cache-stampede",
                question: "What happens if many requests miss the cache at the same time?",
                answer: "The app coalesces them. If several requests ask for the same uncached data at once, only one of them actually does the expensive work; the rest wait and share that single result. That prevents a burst of identical requests from all stampeding the database for the same value at the same moment.",
                highlight: [
                    { phrase: "only one of them actually does the expensive work", tone: "good" },
                    { phrase: "the rest wait and share that single result", tone: "good" },
                ],
                tags: ["cache", "stampede", "single flight", "coalesce", "concurrent", "performance"],
            },
        ],
    },
    {
        id: "request-lifecycle",
        label: "Request Lifecycle",
        description: "The ordered checks every request passes through",
        articles: [
            {
                id: "middleware-chain",
                question: "What happens to a request between arriving and being handled?",
                answer: "Every request runs through a fixed, ordered sequence of checks before any feature code sees it. In order, it passes security headers, a security filter, a request-ID stamp, body parsing, response timing, compression, cross-origin checks, cookie parsing, cross-site-request protection, and rate limiting. Only a request that clears all of them reaches the route that actually does the work.",
                highlight: [
                    { phrase: "a fixed, ordered sequence of checks", tone: "key" },
                    { phrase: "Only a request that clears all of them reaches the route", tone: "good" },
                ],
                tags: ["middleware", "request", "lifecycle", "chain", "order", "pipeline"],
            },
            {
                id: "order-matters",
                question: "Why does the order of those checks matter?",
                answer: "Because each step depends on the ones before it. Security headers go first so they apply to everything. The request ID is stamped early so every later step and log line can be tied to that one request. Body parsing must happen before anything wants to read the request body. The order is deliberate and fixed — reordering it would break the guarantees each step relies on.",
                highlight: [
                    { phrase: "each step depends on the ones before it", tone: "key" },
                    { phrase: "The order is deliberate and fixed", tone: "good" },
                ],
                tags: ["middleware", "order", "sequence", "request id", "lifecycle", "dependency"],
            },
            {
                id: "error-catch-all",
                question: "What catches a request that matches no route or throws an error?",
                answer: "Two handlers sit at the very end of the chain. Anything that matches no route falls to a not-found handler; anything that throws or fails funnels into one global error handler that turns it into the app's standard error response. They are mounted last on purpose, because an error handler can only catch what was registered before it.",
                highlight: [
                    { phrase: "a not-found handler", tone: "key" },
                    { phrase: "one global error handler", tone: "key" },
                    { phrase: "mounted last on purpose", tone: "good" },
                ],
                tags: ["error", "404", "not found", "handler", "middleware", "lifecycle"],
            },
        ],
    },
    {
        id: "boot-config-build",
        label: "Boot, Config & Build",
        description: "How the server starts, validates config, and is packaged",
        articles: [
            {
                id: "boot-guard",
                question: "What is the boot guard that runs at startup?",
                answer: "When the server starts it validates its configuration before doing anything else. The boot guard checks that every required secret is present, long enough, and not still a template placeholder. In production, if anything is missing or unsafe the process refuses to start rather than booting into an insecure state — a fail-closed check that turns a misconfiguration into a loud startup error instead of a silent vulnerability.",
                highlight: [
                    { phrase: "validates its configuration before doing anything else", tone: "key" },
                    { phrase: "the process refuses to start rather than booting into an insecure state", tone: "good" },
                    { phrase: "fail-closed", tone: "key" },
                ],
                tags: ["boot", "startup", "config", "secrets", "validation", "fail-closed"],
            },
            {
                id: "clustering",
                question: "Does the server run as one process or several?",
                answer: "It can run as a cluster of worker processes to use more than one CPU core, or as a single worker. When clustered, one worker is elected the leader for scheduled jobs so a recurring task does not run several times over. If a worker crashes it is replaced, and shutdown is graceful — in-flight requests are allowed to finish before the process exits.",
                highlight: [
                    { phrase: "a cluster of worker processes", tone: "key" },
                    { phrase: "one worker is elected the leader for scheduled jobs", tone: "good" },
                    { phrase: "shutdown is graceful", tone: "good" },
                ],
                tags: ["cluster", "workers", "process", "leader", "shutdown", "boot"],
            },
            {
                id: "pkg-build",
                question: "How is the backend packaged for deployment?",
                answer: "The backend can be compiled into a single self-contained executable, so it runs without installing a separate runtime on the target machine. A couple of native components that cannot be embedded in that bundle are copied alongside it during the build so the executable finds them at runtime. Configuration is read from a file next to the executable, so the app works no matter what folder it is launched from.",
                highlight: [
                    { phrase: "a single self-contained executable", tone: "key" },
                    { phrase: "read from a file next to the executable", tone: "good" },
                ],
                tags: ["build", "bun", "executable", "deploy", "package", "native"],
            },
        ],
    },
    {
        id: "logging-audit",
        label: "Logging & Audit",
        description: "The two records every request writes, and how to browse them",
        roleGroup: "System",
        articles: [
            {
                id: "two-records",
                question: "What does the app record about each request?",
                answer: "Every request produces two independent records. The first is a set of plain-text log lines on disk, grouped by severity, each stamped with a timestamp, the machine, the process, and the request's correlation ID. The second is a single structured row in an audit table capturing the method, the endpoint, the status, how long it took, the client address, and who made it. The audit row is written after the response has already gone out, so logging never slows the user down.",
                highlight: [
                    { phrase: "two independent records", tone: "key" },
                    { phrase: "plain-text log lines on disk", tone: "key" },
                    { phrase: "a single structured row in an audit table", tone: "key" },
                ],
                tags: ["logging", "audit", "log", "record", "request", "trace"],
            },
            {
                id: "request-id-trace",
                question: "How do I trace everything a single request did?",
                answer: "By its request ID. Each request is given a unique ID the moment it arrives, which is added to the response, stamped into every log line it produces, and stored on its audit row. Given one audit row you can pull back every log line that request wrote — one ID ties the whole story together, which is the entire point of the design.",
                highlight: [
                    { phrase: "By its request ID", tone: "key" },
                    { phrase: "one ID ties the whole story together", tone: "good" },
                ],
                tags: ["request id", "trace", "correlation", "logging", "audit", "debug"],
            },
            {
                id: "redaction",
                question: "Are sensitive values kept out of the logs?",
                answer: "Yes — credentials and personal data are redacted before anything is written. There are deliberately two redaction lists: the log lines strip both credentials and personal data, while the audit record uses a narrower credentials-only list, because that audit column is forensic evidence and over-redacting it would quietly destroy detail an investigation needs later.",
                highlight: [
                    { phrase: "credentials and personal data are redacted before anything is written", tone: "good" },
                    { phrase: "two redaction lists", tone: "key" },
                ],
                tags: ["redaction", "sensitive", "credentials", "privacy", "logging", "audit"],
            },
            {
                id: "browse-logs",
                question: "Where do I browse logs and audit records?",
                answer: "On the Logging & Observability page, which is restricted to the highest role. Its Audit Logs area has two views: one reads the database-backed audit trail, with statistics, a filterable table, and a per-request trace; the other reads the on-disk log files by severity and offers a live tail that streams new lines as they are written.",
                highlight: [
                    { phrase: "the Logging & Observability page", tone: "key" },
                    { phrase: "a live tail that streams new lines as they are written", tone: "good" },
                ],
                tags: ["logs", "browse", "audit trail", "live tail", "observability", "logging"],
            },
        ],
    },
    {
        id: "metrics-observability",
        label: "Metrics & Observability",
        description: "The live metrics dashboard, golden signals, and alerts",
        roleGroup: "System",
        articles: [
            {
                id: "how-metrics-work",
                question: "How does the app measure its own performance?",
                answer: "It measures itself with no external monitoring tool. The app keeps a running record of how long each route takes, how many requests it serves, and how often they fail, plus background probes for system health. Recording a request stays cheap — the numbers are only sorted and summarized when you actually open the dashboard to look.",
                highlight: [
                    { phrase: "no external monitoring tool", tone: "key" },
                    { phrase: "how long each route takes, how many requests it serves, and how often they fail", tone: "key" },
                ],
                tags: ["metrics", "observability", "performance", "monitoring", "dashboard", "telemetry"],
            },
            {
                id: "golden-signals",
                question: "How do I read the metrics dashboard?",
                answer: "The Overview tiles show the four golden signals of a healthy service. Latency is how long requests take, read from high percentiles so slow outliers are not hidden by the average. Traffic is how many requests you are serving. Errors is the share that fail. Saturation is how full the system is — memory, event-loop lag, and database-pool usage. Per-route breakdowns below let you find exactly which endpoint is slow or erroring.",
                highlight: [
                    { phrase: "the four golden signals", tone: "key" },
                    { phrase: "Latency", tone: "key" },
                    { phrase: "Traffic", tone: "key" },
                    { phrase: "Errors", tone: "key" },
                    { phrase: "Saturation", tone: "key" },
                ],
                tags: ["metrics", "dashboard", "golden signals", "latency", "traffic", "errors", "saturation"],
                detail: {
                    defList: {
                        label: "The four golden signals",
                        items: [
                            { name: "Latency", desc: "How long requests take, measured at high percentiles so slow outliers show.", color: "blue" },
                            { name: "Traffic", desc: "How many requests the app is currently serving.", color: "purple" },
                            { name: "Errors", desc: "The share of requests that fail with a server error.", color: "red" },
                            { name: "Saturation", desc: "How full the system is — memory, event-loop lag, database-pool usage.", color: "orange" },
                        ],
                    },
                    callout: {
                        variant: "info",
                        text: "Start at the tiles for a health snapshot, then use the {mark} to locate the specific endpoint behind a bad signal.",
                        mark: "per-route breakdown",
                    },
                },
            },
            {
                id: "alerts",
                question: "How do metric alerts work, and why don't they spam?",
                answer: "A set of rules is evaluated against the latest measurements to decide whether anything is unhealthy. Notifications are sent only on transitions — when an alert first fires, escalates, or recovers — not on every check. A steady problem that is polled every minute would otherwise generate the same alert over and over; recording only the changes keeps the notifications meaningful.",
                highlight: [
                    { phrase: "sent only on transitions", tone: "good" },
                    { phrase: "recording only the changes keeps the notifications meaningful", tone: "good" },
                ],
                tags: ["alerts", "metrics", "notification", "transition", "rules", "observability"],
            },
            {
                id: "frontend-telemetry",
                question: "Does the app measure the browser experience too?",
                answer: "Yes. The frontend collects web-performance measurements — how quickly the page becomes usable and how stable it is — along with any uncaught errors, and sends them back to the app. That reporting is deliberately allowed even before you sign in, because the whole point is to measure the sign-in page itself, which every user sees first.",
                highlight: [
                    { phrase: "web-performance measurements", tone: "key" },
                    { phrase: "allowed even before you sign in", tone: "good" },
                ],
                tags: ["frontend", "telemetry", "web vitals", "performance", "browser", "metrics"],
            },
        ],
    },
    {
        id: "admin-management",
        label: "Admin Management & RBAC",
        description: "Privileged accounts, roles, and access control",
        roleGroup: "System",
        articles: [
            {
                id: "roles",
                question: "What roles exist and what can each do?",
                answer: "Privileged accounts carry one of three roles: a basic role, an administrator role, and a super-administrator role. Access is not a fixed permission table — each protected action states its own rule in terms of the role. Broadly, administrators can manage day-to-day features, while super-administrators can additionally reach the sensitive areas like logging, metrics, and account management.",
                highlight: [
                    { phrase: "one of three roles", tone: "key" },
                    { phrase: "each protected action states its own rule in terms of the role", tone: "key" },
                ],
                tags: ["rbac", "roles", "admin", "super admin", "access control", "permissions"],
            },
            {
                id: "tamper-evident",
                question: "How does the app know an account row wasn't edited directly in the database?",
                answer: "Each privileged account carries a cryptographic signature over its key fields. Before any change to an account, the app recomputes that signature and refuses the operation if it does not match — so a row edited directly in the database cannot be updated, deleted, or deactivated until its signature is repaired. After every legitimate change the row is re-signed so the protection stays intact.",
                highlight: [
                    { phrase: "a cryptographic signature over its key fields", tone: "key" },
                    { phrase: "refuses the operation if it does not match", tone: "good" },
                    { phrase: "a row edited directly in the database cannot be updated, deleted, or deactivated", tone: "good" },
                ],
                tags: ["signature", "tamper", "integrity", "account", "rbac", "security"],
            },
            {
                id: "safety-guards",
                question: "What stops an administrator from locking everyone out?",
                answer: "Two safety guards. The app counts the remaining active super-administrators before a delete or a deactivation and refuses if the action would leave zero — you can never remove the last super-administrator. And a new password can never be set to the known reset default, so the reset placeholder can never quietly become a real, working credential.",
                highlight: [
                    { phrase: "you can never remove the last super-administrator", tone: "good" },
                    { phrase: "a new password can never be set to the known reset default", tone: "good" },
                ],
                tags: ["safety", "last admin", "guard", "default password", "rbac", "lockout"],
            },
            {
                id: "provisioning",
                question: "How are new privileged accounts created?",
                answer: "Only through the account-management screen — there is no public self-registration. An existing administrator provisions each account, sets its role, and can reset passwords, repair a broken signature, or deactivate an account from the same roster, where every row shows its role, its active status, and its integrity state at a glance.",
                highlight: [
                    { phrase: "there is no public self-registration", tone: "good" },
                    { phrase: "An existing administrator provisions each account", tone: "key" },
                ],
                tags: ["provisioning", "create account", "admin", "register", "roster", "rbac"],
            },
        ],
    },
];

const text = {
    header: {
        titleLead: "Help ",
        titleAccent: "Center",
        subtitle: "Find answers to common questions about CATHERINE",
    },
    footer: {
        prompt: "Can't find what you're looking for?",
        contact: "Contact your system administrator for further assistance.",
    },
    body: {
        nav: {
            landmark: "Help categories",
            heading: "Categories",
            searchPlaceholder: "Search help…",
            allCategories: "All Categories",
            articleOne: "{count} article",
            articleMany: "{count} articles",
            categoryOne: "{count} category",
            categoryMany: "{count} categories",
            tierAdmin: "Admin",
            tierSuperAdmin: "Super Admin",
            roleScoped: "Role-Scoped",
        },
        panel: {
            empty: "No articles available.",
            noResults: "Sorry, we couldn't find anything for “{query}”.",
            didYouMean: "Did you mean",
            clearFilters: "Clear filters",
            resultOne: "{count} result for “{query}”",
            resultMany: "{count} results for “{query}”",
        },
    },
    corpus,
};

export type HelpText = typeof text;
export default text;
