/** Sign-in and sign-out UI text, source locale. Values are byte-identical to the former JSX literals. */
const text = {
    login: {
        title: "Sign in to {app}",
        /** Rotating greeting pool. Every entry is exactly 44 characters so the card never reflows. */
        subtitles: [
            "Welcome back! Please sign in to your account",
            "Welcome back! Sign in to open your dashboard",
            "Welcome back! Sign in to see your dashboard.",
            "Welcome back! Please sign in to get started.",
            "Welcome back! Sign in to resume your session",
            "Hello again! Please sign in to your account.",
            "Hello again! Sign in to open your dashboard.",
            "Hello again! Sign in to resume your session.",
            "Hello again! Sign in to reach your workspace",
            "Hey there! Please sign in with your account.",
            "Good to see you! Please sign in to continue.",
            "Good to see you! Sign in to get back to work",
            "Great to see you! Please sign in to continue",
            "Great to see you! Sign in with your account.",
            "Nice to see you! Please sign in to continue.",
            "Nice to see you! Sign in to get back to work",
            "Happy to see you! Please sign in to continue",
            "Happy to see you! Sign in with your account.",
            "Good to have you back! Sign in to keep going",
            "Glad you are here! Sign in with your account",
            "Ready when you are! Sign in to your account.",
            "Back again? Sign in to reach your workspace.",
            "Back again? Please sign in with your account",
            "Greetings! Please sign in with your account.",
            "Welcome aboard! Sign in to get back to work.",
            "Welcome aboard! Sign in and let us get going",
        ],
        username: { label: "Username", placeholder: "Username or USER ID", required: "Username is required" },
        password: { label: "Password", placeholder: "Password", required: "Password is required" },
        rateLimit: { title: "Too many sign-in attempts", body: "Please wait {time} before trying again." },
        locked: {
            title: "Account Permanently Locked",
            body: "Your account has been locked after too many failed sign-in attempts. Please contact an administrator to reset your password.",
        },
        integrityTitle: "Account Issue Detected",
        credentialsHint: "Use your {app} account credentials to sign in.",
        submit: { idle: "Sign In", busy: "Signing In…", lockedOut: "Locked out — {time}", accountLocked: "Account Locked" },
    },
    logout: { signingOut: "Signing out…" },
    hook: {
        passwordChangeRequired: "Please change your password before continuing.",
        loginSuccess: "Welcome!",
        loginFailed: "We couldn't sign you in. Please try again.",
        logoutSuccess: "Signed out",
    },
};

export type AuthText = typeof text;
/** Localized fallback feedback emitted by the authentication hook. */
export type AuthHookText = typeof text.hook;
export default text;
