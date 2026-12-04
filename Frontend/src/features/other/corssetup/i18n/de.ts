/** ⚠ Machine-drafted German — needs native review before release. */
/** German copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-de.md); human native sign-off pending. */
import type { CORSSetupText } from "./en-US";

const de: CORSSetupText = {
    sections: {
        overview: "Überblick",
        lanIp: "Ihre LAN-IP verwenden",
        findIp: "IP-Adresse finden",
        configure: "CORS konfigurieren",
        howItWorks: "So wird CORS aufgelöst",
        allowed: "Methoden und Header",
        production: "Absicherung für Produktion",
        troubleshooting: "Fehlerbehebung",
        next: "Wie geht es weiter?",
    },
    hero: {
        kicker: "Erste Schritte",
        title: "{product}-Einrichtung",
        summary: "CATHERINE bindet standardmäßig an **alle Netzwerkschnittstellen** – Sie erreichen die Anwendung daher über die **LAN-IP** Ihres Rechners und nicht über `localhost`. Diese Seite zeigt, wie Sie Frontend, API-Basis-URL und `CORS_ORIGINS` im Backend konfigurieren, damit der Browser mit der API kommunizieren darf.",
        badges: ["HOST=0.0.0.0", "allowedDevOrigins", "CORS mit Zugangsdaten", "CWE-942 abgesichert"],
    },
    lanIp: {
        title: "Verwenden Sie Ihre LAN-IP statt localhost",
        intro: "Beide Server lauschen auf allen Schnittstellen (Backend `HOST=0.0.0.0`; `next dev` läuft ohne `-H`). Daher ist die Anwendung für andere Geräte in Ihrem Netzwerk über die IP-Adresse Ihres Rechners erreichbar – z. B. Frontend `http://192.168.0.193:5173`, API `http://192.168.0.193:2108`. `localhost` funktioniert nur direkt auf dem Host-Rechner.",
        cards: {
            backend: {
                title: "Backend – HOST=0.0.0.0",
                body: "Express lauscht auf allen Schnittstellen (Backend/.env). Erreichbar unter http://<your-lan-ip>:2108.",
            },
            frontend: {
                title: "Frontend – next dev auf Port 5173",
                body: "Der Next.js-Entwicklungsserver lauscht auf allen Schnittstellen und gibt eine Netzwerk-URL aus. Die Seite lädt unter http://<your-lan-ip>:5173 – die Entwicklungsressourcen benötigen jedoch allowedDevOrigins (siehe unten).",
            },
        },
        backendEnvTitle: "Backend/.env",
        devOriginsIntro:
            "Next.js 16 blockiert ursprungsübergreifende Zugriffe auf seine Entwicklungsressourcen (`/_next/*`, den Hot-Reload-WebSocket) von jedem Host außer `localhost` – sie antworten mit `403`, und im Terminal erscheint die Warnung `Blocked cross-origin request to Next.js dev resource`. Wenn Sie den Entwicklungsserver über Ihre LAN-IP öffnen, tragen Sie diesen Host in `allowedDevOrigins` in `Frontend/next.config.ts` ein (nur Hostnamen – ohne Schema und Port; `*` steht für genau ein Segment) und starten Sie `bun run dev` neu. Die Einstellung wirkt nur auf `next dev`; der statische Export bleibt unverändert.",
        nextConfigTitle: "Frontend/next.config.ts",
    },
    findIp: {
        title: "IP-Adresse Ihres Rechners finden",
        intro: "Am einfachsten: Starten Sie das Frontend – `next dev` gibt die **Netzwerk**-URL aus. Oder ermitteln Sie die Adresse direkt.",
        devOutputTitle: "bun run dev – Next.js-Ausgabe",
        lookupTitle: "Direkt ermitteln",
        calloutTitle: "Ihre IP-Adresse kann sich ändern",
        callout: "Eine per DHCP zugewiesene LAN-IP kann sich nach einer erneuten Verbindung ändern. Für eine stabile Adresse legen Sie eine statische IP-Adresse oder eine DHCP-Reservierung im Router fest und verwenden Sie diese anschließend überall unten.",
    },
    configure: {
        title: "CORS für Ihre IP konfigurieren",
        intro: "Zwei Einstellungen müssen auf Ihre LAN-IP zeigen. Ersetzen Sie `192.168.0.193` durch Ihre **eigene** IP aus dem vorherigen Schritt.",
        frontendStep: "1 – Frontend auf die API-IP ausrichten",
        frontendEnvTitle: "Frontend/.env",
        backendStep: "2 – Frontend-Ursprung im Backend erlauben",
        origins: "`CORS_ORIGINS` ist eine durch Kommas getrennte Zulassungsliste von **Browser-Ursprüngen** (Schema + Host + Port, ohne Pfad). Fügen Sie den IP-Ursprung hinzu, unter dem Sie die Anwendung tatsächlich öffnen.",
        backendEnvTitle: "Backend/.env",
        restartTitle: "Nach Änderungen an .env neu starten",
        restart: "Das Backend liest `Backend/.env` beim Start ein – starten Sie es nach Änderungen neu. `NEXT_PUBLIC_*`-Werte werden beim Start von `next dev` (und bei `next build`) in das Bundle eingebettet; starten Sie daher nach Änderungen an `Frontend/.env` `bun run dev` neu oder erstellen Sie den Build neu.",
    },
    resolve: {
        title: "So wird ein Ursprung aufgelöst",
        intro: "`CorsMiddleware` prüft den `Origin`-Header jeder Anfrage der Reihe nach:",
        decisions: ["Kein `Origin`-Header (gleichursprüngliche Anfragen, curl, Server-zu-Server) → **erlaubt**.", "Der Ursprung steht in `CORS_ORIGINS` → **erlaubt**.", "Der Ursprung entspricht einem dynamischen Muster (siehe unten) → **erlaubt**.", "Andernfalls → **blockiert** und protokolliert (`CORS: origin blocked – …`)."],
        patternsTitle: "Dynamische Muster",
        patterns: {
            loopback: { name: "localhost · 127.0.0.1", value: "Loopback – in jeder Umgebung auf jedem Port immer erlaubt." },
            privateRanges: {
                name: "192.168.x.x · 10.x.x.x · 172.16–31.x.x",
                value: "Private (RFC-1918) Bereiche – in der Entwicklungsumgebung oder mit CORS_ALLOW_BROAD_PATTERNS=true erlaubt. Deshalb funktioniert Ihre LAN-IP in der Entwicklung automatisch.",
            },
            intranetTlds: {
                name: "*.local · *.lan · *.corp · *.vpn · *.internal",
                value: "Intranet-TLDs – dieselbe Regel: nur in der Entwicklung oder nach ausdrücklicher Freigabe.",
            },
        },
        developmentTitle: "In der Entwicklung funktioniert Ihre LAN-IP direkt",
        development: "Mit `NODE_ENV=development` erlaubt das Muster `192.168.x.x` bereits `http://192.168.0.193:5173`, ohne `CORS_ORIGINS` anzupassen. Für die Produktion müssen Sie den Ursprung dennoch ausdrücklich eintragen (nächster Abschnitt).",
    },
    allowed: {
        title: "Erlaubte Methoden und Header",
        intro: "Die in `CorsMiddleware` hinterlegten Standardwerte (pro Instanz über Konstruktoroptionen überschreibbar):",
        rows: {
            credentials: { name: "credentials", value: "true – Cookies und der Authorization-Header sind erlaubt (erforderlich für das HTTP-only-JWT-Cookie)." },
            methods: { name: "methods", value: "GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD" },
            allowedHeaders: { name: "allowedHeaders", value: "Content-Type, Authorization, X-CSRF-Token, X-Request-ID, X-Requested-With, X-Client-Username, X-Client-Id, Accept, Accept-Encoding, Accept-Language, Cache-Control" },
            exposedHeaders: { name: "exposedHeaders", value: "X-Request-ID, X-Response-Time, X-CSRF-Token, Content-Disposition, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset" },
            maxAge: { name: "maxAge", value: "86400s – Browser speichern das Ergebnis der Preflight-Anfrage (OPTIONS) 24 Stunden." },
            optionsSuccessStatus: { name: "optionsSuccessStatus", value: "200 – Preflight-Antworten liefern den Status 200." },
        },
    },
    production: {
        title: "Absicherung für die Produktion",
        intro: "In der Produktion stellen weit gefasste Muster für private Netzwerke ein Risiko dar (**CWE-942: zu permissive domänenübergreifende Richtlinie**) – andernfalls könnte ein Angreifer im selben Netzwerksegment als vertrauenswürdig gelten. Deshalb:",
        items: {
            disableBroadPatterns: {
                title: "NODE_ENV=production deaktiviert weit gefasste Muster",
                body: "Nur CORS_ORIGINS (explizit) und Loopback werden berücksichtigt. Jeder tatsächliche Frontend-Ursprung muss aufgeführt sein.",
            },
            exactOrigins: {
                title: "Exakte Ursprünge aufführen",
                body: "Fügen Sie jede Kombination aus Schema + Host + Port hinzu, unter der Sie die UI bereitstellen, z. B. https://app.example.com oder http://192.168.0.193:5173.",
            },
            optInPatterns: {
                title: "CORS_ALLOW_BROAD_PATTERNS=true aktiviert weit gefasste Muster erneut",
                body: "Nur als Opt-in-Ausnahme für vertrauenswürdige Intranets – niemals für öffentlich erreichbare Bereitstellungen.",
            },
        },
        envTitle: "Backend/.env (Produktion)",
        wildcardTitle: "Mit Zugangsdaten niemals einen Platzhalter verwenden",
        wildcard: "Da `credentials: true` gilt, gibt die API den konkreten erlaubten Ursprung zurück – er darf niemals `*` sein. Führen Sie in der Produktion immer eine Zulassungsliste exakter Ursprünge.",
    },
    troubleshooting: {
        title: "Fehlerbehebung",
        items: {
            blockedOrigin: {
                symptom: "Browserkonsole: „Origin … not allowed by CORS“",
                fix: "Der genaue Ursprung (Schema + Host + Port) ist nicht erlaubt. Fügen Sie ihn zu CORS_ORIGINS hinzu oder prüfen Sie, ob Sie in der Entwicklungsumgebung eine IP aus einem privaten Netzwerk verwenden.",
            },
            failedApiCalls: {
                symptom: "UI wird geladen, aber alle API-Aufrufe schlagen fehl",
                fix: "NEXT_PUBLIC_API_BASE_URL in Frontend/.env verweist auf den falschen Host oder Port. Erforderlich ist http://<your-lan-ip>:2108/api/v1/ (mit abschließendem Schrägstrich).",
            },
            otherDevice: {
                symptom: "Funktioniert auf localhost, aber nicht auf einem anderen Gerät",
                fix: "Sie haben die UI über die LAN-IP geöffnet, aber CORS_ORIGINS enthält nur localhost. Fügen Sie den Ursprung http://<your-lan-ip>:5173 hinzu.",
            },
            devOriginBlocked: {
                symptom: "Terminal: „Blocked cross-origin request to Next.js dev resource“ (kein Hot Reload über die LAN-IP)",
                fix: "Der Host, über den Sie den Entwicklungsserver geöffnet haben, steht nicht in allowedDevOrigins. Tragen Sie den Hostnamen (z. B. 192.168.0.193, ohne Schema und Port) in allowedDevOrigins in Frontend/next.config.ts ein und starten Sie bun run dev neu.",
            },
            envNotUpdated: {
                symptom: "Änderungen an .env zeigen keine Wirkung",
                fix: "Starten Sie das Backend nach Änderungen an Backend/.env neu. NEXT_PUBLIC_*-Werte werden beim Start von next dev bzw. beim Build eingebettet – starten Sie nach Änderungen an Frontend/.env bun run dev neu (oder erstellen Sie den Build neu).",
            },
            missingSession: {
                symptom: "Anmeldung erfolgreich, aber Sitzung/Cookie fehlt",
                fix: "CORS mit Zugangsdaten benötigt einen exakten Ursprung (nicht *). CATHERINE setzt credentials: true und gibt den passenden Ursprung zurück – stellen Sie sicher, dass er in der Zulassungsliste steht und in der Produktion nicht durch Muster übersprungen wird.",
            },
        },
    },
    next: {
        title: "Wie geht es weiter?",
        items: {
            gettingStarted: { label: "Erste Schritte", to: "/about/getting-started", desc: "Vollständige Einrichtung – Voraussetzungen, Geheimnisse und Start der Anwendung." },
            databaseConnection: { label: "Datenbankverbindung", to: "/about/database-connection", desc: "Verbindungsregister, Pools und das integrierte ORM." },
            envReference: { code: "Backend/.env.example", desc: "Der CORS-Abschnitt – CORS_ORIGINS und CORS_ALLOW_BROAD_PATTERNS." },
            middlewareReference: { code: "Backend/src/middleware/security/CorsMiddleware.ts", desc: "Die netzwerkbewusste CORS-Implementierung." },
        },
    },
    footer: "CATHERINE-Vorlage · Netzwerkbewusstes CORS · gegen CWE-942 gehärtet",
};

export default de;
