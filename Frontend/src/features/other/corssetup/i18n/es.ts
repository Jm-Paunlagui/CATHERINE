/** ⚠ Machine-drafted Spanish — needs native-speaker review before release. */
/** Spanish copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-es.md); human native sign-off pending. */
import type { AppPath } from "@/lib/navigation/types";
import type { CORSSetupText } from "./en-US";

const es: CORSSetupText = {
    sections: {
        overview: "Descripción general",
        lanIp: "Usar la IP de tu red local",
        findIp: "Encontrar tu IP",
        configure: "Configurar CORS",
        howItWorks: "Cómo se resuelve CORS",
        allowed: "Métodos y encabezados",
        production: "Refuerzo para producción",
        troubleshooting: "Solución de problemas",
        next: "Siguientes pasos",
    },
    hero: {
        kicker: "Primeros pasos",
        title: "Configuración de {product}",
        summary: "CATHERINE se vincula de forma predeterminada a **todas las interfaces de red**, así que puedes acceder mediante la **IP de red local** de tu equipo, no mediante `localhost`. Esta página muestra cómo conectar el frontend, la URL base de la API y `CORS_ORIGINS` del backend para que el navegador pueda comunicarse con la API.",
        badges: ["HOST=0.0.0.0", "allowedDevOrigins", "CORS con credenciales", "Protección CWE-942"],
    },
    lanIp: {
        title: "Usa la IP de tu red local, no localhost",
        intro: "Ambos servidores escuchan en todas las interfaces (backend `HOST=0.0.0.0`; `next dev` se ejecuta sin `-H`), por lo que otros dispositivos de tu red pueden acceder a la aplicación mediante la IP de tu equipo; por ejemplo, frontend `http://192.168.0.193:5173`, API `http://192.168.0.193:2108`. `localhost` solo funciona en el propio equipo anfitrión.",
        cards: {
            backend: {
                title: "Backend — HOST=0.0.0.0",
                body: "Express escucha en todas las interfaces (Backend/.env). Disponible en http://<your-lan-ip>:2108.",
            },
            frontend: {
                title: "Frontend — next dev en el puerto 5173",
                body: "El servidor de desarrollo de Next.js escucha en todas las interfaces y muestra una URL de red. La página se carga en http://<your-lan-ip>:5173, pero los recursos de desarrollo necesitan allowedDevOrigins (más abajo).",
            },
        },
        backendEnvTitle: "Backend/.env",
        devOriginsIntro: "Next.js 16 bloquea el acceso entre orígenes a sus recursos de desarrollo (`/_next/*`, el WebSocket de recarga en caliente) desde cualquier host que no sea `localhost`: responden `403` y la terminal muestra la advertencia `Blocked cross-origin request to Next.js dev resource`. Si abres el servidor de desarrollo mediante la IP de tu red local, añade ese host a `allowedDevOrigins` en `Frontend/next.config.ts` (solo nombres de host: sin esquema ni puerto; `*` coincide con un segmento) y reinicia `bun run dev`. Solo afecta a `next dev`; no afecta a la exportación estática.",
        nextConfigTitle: "Frontend/next.config.ts",
    },
    findIp: {
        title: "Encontrar la IP de tu equipo",
        intro: "La opción más sencilla: inicia el frontend; `next dev` muestra la URL de **red**. También puedes consultarla directamente.",
        devOutputTitle: "bun run dev — salida de Next.js",
        lookupTitle: "Consultar directamente",
        calloutTitle: "Tu IP podría cambiar",
        callout: "La IP de red local asignada por DHCP puede cambiar al volver a conectarte. Para tener una dirección estable, configura una IP estática o una reserva DHCP en el enrutador y usa esa dirección en todo lo que sigue.",
    },
    configure: {
        title: "Configurar CORS para tu IP",
        intro: "Dos ajustes deben apuntar a tu IP de red local. Sustituye `192.168.0.193` por **tu** IP del paso anterior.",
        frontendStep: "1 — Indica al frontend la IP de la API",
        frontendEnvTitle: "Frontend/.env",
        backendStep: "2 — Permite el origen del frontend en el backend",
        origins: "`CORS_ORIGINS` es una lista de **orígenes del navegador** separados por comas (esquema + host + puerto, sin ruta). Añade el origen IP desde el que realmente cargas la aplicación.",
        backendEnvTitle: "Backend/.env",
        restartTitle: "Reinicia después de editar .env",
        restart: "El backend lee `Backend/.env` al iniciarse: reinícialo después de editarlo. Los valores `NEXT_PUBLIC_*` se insertan en el paquete al iniciar `next dev` (y durante `next build`), así que reinicia `bun run dev` o vuelve a compilar después de editar `Frontend/.env`.",
    },
    resolve: {
        title: "Cómo se resuelve un origen",
        intro: "`CorsMiddleware` comprueba en orden el encabezado `Origin` de cada solicitud:",
        decisions: ["Sin encabezado `Origin` (solicitudes del mismo origen, curl o entre servidores) → **permitido**.", "El origen aparece en `CORS_ORIGINS` → **permitido**.", "El origen coincide con un patrón dinámico (abajo) → **permitido**.", "En los demás casos → **bloqueado** y registrado (`CORS: origin blocked — …`)."],
        patternsTitle: "Patrones dinámicos",
        patterns: {
            loopback: { name: "localhost · 127.0.0.1", value: "Loopback: siempre permitido en cualquier puerto y entorno." },
            privateRanges: {
                name: "192.168.x.x · 10.x.x.x · 172.16–31.x.x",
                value: "Rangos privados (RFC-1918): permitidos en desarrollo o cuando CORS_ALLOW_BROAD_PATTERNS=true. Por eso tu IP local funciona automáticamente durante el desarrollo.",
            },
            intranetTlds: {
                name: "*.local · *.lan · *.corp · *.vpn · *.internal",
                value: "Dominios internos: misma regla, solo en desarrollo o con autorización explícita.",
            },
        },
        developmentTitle: "En desarrollo, la IP de tu red local funciona directamente",
        development: "Con `NODE_ENV=development`, el patrón `192.168.x.x` ya permite `http://192.168.0.193:5173` sin modificar `CORS_ORIGINS`. De todas formas, debes añadirlo explícitamente para producción (siguiente sección).",
    },
    allowed: {
        title: "Métodos y encabezados permitidos",
        intro: "Valores predeterminados de `CorsMiddleware` (se pueden sustituir por instancia mediante opciones del constructor):",
        rows: {
            credentials: { name: "credentials", value: "true — se permiten cookies y el encabezado Authorization (necesarios para la cookie JWT HTTP-only)." },
            methods: { name: "methods", value: "GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD" },
            allowedHeaders: { name: "allowedHeaders", value: "Content-Type, Authorization, X-CSRF-Token, X-Request-ID, X-Requested-With, X-Client-Username, X-Client-Id, Accept, Accept-Encoding, Accept-Language, Cache-Control" },
            exposedHeaders: { name: "exposedHeaders", value: "X-Request-ID, X-Response-Time, X-CSRF-Token, Content-Disposition, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset" },
            maxAge: { name: "maxAge", value: "86400s — los navegadores guardan en caché el resultado de la comprobación previa (OPTIONS) durante 24 h." },
            optionsSuccessStatus: { name: "optionsSuccessStatus", value: "200 — las respuestas de comprobación previa devuelven 200." },
        },
    },
    production: {
        title: "Refuerzo para producción",
        intro: "En producción, los patrones amplios de redes privadas representan un riesgo (**CWE-942: política permisiva entre dominios**), ya que, de lo contrario, se podría confiar en un atacante del mismo segmento de red. Por eso:",
        items: {
            disableBroadPatterns: {
                title: "NODE_ENV=production desactiva los patrones amplios",
                body: "Solo se aceptan CORS_ORIGINS (explícitos) y loopback. Debes incluir todos los orígenes reales del frontend.",
            },
            exactOrigins: {
                title: "Enumera los orígenes exactos",
                body: "Añade cada esquema+host+puerto desde el que sirvas la interfaz, por ejemplo, https://app.example.com o http://192.168.0.193:5173.",
            },
            optInPatterns: {
                title: "CORS_ALLOW_BROAD_PATTERNS=true vuelve a habilitar los patrones amplios",
                body: "Opción de activación explícita solo para intranets de confianza; nunca la uses en despliegues expuestos a Internet.",
            },
        },
        envTitle: "Backend/.env (producción)",
        wildcardTitle: "Nunca uses un comodín con credenciales",
        wildcard: "Como `credentials: true`, la API devuelve el origen permitido específico; nunca puede ser `*`. En producción, incluye siempre orígenes exactos en la lista permitida.",
    },
    troubleshooting: {
        title: "Solución de problemas",
        items: {
            blockedOrigin: {
                symptom: "Consola del navegador: «Origin … not allowed by CORS»",
                fix: "El origen exacto (esquema + host + puerto) no está permitido. Añádelo a CORS_ORIGINS o confirma que usas una IP de red privada en desarrollo.",
            },
            failedApiCalls: {
                symptom: "La interfaz se carga, pero fallan todas las llamadas a la API",
                fix: "NEXT_PUBLIC_API_BASE_URL en Frontend/.env apunta al host o puerto equivocado. Debe ser http://<your-lan-ip>:2108/api/v1/ (con la barra final).",
            },
            otherDevice: {
                symptom: "Funciona en localhost, pero falla desde otro dispositivo",
                fix: "Abriste la interfaz con la IP de red local, pero CORS_ORIGINS solo incluye localhost. Añade el origen http://<your-lan-ip>:5173.",
            },
            devOriginBlocked: {
                symptom: "Terminal: «Blocked cross-origin request to Next.js dev resource» (no hay recarga en caliente mediante la IP local)",
                fix: "El host desde el que abriste el servidor de desarrollo no figura en allowedDevOrigins. Añade el nombre de host (p. ej., 192.168.0.193, sin esquema ni puerto) a allowedDevOrigins en Frontend/next.config.ts y reinicia bun run dev.",
            },
            envNotUpdated: {
                symptom: "Se modificó .env, pero no cambió nada",
                fix: "Reinicia el backend después de editar Backend/.env. Los valores NEXT_PUBLIC_* se insertan al iniciar next dev o durante la compilación; reinicia bun run dev (o vuelve a compilar) después de editar Frontend/.env.",
            },
            missingSession: {
                symptom: "El inicio de sesión funciona, pero falta la sesión o la cookie",
                fix: "CORS con credenciales requiere un origen exacto (no *). CATHERINE establece credentials: true y devuelve el origen coincidente; comprueba que esté en la lista permitida y que no se omita por un patrón en producción.",
            },
        },
    },
    next: {
        title: "Siguientes pasos",
        items: {
            gettingStarted: { label: "Primeros pasos", to: "/about/getting-started" as AppPath, desc: "Configuración completa: requisitos previos, secretos y ejecución de la aplicación." },
            databaseConnection: { label: "Conexión a la base de datos", to: "/about/database-connection" as AppPath, desc: "Registro de conexiones, grupos de conexiones y ORM integrado." },
            envReference: { code: "Backend/.env.example", desc: "Sección de CORS: CORS_ORIGINS y CORS_ALLOW_BROAD_PATTERNS." },
            middlewareReference: { code: "Backend/src/middleware/security/CorsMiddleware.ts", desc: "Implementación de CORS que tiene en cuenta la red." },
        },
    },
    footer: "Plantilla CATHERINE · CORS con reconocimiento de red · Reforzada frente a CWE-942",
};

export default es;
