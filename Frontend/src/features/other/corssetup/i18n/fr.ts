/** ⚠ Machine-drafted French — needs native-speaker review before release. */
/** French copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-fr.md); human native sign-off pending. */
import type { CORSSetupText } from "./en-US";
import enUS from "./en-US";

const fr: CORSSetupText = {
    ...enUS,
    sections: {
        overview: "Présentation",
        lanIp: "Utiliser votre IP LAN",
        findIp: "Trouver votre adresse IP",
        configure: "Configurer CORS",
        howItWorks: "Résolution des origines CORS",
        allowed: "Méthodes et en-têtes",
        production: "Renforcement en production",
        troubleshooting: "Dépannage",
        next: "Pour aller plus loin",
    },
    hero: {
        ...enUS.hero,
        kicker: "Bien démarrer",
        title: "Configuration {product}",
        summary: "Par défaut, CATHERINE écoute sur **toutes les interfaces réseau** : vous y accédez donc via l’**adresse IP LAN** de votre machine, et non via `localhost`. Cette page explique comment configurer le frontend, l’URL de base de l’API et `CORS_ORIGINS` dans le backend afin que le navigateur puisse communiquer avec l’API.",
        badges: ["HOST=0.0.0.0", "allowedDevOrigins", "CORS avec identifiants", "Protection CWE-942"],
    },
    lanIp: {
        ...enUS.lanIp,
        title: "Utilisez votre IP LAN, pas localhost",
        intro: "Les deux serveurs écoutent sur toutes les interfaces (backend `HOST=0.0.0.0` ; `next dev` s’exécute sans `-H`). L’application est donc accessible depuis les autres appareils de votre réseau via l’adresse IP de votre machine — par exemple, frontend `http://192.168.0.193:5173`, API `http://192.168.0.193:2108`. `localhost` ne fonctionne que sur la machine hôte.",
        cards: {
            backend: { title: "Backend — HOST=0.0.0.0", body: "Express écoute sur toutes les interfaces (Backend/.env). Accessible à l’adresse http://<your-lan-ip>:2108." },
            frontend: { title: "Frontend — next dev sur le port 5173", body: "Le serveur de développement Next.js écoute sur toutes les interfaces et affiche une URL réseau. La page est accessible à l’adresse http://<your-lan-ip>:5173, mais les ressources de développement nécessitent allowedDevOrigins (voir ci-dessous)." },
        },
        devOriginsIntro: "Next.js 16 bloque l’accès inter-origines à ses ressources de développement (`/_next/*`, la WebSocket de rechargement à chaud) depuis tout hôte autre que `localhost` : elles répondent `403` et le terminal affiche l’avertissement `Blocked cross-origin request to Next.js dev resource`. Si vous ouvrez le serveur de développement via votre IP LAN, ajoutez cet hôte à `allowedDevOrigins` dans `Frontend/next.config.ts` (noms d’hôte uniquement, sans schéma ni port ; `*` correspond à un seul segment), puis redémarrez `bun run dev`. Cela ne concerne que `next dev` ; l’export statique n’est pas affecté.",
    },
    findIp: {
        ...enUS.findIp,
        devOutputTitle: "bun run dev — sortie de Next.js",
        title: "Trouver l’adresse IP de votre machine",
        intro: "Le plus simple : démarrez le frontend — `next dev` affiche l’URL **Network**. Vous pouvez aussi rechercher directement l’adresse.",
        lookupTitle: "Rechercher directement",
        calloutTitle: "Votre adresse IP peut changer",
        callout: "Une adresse IP LAN attribuée par DHCP peut changer lors d’une reconnexion. Pour obtenir une adresse stable, définissez une IP statique ou une réservation DHCP sur votre routeur, puis utilisez-la partout ci-dessous.",
    },
    configure: {
        ...enUS.configure,
        title: "Configurer CORS pour votre adresse IP",
        intro: "Deux paramètres doivent pointer vers votre IP LAN. Remplacez `192.168.0.193` par **votre** adresse IP obtenue à l’étape précédente.",
        frontendStep: "1 — Indiquer au frontend l’adresse IP de l’API",
        backendStep: "2 — Autoriser l’origine du frontend dans le backend",
        origins: "`CORS_ORIGINS` est une liste d’autorisation d’**origines du navigateur** séparées par des virgules (schéma + hôte + port, sans chemin). Ajoutez l’origine IP depuis laquelle vous ouvrez réellement l’application.",
        restartTitle: "Redémarrer après toute modification de .env",
        restart: "Le backend lit `Backend/.env` au démarrage : redémarrez-le après toute modification. Les valeurs `NEXT_PUBLIC_*` sont intégrées au bundle au démarrage de `next dev` (et lors de `next build`) ; redémarrez donc `bun run dev` ou reconstruisez le projet après avoir modifié `Frontend/.env`.",
    },
    resolve: {
        ...enUS.resolve,
        title: "Résolution d’une origine",
        intro: "`CorsMiddleware` vérifie dans l’ordre l’en-tête `Origin` de chaque requête :",
        decisions: ["Aucun en-tête `Origin` (requêtes de même origine, curl, serveur à serveur) → **autorisée**.", "L’origine figure dans `CORS_ORIGINS` → **autorisée**.", "L’origine correspond à un motif dynamique (ci-dessous) → **autorisée**.", "Sinon → **bloquée** et consignée (`CORS: origin blocked — …`)."],
        patternsTitle: "Motifs dynamiques",
        patterns: {
            loopback: { name: "localhost · 127.0.0.1", value: "Boucle locale — toujours autorisée, quels que soient le port et l’environnement." },
            privateRanges: { name: "192.168.x.x · 10.x.x.x · 172.16–31.x.x", value: "Plages privées (RFC-1918) — autorisées en développement ou lorsque CORS_ALLOW_BROAD_PATTERNS=true. C’est pourquoi votre IP LAN fonctionne automatiquement en développement." },
            intranetTlds: { name: "*.local · *.lan · *.corp · *.vpn · *.internal", value: "TLD d’intranet — même règle : uniquement en développement ou après activation explicite." },
        },
        developmentTitle: "En développement, votre IP LAN fonctionne directement",
        development: "Avec `NODE_ENV=development`, le motif `192.168.x.x` autorise déjà `http://192.168.0.193:5173` sans modifier `CORS_ORIGINS`. Vous devez toutefois ajouter cette origine explicitement pour la production (section suivante).",
    },
    allowed: {
        ...enUS.allowed,
        title: "Méthodes et en-têtes autorisés",
        intro: "Valeurs par défaut intégrées à `CorsMiddleware` (remplaçables par instance via les options du constructeur) :",
        rows: {
            credentials: { name: "credentials", value: "true — les cookies et l’en-tête Authorization sont autorisés (nécessaire pour le cookie JWT HTTP-only)." },
            methods: { name: "methods", value: "GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD" },
            allowedHeaders: { name: "allowedHeaders", value: "Content-Type, Authorization, X-CSRF-Token, X-Request-ID, X-Requested-With, X-Client-Username, X-Client-Id, Accept, Accept-Encoding, Accept-Language, Cache-Control" },
            exposedHeaders: { name: "exposedHeaders", value: "X-Request-ID, X-Response-Time, X-CSRF-Token, Content-Disposition, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset" },
            maxAge: { name: "maxAge", value: "86400 s — les navigateurs mettent en cache le résultat du précontrôle (OPTIONS) pendant 24 h." },
            optionsSuccessStatus: { name: "optionsSuccessStatus", value: "200 — les réponses de précontrôle renvoient le statut 200." },
        },
    },
    production: {
        ...enUS.production,
        title: "Renforcement en production",
        intro: "En production, les motifs étendus de réseau privé présentent un risque (**CWE-942 : politique interdomaines trop permissive**) : un attaquant sur le même segment réseau pourrait autrement être considéré comme fiable. Par conséquent :",
        items: {
            disableBroadPatterns: { title: "NODE_ENV=production désactive les motifs étendus", body: "Seuls CORS_ORIGINS (liste explicite) et la boucle locale sont pris en compte. Chaque origine réelle du frontend doit figurer dans la liste." },
            exactOrigins: { title: "Indiquer les origines exactes", body: "Ajoutez chaque combinaison schéma+hôte+port depuis laquelle l’interface est servie, par exemple https://app.example.com ou http://192.168.0.193:5173." },
            optInPatterns: { title: "CORS_ALLOW_BROAD_PATTERNS=true réactive les motifs étendus", body: "Échappatoire à activer explicitement, réservée aux intranets de confiance — jamais pour les déploiements exposés à Internet." },
        },
        envTitle: "Backend/.env (production)",
        wildcardTitle: "N’utilisez jamais de caractère générique avec des identifiants",
        wildcard: "Comme `credentials: true` est activé, l’API renvoie l’origine autorisée précise : elle ne doit jamais être `*`. En production, ajoutez toujours les origines exactes à la liste d’autorisation.",
    },
    troubleshooting: {
        ...enUS.troubleshooting,
        title: "Dépannage",
        items: {
            blockedOrigin: { symptom: "Console du navigateur : « Origin … not allowed by CORS »", fix: "L’origine exacte (schéma + hôte + port) n’est pas autorisée. Ajoutez-la à CORS_ORIGINS ou vérifiez que vous utilisez une IP de réseau privé en développement." },
            failedApiCalls: { symptom: "L’interface se charge, mais tous les appels API échouent", fix: "NEXT_PUBLIC_API_BASE_URL dans Frontend/.env pointe vers un hôte ou un port incorrect. La valeur doit être http://<your-lan-ip>:2108/api/v1/ (avec la barre oblique finale)." },
            otherDevice: { symptom: "Fonctionne sur localhost, mais pas depuis un autre appareil", fix: "Vous avez ouvert l’interface via l’IP LAN, mais CORS_ORIGINS ne contient que localhost. Ajoutez l’origine http://<your-lan-ip>:5173." },
            devOriginBlocked: { symptom: "Terminal : « Blocked cross-origin request to Next.js dev resource » (pas de rechargement à chaud via l’IP LAN)", fix: "L’hôte depuis lequel vous avez ouvert le serveur de développement ne figure pas dans allowedDevOrigins. Ajoutez le nom d’hôte (par ex. 192.168.0.193, sans schéma ni port) à allowedDevOrigins dans Frontend/next.config.ts, puis redémarrez bun run dev." },
            envNotUpdated: { symptom: "La modification de .env n’a rien changé", fix: "Redémarrez le backend après avoir modifié Backend/.env. Les valeurs NEXT_PUBLIC_* sont intégrées au démarrage de next dev ou à la compilation : redémarrez bun run dev (ou reconstruisez le projet) après toute modification de Frontend/.env." },
            missingSession: { symptom: "La connexion réussit, mais la session ou le cookie manque", fix: "CORS avec identifiants exige une origine exacte (pas *). CATHERINE définit credentials: true et renvoie l’origine correspondante : vérifiez qu’elle figure dans la liste d’autorisation et qu’elle n’est pas ignorée par un motif en production." },
        },
    },
    next: {
        ...enUS.next,
        title: "Pour aller plus loin",
        items: {
            gettingStarted: { ...enUS.next.items.gettingStarted, label: "Bien démarrer", desc: "Configuration complète : prérequis, secrets et démarrage de l’application." },
            databaseConnection: { ...enUS.next.items.databaseConnection, label: "Connexion à la base de données", desc: "Registre des connexions, pools et ORM intégré." },
            envReference: { ...enUS.next.items.envReference, desc: "Section CORS — CORS_ORIGINS et CORS_ALLOW_BROAD_PATTERNS." },
            middlewareReference: { ...enUS.next.items.middlewareReference, desc: "Implémentation CORS adaptée au réseau." },
        },
    },
    footer: "Modèle CATHERINE · CORS adapté au réseau · renforcé contre CWE-942",
};

export default fr;
