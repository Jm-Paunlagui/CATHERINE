/** Help Center UI text, source locale. Values are byte-identical to the former JSX literals. */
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
};

export type HelpText = typeof text;
export default text;
