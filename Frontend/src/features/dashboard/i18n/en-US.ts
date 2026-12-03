/** Dashboard-specific UI copy, frozen English source contract. */
const text = {
    roleLabels: {
        SUPER_ADMIN: "Super Administrator",
        ADMIN: "Administrator",
        USER: "User",
    },
    shortcut: {
        changePassword: "Change Password",
        changePasswordDescription: "Update your account password.",
        defaultDescription: "Open this feature.",
    },
    greetingLead: "Welcome back, ",
    greetingFallback: "Welcome back, there",
    productLine: "CATHERINE Template",
    quickAccess: "Quick Access",
    noFeatures: "No features are assigned to your role yet.",
};

export type DashboardText = typeof text;
export default text;
