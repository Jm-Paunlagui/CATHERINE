/** Machine-drafted Spanish error copy; needs native-speaker review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
const es = {
    tooManyRequests: {
        countdown: {
            tryAgain: "Puedes intentarlo de nuevo",
            tryAgainIn: "Puedes volver a intentarlo en",
            ready: "Listo",
            tryAgainAction: "Intentar de nuevo",
            pleaseWait: "Espera — {time}",
        },
        waiting: {
            title: "Mientras esperas:",
            avoidRefreshing: "No actualices la página: cada intento alarga la espera",
            closeDuplicateTabs: "Cierra las pestañas duplicadas de la aplicación",
            reportFrequency: "Si se repite, indica al equipo de TI con qué frecuencia ocurre",
        },
    },
    serviceUnavailable: {
        kicker: "El servidor está descansando.",
        availableTitle: "Servicio disponible",
        availableLead: "El servidor ha vuelto. No tienes que hacer nada más.",
        downLabel: "Error",
        availableLabel: "Estado",
        checkAgain: "Comprobar de nuevo",
        continueLabel: "Continuar donde lo dejaste",
        tryAnyway: "Intentarlo de todos modos",
        returnsTo: "Volverás a {path}",
        incidentNoteTitle: "Si el problema continúa, anota:",
        incidentDetails: {
            time: "La hora en que ocurrió",
            activity: "Lo que estabas haciendo cuando ocurrió",
            messages: "Los mensajes de error que viste",
        },
        status: {
            checking: {
                cardTitle: "Comprobando el servidor…",
                cardBody: "Estamos comprobando si el servidor está activo. No hace falta actualizar la página.",
                live: "Comprobando si el servicio vuelve a estar disponible.",
            },
            unavailable: {
                cardTitle: "Reintento automático",
                cardBody: "Seguiremos comprobándolo cada pocos segundos.",
                live: "Servicio no disponible. Reintentando automáticamente.",
            },
            database: {
                cardTitle: "La base de datos no responde",
                cardBody: "El servidor está activo, pero no puede conectarse a la base de datos. Seguiremos comprobándolo.",
                live: "Base de datos no disponible. Reintentando automáticamente.",
            },
            databaseDanger: {
                cardTitle: "La base de datos sigue sin responder",
                cardBody: "Seguimos intentándolo. Si dura más de unos minutos, ponte en contacto con el administrador del sistema e indícale el ID de solicitud que aparece abajo.",
                live: "La base de datos sigue sin estar disponible. Reintentando. Si continúa, ponte en contacto con el administrador del sistema.",
            },
            restarting: {
                cardTitle: "El servidor se está reiniciando",
                cardBody: "Normalmente tarda menos de un minuto. La conexión se restablecerá automáticamente.",
                live: "El servidor se está reiniciando. Reintentando automáticamente.",
            },
            danger: {
                cardTitle: "El servicio sigue sin estar disponible",
                cardBody: "Seguimos intentándolo. Si dura más de unos minutos, ponte en contacto con el administrador del sistema e indícale el ID de solicitud que aparece abajo.",
                live: "El servicio sigue sin estar disponible. Reintentando. Si continúa, ponte en contacto con el administrador del sistema.",
            },
            offline: {
                cardTitle: "No tienes conexión",
                cardBody: "Volveremos a intentarlo cuando se restablezca la conexión.",
                live: "Sin conexión. Se volverá a intentar cuando se restablezca.",
            },
            available: {
                cardTitle: "De nuevo en línea a las {time}",
                cardBody: "Interrupción de {downFor}. Puedes continuar donde lo dejaste.",
                live: "Servicio disponible. Ya puedes continuar.",
            },
        },
        cadence: {
            waiting: "Esperando la primera comprobación…",
            line: "Última comprobación: {time} · Intento {attempt} · Siguiente comprobación en {seconds} s",
            checkingNow: "Comprobando ahora…",
            lineChecking: "Última comprobación: {time} · Intento {attempt} · Comprobando ahora…",
            lessThanAMinute: "menos de un minuto",
            minutes: "{minutes} min",
        },
    },
    signatureMismatch: {
        commonCausesTitle: "Causas frecuentes:",
        payloadModified: "El contenido se modificó después de firmarlo",
        signingKeyMismatch: "La clave de firma no coincide o se ha rotado",
        expiredOrReusedToken: "Reenvío con un token caducado o reutilizado",
        bodyFieldMismatch: "Faltan campos en el cuerpo o hay campos adicionales",
    },
} as const;

export default es;
