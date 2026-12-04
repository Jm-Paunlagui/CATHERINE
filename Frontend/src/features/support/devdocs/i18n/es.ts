/** ⚠ Machine-drafted Spanish — needs native review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
import type { DevDocsText } from "./en-US";

const text: DevDocsText = {
    title: "Documentación para desarrolladores",
    subtitle: "Referencia interna de arquitectura. Solo para administradores.",
    loadError: "No se pudo cargar la documentación",
    freshness: {
        current: "Actualizado",
        currentTip: "Actualizado el {docDate}, al mismo tiempo que el código descrito o después.",
        suspect: "Verificar con el código",
        suspectTip: "Última actualización: {docDate}, pero el código descrito cambió el {sourceDate}. Puede que siga siendo correcto; verifícalo antes de basarte en él.",
        unknown: "Antigüedad desconocida",
        unknownTip: "No hay historial de confirmaciones disponible para este documento ni para el código que describe.",
        staleAlertTitle: "Este documento podría estar desactualizado con respecto al código",
        staleAlert: "Última actualización: {docDate}; el código descrito cambió el {sourceDate}. Verifica la fuente antes de basarte en él.",
    },
    loading: "Cargando documento…",
    onThisPage: "En esta página",
    selectDocument: "Selecciona un documento para comenzar.",
    mermaid: {
        renderError: "No se pudo representar este diagrama. Se muestra su código fuente.",
        rendering: "Representando diagrama…",
        enablePan: "Activar modo de desplazamiento",
        disablePan: "Desactivar modo de desplazamiento",
        panModeOnTitle: "Modo de desplazamiento activado: arrastra para mover",
        panModeOffTitle: "Modo de desplazamiento desactivado",
        zoomOut: "Alejar",
        zoomIn: "Acercar",
        resetView: "Restablecer zoom y posición",
        resetTitle: "Restablecer",
        diagram: "Diagrama",
    },
    index: {
        ariaLabel: "Índice de documentación para desarrolladores",
        title: "Documentación",
        documentOne: "{count} documento",
        documentMany: "{count} documentos",
        sectionOne: "{count} sección",
        sectionMany: "{count} secciones",
        tally: "{documents} en {sections}",
        searchPlaceholder: "Buscar en la documentación",
        clearSearch: "Borrar búsqueda",
        loading: "Cargando índice de documentación…",
        noMatches: "No hay coincidencias.",
        matchOne: "{count} coincidencia",
        matchMany: "{count} coincidencias",
        firstResults: "primeros {count}",
        freshnessTip: "Este documento podría estar desactualizado con respecto al código que describe",
    },
};

export default text;
