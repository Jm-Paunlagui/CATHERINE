/** ⚠ Machine-drafted French — needs native review before release. */
/** French copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-fr.md); human native sign-off pending. */
import type { DevDocsText } from "./en-US";

const text: DevDocsText = {
    title: "Documentation développeur",
    subtitle: "Référence interne sur l’architecture. Réservé aux administrateurs.",
    loadError: "Impossible de charger la documentation",
    freshness: {
        current: "À jour",
        currentTip: "Mis à jour le {docDate}, à la date du code décrit ou après celle-ci.",
        suspect: "À vérifier par rapport au code",
        suspectTip: "Dernière mise à jour le {docDate}, mais le code décrit a été modifié le {sourceDate}. Le document peut toujours être exact — vérifiez-le avant de vous y fier.",
        unknown: "Ancienneté inconnue",
        unknownTip: "Aucun historique de commits n’est disponible pour ce document ni pour le code qu’il décrit.",
        staleAlertTitle: "Ce document ne reflète peut-être plus le code",
        staleAlert: "Dernière mise à jour le {docDate} ; le code décrit a été modifié le {sourceDate}. Vérifiez la source avant de vous y fier.",
    },
    loading: "Chargement du document…",
    onThisPage: "Sur cette page",
    selectDocument: "Sélectionnez un document pour commencer.",
    mermaid: {
        renderError: "Impossible d’afficher ce diagramme. Sa source est affichée à la place.",
        rendering: "Affichage du diagramme…",
        enablePan: "Activer le mode déplacement",
        disablePan: "Désactiver le mode déplacement",
        panModeOnTitle: "Mode déplacement activé — faites glisser pour déplacer",
        panModeOffTitle: "Mode déplacement désactivé",
        zoomOut: "Zoom arrière",
        zoomIn: "Zoom avant",
        resetView: "Réinitialiser le zoom et la position",
        resetTitle: "Réinitialiser",
        diagram: "Diagramme",
    },
    index: {
        ariaLabel: "Index de la documentation développeur",
        title: "Documentation",
        documentOne: "{count} document",
        documentMany: "{count} documents",
        sectionOne: "{count} section",
        sectionMany: "{count} sections",
        tally: "{documents} répartis sur {sections}",
        searchPlaceholder: "Rechercher dans la documentation",
        clearSearch: "Effacer la recherche",
        loading: "Chargement de l’index de la documentation…",
        noMatches: "Aucun résultat.",
        matchOne: "{count} résultat",
        matchMany: "{count} résultats",
        firstResults: "premiers {count}",
        freshnessTip: "Ce document ne reflète peut-être plus le code qu’il décrit",
    },
};

export default text;
