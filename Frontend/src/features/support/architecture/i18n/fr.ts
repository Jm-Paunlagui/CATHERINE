/** ⚠ Machine-drafted French — needs native review before release. */
/** French copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-fr.md); human native sign-off pending. */
import type { ArchitectureText } from "./en-US";

const text: ArchitectureText = {
    title: "Architecture",
    subtitle: "Carte interactive du système et flux des requêtes. Réservé aux superadministrateurs.",
    noun: "carte d’architecture",
    hook: {
        forbidden: "La carte d’architecture est réservée aux superadministrateurs.",
        loadError: "Échec du chargement de la carte d’architecture.",
    },
    systemMap: {
        header: {
            nodesCount: "{count} nœuds",
            edgesCount: "{count} arêtes",
            flowsCount: "{count} flux",
            endpointsCount: "{count} points de terminaison",
            verified: "Vérifié le {date}",
            verifiedTitle: "Date de la dernière vérification de la carte par rapport au code",
            downloadJson: "Télécharger le JSON",
            downloadJsonTitle: "Nœuds, arêtes et flux au format JSON — pour les agents IA et les outils",
            loadErrorTitle: "Impossible de charger la {noun}",
            loading: "Chargement de la {noun}…",
            diagram: "Diagramme",
            diagramFallback: "Système",
            rail: "Flux et détails",
            flowsTab: "Flux",
            detailsTab: "Détails",
        },
        canvas: {
            searchPlaceholder: "Rechercher des nœuds, fichiers, points de terminaison…",
            zoomOut: "Zoom arrière",
            zoomIn: "Zoom avant",
            fitAll: "Ajuster",
            fitAllTitle: "Ajuster le diagramme à l’ensemble des nœuds",
            clear: "Effacer",
            clearTitle: "Effacer la sélection (Échap)",
            layers: "Couches",
        },
        flow: {
            chooseFlow: "Choisissez un flux pour mettre son parcours en évidence dans le diagramme, puis parcourez ses étapes.",
            stepsCount: "{count} étapes",
            allFlows: "Tous les flux",
            refTitle: "Où ce flux est sollicité",
            previousStep: "Étape précédente",
            previousStepTitle: "Étape précédente (←)",
            nextStep: "Étape suivante",
            nextStepTitle: "Étape suivante (→)",
            play: "Lire",
            pause: "Mettre en pause",
            playPauseTitle: "Lire / mettre en pause (Espace)",
            stepPosition: "Étape {current} / {total}",
            showPath: "Afficher le parcours",
            stepsAria: "{flow} — étapes",
        },
        details: {
            instructions: "Cliquez sur un nœud pour voir son rôle, ses fichiers, ses points de terminaison, ses connexions et les flux auxquels il participe.",
            files: "Fichiers",
            endpointsCount: "Points de terminaison ({count})",
            inFlows: "Dans les flux",
            outgoingCount: "Sortants ({count})",
            incomingCount: "Entrants ({count})",
            none: "Aucun",
        },
    },
};

export default text;
