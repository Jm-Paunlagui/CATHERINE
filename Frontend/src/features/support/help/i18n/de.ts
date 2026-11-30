/** ⚠ Machine-drafted German — needs native review before release. */
import type { HelpText } from "./en-US";

const de: HelpText = {
    header: {
        titleLead: "Hilfe",
        titleAccent: "center",
        subtitle: "Finden Sie Antworten auf häufige Fragen zu CATHERINE",
    },
    footer: {
        prompt: "Sie finden nicht, wonach Sie suchen?",
        contact: "Wenden Sie sich für weitere Unterstützung an Ihre Systemadministration.",
    },
    body: {
        nav: {
            landmark: "Hilfekategorien",
            heading: "Kategorien",
            searchPlaceholder: "Hilfe durchsuchen…",
            allCategories: "Alle Kategorien",
            articleOne: "{count} Artikel",
            articleMany: "{count} Artikel",
            categoryOne: "{count} Kategorie",
            categoryMany: "{count} Kategorien",
            tierAdmin: "Admin",
            tierSuperAdmin: "Super-Admin",
            roleScoped: "Rollenbezogen",
        },
        panel: {
            empty: "Keine Artikel verfügbar.",
            noResults: "Leider haben wir nichts zu „{query}“ gefunden.",
            didYouMean: "Meinten Sie",
            clearFilters: "Filter zurücksetzen",
            resultOne: "{count} Ergebnis für „{query}“",
            resultMany: "{count} Ergebnisse für „{query}“",
        },
    },
};

export default de;
