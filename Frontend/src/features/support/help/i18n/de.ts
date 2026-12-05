/** ⚠ Machine-drafted German — needs native review before release. */
/** German copy reviewed against en-US source (AI localization review 2026-12-04, sources: docs/i18n/glossary-de.md); human native sign-off pending. */
import type { HelpCorpusCopy } from "@/features/support/help/help.types";

import type { HelpText } from "./en-US";

/**
 * Article corpus. Same category/article IDs and order as en-US; every highlight phrase occurs verbatim
 * in its German answer.
 * Quoted server-status banner strings must match `serverStatus` in the German shell dictionary.
 */
const corpus: HelpCorpusCopy = [
    {
        id: "account-login",
        label: "Konto und Anmeldung",
        description: "Passwörter, Anmeldung, Sitzungen und Kontosicherheit",
        articles: [
            {
                id: "lockout-policy",
                question: "Was passiert, wenn ich zu oft ein falsches Passwort eingebe?",
                answer: "Nach mehreren fehlgeschlagenen Anmeldeversuchen wird Ihr Konto vorübergehend gesperrt. Die Sperre ist progressiv – mit jedem weiteren Zyklus sinkt die Zahl der erlaubten Versuche und die Wartezeit wird länger, bevor Sie es erneut versuchen können. Wenn Sie alle Sperrzyklen ausschöpfen, nimmt das Konto überhaupt keine Anmeldungen mehr an und bleibt gesperrt, bis die Administration Ihr Passwort zurücksetzt.",
                highlight: [
                    { phrase: "wird Ihr Konto vorübergehend gesperrt", tone: "key" },
                    { phrase: "mit jedem weiteren Zyklus sinkt die Zahl der erlaubten Versuche und die Wartezeit wird länger", tone: "key" },
                    { phrase: "bis die Administration Ihr Passwort zurücksetzt", tone: "bad" },
                ],
                tags: ["Passwort", "Sperre", "Anmeldung", "gesperrt", "Fehlversuche", "blockiert", "zurücksetzen"],
            },
            {
                id: "lockout-escalation",
                question: "Wie lange dauert eine Anmeldesperre, und wird sie jedes Mal strenger?",
                answer: "Ja, sie verschärft sich absichtlich. Die erste Sperre ist kurz – nach einer kurzen Wartezeit können Sie es erneut versuchen. Doch jedes Mal, wenn Sie erneut gesperrt werden, verschärfen sich zwei Dinge: Sie haben weniger Versuche bis zur nächsten Sperre, und die Wartezeit bis zum nächsten Versuch wird länger. So wird jemand ausgebremst, der Ihr Passwort zu erraten versucht, während Sie kaum beeinträchtigt werden, wenn Sie sich nur ein- oder zweimal vertippt haben. Scheitern Sie an allen Stufen, nimmt das Konto überhaupt keine Anmeldungen mehr an. Erst wenn die Administration Ihr Passwort zurücksetzt, können Sie sich wieder anmelden – ab diesem Punkt hilft Warten nicht mehr.",
                highlight: [
                    { phrase: "Die erste Sperre ist kurz", tone: "good" },
                    { phrase: "verschärfen sich zwei Dinge", tone: "key" },
                    { phrase: "nimmt das Konto überhaupt keine Anmeldungen mehr an", tone: "bad" },
                ],
                tags: ["Sperre", "Eskalation", "progressiv", "Wartezeit", "erneut versuchen", "Versuche"],
            },
            {
                id: "session-timeout",
                question: "Warum wurde ich nach Inaktivität abgemeldet?",
                answer: "Ihre Sitzung nutzt einen kurzlebigen Zugangsnachweis, der nach etwa dreißig Minuten abläuft. Läuft er ab, meldet der Server ein Sitzungstimeout, und die App bringt Sie zurück zum Anmeldebildschirm, damit niemand eine unbeaufsichtigte Sitzung nutzen kann. Solange Sie aktiv sind, erneuert ein länger gültiger Nachweis den kurzlebigen Zugangsnachweis unbemerkt im Hintergrund. So können Sie weiterarbeiten, ohne sich erneut anzumelden.",
                highlight: [
                    { phrase: "nach etwa dreißig Minuten abläuft", tone: "key" },
                    { phrase: "bringt Sie zurück zum Anmeldebildschirm", tone: "key" },
                    { phrase: "erneuert ein länger gültiger Nachweis den kurzlebigen Zugangsnachweis unbemerkt im Hintergrund", tone: "good" },
                ],
                tags: ["Sitzung", "Sitzungstimeout", "Timeout", "inaktiv", "abgemeldet", "Ablauf", "Token"],
            },
            {
                id: "credentials-safe",
                question: "Wo wird mein Passwort gespeichert, und kann die Seite mein Anmelde-Token lesen?",
                answer: "Ihr Passwort wird niemals im Klartext gespeichert. Stattdessen wird nur ein kryptografischer Einweg-Hash aufbewahrt, aus dem auch die Administration das Passwort nicht auslesen kann. Nach erfolgreicher Anmeldung legt der Server Ihre Sitzung in einem sicheren, vom Browser verwalteten Cookie ab, das JavaScript auf der Seite nicht lesen kann. Ein Skript in Ihrem Browser kann Ihr Sitzungstoken daher niemals abgreifen, und der Nachweis wird automatisch mit jeder Anfrage übertragen, ohne dass die Seite ihn jemals selbst hält.",
                highlight: [
                    { phrase: "niemals im Klartext gespeichert", tone: "good" },
                    { phrase: "einem sicheren, vom Browser verwalteten Cookie ab, das JavaScript auf der Seite nicht lesen kann", tone: "good" },
                ],
                tags: ["Passwort", "Hash", "Cookie", "Token", "Sicherheit", "Zugangsdaten", "httponly"],
            },
            {
                id: "wrong-password-message",
                question: "Warum zeigt ein falscher Benutzername denselben Fehler wie ein falsches Passwort?",
                answer: "Das ist Absicht. Ein unbekannter Benutzername und ein korrekter Benutzername mit falschem Passwort liefern genau dieselbe Meldung. Würde die App im einen Fall „Benutzer existiert nicht“ und im anderen „falsches Passwort“ melden, könnte jemand das Anmeldeformular abtasten, um herauszufinden, welche Benutzernamen existieren. Eine identische Antwort für beide Fälle hält diese Information privat.",
                highlight: [{ phrase: "liefern genau dieselbe Meldung", tone: "key" }],
                tags: ["Fehler", "ungültige Zugangsdaten", "Benutzername", "Enumeration", "Sicherheit", "Anmeldung"],
            },
        ],
    },
    {
        id: "getting-started",
        label: "Erste Schritte",
        description: "Ein kurzer Überblick über die App und ihre wichtigsten Bereiche",
        articles: [
            {
                id: "what-is-this",
                question: "Was ist diese Anwendung?",
                answer: "Es ist eine Startvorlage – das Grundgerüst einer funktionsfähigen Webanwendung, auf dem Sie ein eigenes Produkt aufbauen können. Sie enthält die Bausteine, die jede ernsthafte Anwendung braucht, die aber niemand neu entwickeln möchte: sichere Anmeldung, rollenbasierter Zugriff, ein anpassbares Designsystem, Anfrageprotokollierung, Live-Metriken, Fehlerbehandlung und eine Datenbankschicht. Die Beispielseiten sind Referenzmaterial und zeigen, wie die einzelnen Bausteine funktionieren.",
                highlight: [
                    { phrase: "eine Startvorlage", tone: "key" },
                    { phrase: "sichere Anmeldung, rollenbasierter Zugriff, ein anpassbares Designsystem, Anfrageprotokollierung, Live-Metriken", tone: "key" },
                ],
                tags: ["erste Schritte", "Vorlage", "Überblick", "Einführung", "was ist"],
            },
            {
                id: "landing-pages",
                question: "Wo lande ich, wenn ich die App öffne oder mich angemeldet habe?",
                answer: "Beim Öffnen der App gelangen Sie zur öffentlichen Startseite, die die Vorlage vorstellt und eine Live-Sicherheitsdemo enthält. Nach der Anmeldung werden Sie zu Ihrem Dashboard geleitet – einer persönlichen Einstiegsseite, die Sie mit Namen begrüßt und nur die Verknüpfungen zeigt, die Ihre Rolle nutzen darf. Eine Rolle ohne verfügbare Verknüpfungen sieht einen klaren Leerzustand statt leerer Platzhalter.",
                highlight: [
                    { phrase: "öffentlichen Startseite", tone: "key" },
                    { phrase: "Ihrem Dashboard", tone: "key" },
                    { phrase: "nur die Verknüpfungen zeigt, die Ihre Rolle nutzen darf", tone: "good" },
                ],
                tags: ["Startseite", "Dashboard", "Einstieg", "erste Schritte", "Navigation"],
            },
            {
                id: "find-help",
                question: "Wie finde ich Antworten auf Fragen wie diese?",
                answer: "Auf zwei Wegen. Dieses Hilfecenter ist die vollständige Bibliothek – stöbern Sie rechts nach Kategorie oder nutzen Sie das Suchfeld oben, um direkt zu einer Antwort zu springen. Überall sonst in der App gibt es unten rechts eine schwebende Hilfe-Schaltfläche: Klicken Sie darauf (oder drücken Sie Strg+K), um dieselben Antworten zu durchsuchen, ohne die aktuelle Seite zu verlassen.",
                highlight: [
                    { phrase: "nutzen Sie das Suchfeld oben", tone: "key" },
                    { phrase: "unten rechts eine schwebende Hilfe-Schaltfläche", tone: "key" },
                ],
                tags: ["Hilfe", "Suche", "Assistent", "erste Schritte", "Support", "strg+k", "ctrl+k"],
            },
        ],
    },
    {
        id: "appearance",
        label: "Darstellung und Personalisierung",
        description: "Hell-/Dunkelmodus, Akzentpaletten, Layout und Transparenz",
        articles: [
            {
                id: "dark-mode",
                question: "Wie wechsle ich zwischen hellem und dunklem Modus?",
                answer: "Öffnen Sie den Personalisierungsbereich und wählen Sie einen Darstellungsmodus: Hell, Dunkel oder System. System folgt der Einstellung Ihres Betriebssystems und passt sich automatisch an, wenn Sie dort zwischen hell und dunkel wechseln. Ihre Wahl wird auf diesem Gerät gespeichert und bleibt beim nächsten Besuch erhalten.",
                highlight: [
                    { phrase: "Hell, Dunkel oder System", tone: "key" },
                    { phrase: "System folgt der Einstellung Ihres Betriebssystems", tone: "good" },
                ],
                tags: ["Dunkelmodus", "Hellmodus", "dunkel", "Design", "Darstellung", "System", "Farbschema"],
            },
            {
                id: "accent-palette",
                question: "Kann ich die Akzentfarben der App ändern?",
                answer: "Ja. Wählen Sie eine der benannten Paletten oder eine einzelne eigene Farbe, aus der die App ein ganzes passendes Farbschema ableitet. Sobald Sie wählen, färbt sich jeder Akzent in der App neu – Schaltflächen, Links, Hervorhebungen, Diagramme –, weil alle auf dieselben Farbvariablen verweisen. Text und Symbole bleiben auf jeder Palette lesbar, weil die App den Kontrast für hellen und dunklen Modus automatisch neu berechnet.",
                highlight: [
                    { phrase: "eine einzelne eigene Farbe, aus der die App ein ganzes passendes Farbschema ableitet", tone: "key" },
                    { phrase: "den Kontrast für hellen und dunklen Modus automatisch neu berechnet", tone: "good" },
                ],
                tags: ["Palette", "Akzent", "Farbe", "eigene Farbe", "Darstellung", "Design"],
            },
            {
                id: "layout-transparency",
                question: "Wofür sind die Layout- und Transparenzoptionen?",
                answer: "Das Layout schaltet die App-Hülle zwischen einer linken Seitenleiste und einer oberen Navigationsleiste um – wählen Sie, womit Sie lieber arbeiten. Transparenz schaltet die mattierten, unscharfen Hintergrundeffekte hinter Bereichen und Dialogen ein oder aus; ausgeschaltet erhalten Sie flache, einfarbige Flächen, die manche als ruhiger oder auf älterer Hardware als schneller empfinden. Beide Einstellungen werden auf diesem Gerät gespeichert.",
                highlight: [
                    { phrase: "einer linken Seitenleiste und einer oberen Navigationsleiste", tone: "key" },
                    { phrase: "Transparenz schaltet die mattierten, unscharfen Hintergrundeffekte", tone: "key" },
                ],
                tags: ["Layout", "Seitenleiste", "obere Leiste", "Transparenz", "Unschärfe", "Darstellung"],
            },
            {
                id: "personalize-stored",
                question: "Werden meine Darstellungseinstellungen geräteübergreifend synchronisiert?",
                answer: "Nein – die Personalisierung ist vollständig lokal. Ihre Auswahl für Modus, Palette, Layout und Transparenz wird nur in diesem Browser gespeichert und nie an den Server gesendet. Dadurch wird sie sofort geladen und funktioniert schon vor der Anmeldung, aber auf einem anderen Gerät oder Browser legen Sie sie erneut fest.",
                highlight: [
                    { phrase: "nur in diesem Browser gespeichert", tone: "key" },
                    { phrase: "nie an den Server gesendet", tone: "good" },
                ],
                tags: ["Personalisierung", "Synchronisierung", "lokal", "Speicher", "Gerät", "Einstellungen"],
            },
        ],
    },
    {
        id: "version-history",
        label: "Versionsverlauf",
        description: "Versionshinweise, das Versions-Badge und der Release Train",
        articles: [
            {
                id: "where-changelog",
                question: "Wo sehe ich, was sich zwischen Versionen geändert hat?",
                answer: "Die Seite „Versionsverlauf“ listet jeden Release-Eintrag auf – ein Datum, eine Versionsnummer, eine Überschrift und eine Aufzählung der Änderungen. Sie ist öffentlich, Sie können sie also schon vor der Anmeldung lesen, und das Versions-Badge in der App stammt aus dem neuesten Eintrag dort.",
                highlight: [
                    { phrase: "ein Datum, eine Versionsnummer, eine Überschrift und eine Aufzählung der Änderungen", tone: "key" },
                    { phrase: "Sie ist öffentlich", tone: "good" },
                ],
                tags: ["Changelog", "Version", "Versionshinweise", "Verlauf", "Aktualisierungen"],
            },
            {
                id: "version-badge",
                question: "Was bedeutet das Versions-Badge neben dem App-Namen?",
                answer: "Es zeigt die aktuelle Version und ihre Release-Stufe. Ein Release durchläuft mehrere Stufen – Entwicklung, Alpha, Beta, Release Candidate und schließlich stabil. Das Badge zeigt die Stufe des neuesten veröffentlichten Eintrags. Eine Stufe vor „stabil“ signalisiert, dass der Build noch in Entwicklung ist; „stabil“ kennzeichnet ein fertiges Release.",
                highlight: [
                    { phrase: "Entwicklung, Alpha, Beta, Release Candidate und schließlich stabil", tone: "key" },
                    { phrase: "„stabil“ kennzeichnet ein fertiges Release", tone: "good" },
                ],
                tags: ["Version", "Badge", "Stufe", "stabil", "Beta", "Release Train", "semver"],
            },
        ],
    },
    {
        id: "money-currency",
        label: "Geld und Währung",
        description: "Wie Beträge gespeichert, formatiert und exakt gehalten werden",
        articles: [
            {
                id: "money-exact",
                question: "Warum wird Geld in dieser App so sorgfältig behandelt?",
                answer: "Gewöhnliche Computerzahlen können viele Dezimalbeträge nicht exakt speichern – ein klassisches Beispiel: 0,1 plus 0,2 ergibt nicht genau 0,3. Für Geld ist das inakzeptabel, daher führt die App jeden Betrag als exakten Dezimalwert, der bei Berechnungen nie gerundet wird. Ein Betrag wird nur für die Anzeige formatiert; der exakte Wert bleibt darunter immer erhalten.",
                highlight: [
                    { phrase: "exakten Dezimalwert, der bei Berechnungen nie gerundet wird", tone: "good" },
                    { phrase: "der exakte Wert bleibt darunter immer erhalten", tone: "good" },
                ],
                tags: ["Geld", "Währung", "Dezimal", "Rundung", "exakt", "Genauigkeit"],
            },
            {
                id: "display-vs-stored",
                question: "Warum zeigt ein angezeigter Betrag manchmal weniger Nachkommastellen als eingegeben?",
                answer: "Jede Währung hat eine Anzeigeskala – wie viele Nachkommastellen sie auf dem Bildschirm zeigt. Die meisten Währungen zeigen zwei Stellen; manche keine (wie der japanische Yen) und einige drei. Das betrifft nur die Darstellung. Der gespeicherte Wert behält seine volle Genauigkeit, ein Betrag mit zwei angezeigten Stellen ist also formatiert, nicht gerundet – der exakte Wert ist im Hintergrund weiterhin vorhanden.",
                highlight: [
                    { phrase: "wie viele Nachkommastellen sie auf dem Bildschirm zeigt", tone: "key" },
                    { phrase: "formatiert, nicht gerundet", tone: "good" },
                ],
                tags: ["Anzeige", "Nachkommastellen", "Skala", "Währung", "Format", "Rundung"],
                detail: {
                    formula: {
                        label: "Angezeigter Betrag",
                        text: "gespeicherter Wert → auf die Anzeigeskala der Währung formatieren (Wert unverändert)",
                    },
                    defList: {
                        label: "Begriffe",
                        items: [
                            { name: "Gespeicherter Wert", desc: "Der exakte, intern gespeicherte Betrag in voller Genauigkeit.", color: "purple" },
                            { name: "Anzeigeskala", desc: "Wie viele Nachkommastellen eine Währung auf dem Bildschirm zeigt (0, 2 oder 3).", color: "blue" },
                        ],
                    },
                    example: {
                        title: "Ein Betrag, der mehr Stellen speichert, als er zeigt",
                        variant: "info",
                        steps: [
                            { label: "Gespeicherter Wert", value: "1500,5000" },
                            { label: "Anzeigeskala der Währung", value: "2 Stellen" },
                        ],
                        result: "Angezeigt als 1.500,50 – der exakte Wert bleibt unberührt",
                        exampleLabel: "Beispiel",
                        resultLabel: "Ergebnis",
                    },
                    callout: {
                        variant: "info",
                        text: "{mark} Eine Währung mit weniger angezeigten Stellen wird nur zur besseren Lesbarkeit formatiert.",
                        mark: "Die Anzeige rundet den gespeicherten Wert nie.",
                    },
                },
            },
            {
                id: "money-inert",
                question: "Zieht diese App Geld ein oder führt sie ein Guthabenkonto?",
                answer: "Nein. Die Geldfunktion ist ein Werkzeugkasten, kein Produkt. Es gibt kein Guthabenkonto, kein Hauptbuch und keinen Zahlungsbildschirm – nur das exakte Dezimal-Fundament, auf dem ein Projekt eine Geldfunktion aufbauen würde. Solange keine Basiswährung konfiguriert ist, bleibt die Geldmechanik vollständig inaktiv.",
                highlight: [
                    { phrase: "ein Werkzeugkasten, kein Produkt", tone: "key" },
                    { phrase: "bleibt die Geldmechanik vollständig inaktiv", tone: "good" },
                ],
                tags: ["Geld", "Guthaben", "Zahlung", "Funktion", "Währung", "Werkzeugkasten"],
            },
        ],
    },
    {
        id: "dashboard-home",
        label: "Dashboard und Startseite",
        description: "Die öffentliche Startseite und Ihr Dashboard nach der Anmeldung",
        articles: [
            {
                id: "home-vs-dashboard",
                question: "Was ist der Unterschied zwischen Startseite und Dashboard?",
                answer: "Die Startseite ist die öffentliche Titelseite – jeder kann sie sehen, und sie stellt die Vorlage mit einer Live-Sicherheitsdemonstration vor. Im Dashboard landet jede angemeldete Person nach dem Login. Es begrüßt Sie persönlich und zeigt die Verknüpfungen, die Ihre Rolle erreichen kann, sodass zwei verschiedene Rollen zwei verschiedene Dashboards sehen.",
                highlight: [
                    { phrase: "Die Startseite ist die öffentliche Titelseite", tone: "key" },
                    { phrase: "Im Dashboard landet jede angemeldete Person", tone: "key" },
                ],
                tags: ["Startseite", "Dashboard", "Einstieg", "öffentlich", "Verknüpfungen"],
            },
            {
                id: "security-demo",
                question: "Was ist die Live-Sicherheitsdemo auf der Startseite?",
                answer: "Es ist ein Bereich, der typische bösartige Anfragen an das laufende Backend sendet und Ihnen zeigt, ob jede davon blockiert wurde. Es ist eine echte Demonstration, kein Mock-up – der Beweis, dass die Sicherheitsschichten der App die Angriffe, für die sie gebaut sind, tatsächlich abfangen.",
                highlight: [
                    { phrase: "typische bösartige Anfragen an das laufende Backend sendet", tone: "key" },
                    { phrase: "eine echte Demonstration, kein Mock-up", tone: "good" },
                ],
                tags: ["Sicherheitsdemo", "Startseite", "Angriff", "blockiert", "Abwehr", "live"],
            },
            {
                id: "dashboard-shortcuts",
                question: "Warum sehe ich auf dem Dashboard andere Verknüpfungen als ein Kollege?",
                answer: "Jede Verknüpfung legt fest, welche Rollen sie nutzen dürfen, und das Dashboard zeigt Ihnen nur die, die zu Ihrer Rolle passen. Eine höher berechtigte Rolle sieht mehr Verknüpfungen, eine einfache Rolle weniger. Das ist ein Komfortfilter über den echten Zugriffsprüfungen – der Server erzwingt die Berechtigungen bei jeder Anfrage, unabhängig davon, was das Dashboard anzeigt.",
                highlight: [
                    { phrase: "zeigt Ihnen nur die, die zu Ihrer Rolle passen", tone: "key" },
                    { phrase: "der Server erzwingt die Berechtigungen bei jeder Anfrage", tone: "good" },
                ],
                tags: ["Dashboard", "Verknüpfungen", "Rolle", "Berechtigungen", "Zugriff"],
            },
        ],
    },
    {
        id: "errors-troubleshooting",
        label: "Fehler und Fehlerbehebung",
        description: "Was Fehlerseiten bedeuten und wann die ganze Seite neu lädt",
        articles: [
            {
                id: "full-page-vs-inline",
                question: "Warum übernehmen manche Fehler den ganzen Bildschirm, während andere an Ort und Stelle bleiben?",
                answer: "Die App unterscheidet zwei Arten von Fehlern. Eine ganzseitige Übernahme gibt es nur, wenn der aktuelle Bildschirm wirklich nicht weitermachen kann – Ihre Sitzung ist beendet, die ganze App wird gedrosselt, oder der Server antwortet nicht. Alles andere – eine Validierungsmeldung, eine Berechtigungsablehnung, ein Datensatzkonflikt – bleibt direkt dort, wo Sie arbeiten, sodass Sie nie ein halb ausgefülltes Formular verlieren, nur um eine bloße Validierungsmeldung zu sehen.",
                highlight: [
                    { phrase: "Eine ganzseitige Übernahme gibt es nur, wenn der aktuelle Bildschirm wirklich nicht weitermachen kann", tone: "key" },
                    { phrase: "bleibt direkt dort, wo Sie arbeiten", tone: "good" },
                    { phrase: "nie ein halb ausgefülltes Formular verlieren", tone: "good" },
                ],
                tags: ["Fehler", "ganze Seite", "inline", "Übernahme", "Validierung", "Fehlerbehebung"],
            },
            {
                id: "error-envelope",
                question: "Warum sehen Fehlermeldungen einheitlich aus und zeigen nie rohe technische Details?",
                answer: "Jeder Fehler auf dem Server durchläuft einen einzigen Klassifizierer und kommt in einer einheitlichen, vorhersehbaren Form zurück: ein Status, ein stabiler Code, ein Titel und eine verständliche Meldung. Der rohe Datenbanktext, die Abfrage und der Stacktrace bleiben im Serverprotokoll, wo der Betrieb sie findet – Sie sehen immer nur die bereinigte, sichere Fassung. So bleiben sensible Interna aus dem Browser heraus, und der Support erhält trotzdem eine Anfrage-ID, um den genauen Fehler nachzuverfolgen.",
                highlight: [
                    { phrase: "einen einzigen Klassifizierer", tone: "key" },
                    { phrase: "Der rohe Datenbanktext, die Abfrage und der Stacktrace bleiben im Serverprotokoll", tone: "good" },
                    { phrase: "eine Anfrage-ID, um den genauen Fehler nachzuverfolgen", tone: "key" },
                ],
                tags: ["Fehler", "Meldung", "Fehlerformat", "Anfrage-ID", "Fehlerbehebung", "Protokoll"],
            },
            {
                id: "what-to-do",
                question: "Ich habe einen Fehler erhalten – was soll ich tun?",
                answer: "Lesen Sie zuerst die Meldung: Die meisten sind Validierungs- oder Berechtigungshinweise, die genau sagen, was zu korrigieren ist. Wenn die App Sie zum Anmeldebildschirm zurückgebracht hat, ist Ihre Sitzung einfach abgelaufen – melden Sie sich erneut an und machen Sie weiter. Wenn Sie den Bildschirm „Dienst nicht verfügbar“ sehen, warten Sie kurz und versuchen Sie es erneut; das löst sich meist von selbst. Bleibt es bestehen, notieren Sie die Anfrage-ID aus der Fehlermeldung und geben Sie sie Ihrer Administration, damit sie die passende Zeile im Serverprotokoll findet.",
                highlight: [
                    { phrase: "Lesen Sie zuerst die Meldung", tone: "key" },
                    { phrase: "melden Sie sich erneut an und machen Sie weiter", tone: "good" },
                    { phrase: "notieren Sie die Anfrage-ID", tone: "key" },
                ],
                tags: ["Fehler", "Fehlerbehebung", "was tun", "erneut versuchen", "Anfrage-ID", "Support"],
            },
            {
                id: "server-outage-lock",
                question: "Warum verblasst die Seite, zeigt „Weiterleitung in“ und leitet mich dann weiter, während der Server nicht verfügbar ist?",
                answer: "Das ist Absicht. Solange die Meldung oben sagt, dass der Server neu startet oder nicht erreichbar ist, sind die Schaltflächen, Links und Felder auf der Seite pausiert: Sie wirken verblasst und ein Klick bewirkt nichts, damit Sie kein Formular ausfüllen, nur um dann beim Speichern zu scheitern. Lesen und Scrollen funktionieren weiterhin, und auch die Meldung oben, Hinweis-Pop-ups, die Hell/Dunkel-Schaltfläche und das ×, das ein offenes Fenster schließt, bleiben bedienbar. Neben der Meldung läuft ein Countdown („Weiterleitung in 57 s“) bis eine Minute nach Beginn des Problems; bei null gelangen Sie zum Bildschirm „Dienst nicht verfügbar“, der sich die Seite merkt, auf der Sie waren, sodass „Dort fortfahren, wo Sie aufgehört haben“ Sie zurückbringt, sobald der Server sich erholt. Antwortet der Server vor Ablauf des Countdowns, zeigt die Meldung „Wieder online.“ und alles funktioniert wieder ohne Neuladen. Die Pause ist nur eine visuelle Hilfe: Der Server prüft weiterhin jede Anfrage selbst.",
                highlight: [
                    { phrase: "Das ist Absicht.", tone: "key" },
                    { phrase: "Lesen und Scrollen funktionieren weiterhin", tone: "good" },
                    { phrase: "eine Minute nach Beginn des Problems", tone: "key" },
                    { phrase: "„Dort fortfahren, wo Sie aufgehört haben“ Sie zurückbringt, sobald der Server sich erholt", tone: "good" },
                    { phrase: "alles funktioniert wieder ohne Neuladen", tone: "good" },
                ],
                tags: ["ausgegraut", "verblasst", "nicht klickbar", "pausiert", "gesperrt", "Ausfall", "Server nicht verfügbar", "Weiterleitung", "Countdown", "Dienst nicht verfügbar", "wieder online"],
            },
        ],
    },
    {
        id: "database-connection",
        label: "Datenbank und Verbindungen",
        description: "Wie die App mit Oracle spricht und Verbindungspools verwaltet",
        articles: [
            {
                id: "how-db-works",
                question: "Wie verbindet sich die App mit der Datenbank?",
                answer: "Die App spricht mit Oracle über gepoolte Verbindungen – einen verwalteten Satz sofort nutzbarer Verbindungen, die Anfragen ausleihen und zurückgeben, statt jedes Mal eine neue zu öffnen. Pools werden bei der ersten Nutzung verzögert angelegt und bei kurzzeitiger Nichterreichbarkeit der Datenbank automatisch mit Backoff neu aufgebaut, und eine Zustandsüberwachung beobachtet jeden Pool, sodass ein fehlerhafter erkannt und wiederhergestellt wird, statt unbemerkt nachzulassen.",
                highlight: [
                    { phrase: "gepoolte Verbindungen", tone: "key" },
                    { phrase: "bei der ersten Nutzung verzögert angelegt", tone: "key" },
                    { phrase: "eine Zustandsüberwachung beobachtet jeden Pool", tone: "good" },
                ],
                tags: ["Datenbank", "Oracle", "Verbindung", "Pool", "Zustand", "Backoff"],
            },
            {
                id: "no-raw-sql",
                question: "Schreiben Entwickler rohes SQL, und ist es vor Injection sicher?",
                answer: "Für den normalen Datenzugriff wird kein rohes SQL von Hand geschrieben. Die App nutzt eine Abfrageschicht, die einfache, strukturierte Anfragen in sichere Datenbankanweisungen übersetzt, bei denen jeder übergebene Wert als gebundener Parameter übertragen und jeder Tabellen- oder Spaltenname in Anführungszeichen gesetzt wird. Da sich kein Wert in eine Abfrage hineinverketten lässt, hat der übliche Injection-Angriff schlicht keine Angriffsfläche.",
                highlight: [
                    { phrase: "jeder übergebene Wert als gebundener Parameter übertragen", tone: "good" },
                    { phrase: "hat der übliche Injection-Angriff schlicht keine Angriffsfläche", tone: "good" },
                ],
                tags: ["SQL", "Injection", "sicher", "Bind-Variable", "Abfrage", "Datenbank", "Sicherheit"],
            },
            {
                id: "demo-mode",
                question: "Kann die App ganz ohne Datenbank laufen?",
                answer: "Ja. Es gibt einen Demo-Modus, der die echte Datenbank durch einen In-Memory-Fixture-Speicher ersetzt. Dieselbe Anmeldung, dieselben Passwortprüfungen und dasselbe Verhalten laufen unverändert – nur gegen Fixtures statt gegen Oracle. Das ist ideal, um die App zu testen oder vorzuführen, ohne eine Datenbank bereitzustellen.",
                highlight: [
                    { phrase: "die echte Datenbank durch einen In-Memory-Fixture-Speicher ersetzt", tone: "key" },
                    { phrase: "laufen unverändert", tone: "good" },
                ],
                tags: ["Demo-Modus", "Datenbank", "Fixture", "keine Datenbank", "In-Memory", "offline"],
            },
        ],
    },
    {
        id: "mira-orm",
        label: "Mira ORM",
        description: "Die dokumentartige Abfrageschicht über Oracle SQL",
        articles: [
            {
                id: "what-is-mira",
                question: "Was ist die dokumentartige Abfrageschicht?",
                answer: "Es ist eine Datenschicht, mit der Code über vertraute, dokumentartige Befehle mit der Datenbank arbeitet – einen finden, einen aktualisieren, einen einfügen –, statt SQL von Hand zu schreiben. Im Hintergrund übersetzt sie jeden dieser Befehle in eine korrekte, parametrisierte Oracle-Anweisung. Entwickler erhalten eine ergonomische, gut lesbare Schnittstelle; die Datenbank erhält weiterhin korrektes, sicheres SQL.",
                highlight: [
                    { phrase: "vertraute, dokumentartige Befehle", tone: "key" },
                    { phrase: "übersetzt sie jeden dieser Befehle in eine korrekte, parametrisierte Oracle-Anweisung", tone: "good" },
                ],
                tags: ["ORM", "Mira", "Abfrage", "Dokument", "mongodb-artig", "Datenbank"],
            },
            {
                id: "lazy-cursor",
                question: "Wann wird eine Abfrage tatsächlich ausgeführt?",
                answer: "Abfragen werden verzögert ausgeführt. Eine Abfrage zu beschreiben – welche Datensätze gesucht, wie sie sortiert und wie viele genommen werden – löst allein noch nichts aus. Die Datenbank wird erst angesprochen, wenn Sie das Ergebnis anfordern, im abschließenden Schritt, der tatsächlich abruft. So können Sie eine Abfrage schrittweise aufbauen, ohne für einen Datenbank-Roundtrip zu zahlen, bevor Sie die Daten wirklich brauchen.",
                highlight: [
                    { phrase: "Abfragen werden verzögert ausgeführt", tone: "key" },
                    { phrase: "erst angesprochen, wenn Sie das Ergebnis anfordern", tone: "good" },
                ],
                tags: ["Abfrage", "verzögert", "lazy", "Cursor", "ORM", "Mira", "Leistung"],
            },
            {
                id: "advanced-unused",
                question: "Nutzt die App die volle Leistung dieser Datenschicht?",
                answer: "Nur einen Bruchteil davon. Die eigenen Seiten der Vorlage nutzen einfache Lese- und Schreibzugriffe über einen einzigen Verbindungspool. Die schwereren Fähigkeiten – Aggregations-Pipelines, tabellenübergreifende Joins, Fensterfunktionen, hierarchische Abfragen – sind alle einsatzbereit, aber ungenutzt, damit ein Projekt bei Bedarf darauf zugreifen kann.",
                highlight: [
                    { phrase: "Nur einen Bruchteil davon", tone: "key" },
                    { phrase: "einsatzbereit, aber ungenutzt", tone: "good" },
                ],
                tags: ["ORM", "Mira", "Aggregation", "Joins", "erweitert", "ungenutzt", "Fähigkeit"],
            },
        ],
    },
    {
        id: "caching",
        label: "Caching",
        description: "Wie die App Lesezugriffe zwischenspeichert und zwischengespeicherte Daten aktuell hält",
        articles: [
            {
                id: "how-cache-works",
                question: "Wie funktioniert das Caching in dieser App?",
                answer: "Das Backend hält einen prozessinternen Cache: Bestimmte Leseanfragen werden kurz gespeichert, sodass eine wiederholte Anfrage aus dem Speicher beantwortet werden kann, statt erneut die Datenbank abzufragen. Jeder zwischengespeicherte Bereich liegt in einem benannten Speicher mit eigenen Einstellungen. Es gibt keinen externen Cache-Server – der Cache lebt in der laufenden App.",
                highlight: [
                    { phrase: "einen prozessinternen Cache", tone: "key" },
                    { phrase: "aus dem Speicher beantwortet werden kann, statt erneut die Datenbank abzufragen", tone: "good" },
                ],
                tags: ["Cache", "Caching", "Leistung", "Lesen", "Speicher", "Arbeitsspeicher"],
            },
            {
                id: "cache-invalidation",
                question: "Wie vermeidet die App, nach einer Änderung veraltete Cache-Daten auszuliefern?",
                answer: "Das Schwierige am Caching ist nicht das Speichern von Daten – sondern zu wissen, wann man sie verwirft. Ändert eine Anfrage Daten, leert die App die betroffenen Cache-Einträge, sodass der nächste Lesezugriff sie aus der Quelle neu aufbaut. Läuft die App als mehrere Worker-Prozesse, wird eine Invalidierung auf einem Worker an die anderen weitergeleitet, sodass kein Worker nach einer Änderung weiter eine alte Kopie ausliefert.",
                highlight: [
                    { phrase: "leert die App die betroffenen Cache-Einträge", tone: "key" },
                    { phrase: "an die anderen weitergeleitet", tone: "good" },
                    { phrase: "kein Worker nach einer Änderung weiter eine alte Kopie ausliefert", tone: "good" },
                ],
                tags: ["Cache", "Invalidierung", "veraltet", "aktuell", "Worker", "Cluster"],
            },
            {
                id: "cache-stampede",
                question: "Was passiert, wenn viele Anfragen gleichzeitig den Cache verfehlen?",
                answer: "Die App bündelt sie. Fragen mehrere Anfragen gleichzeitig nach denselben nicht zwischengespeicherten Daten, erledigt nur eine davon tatsächlich die aufwendige Arbeit; die übrigen warten und teilen sich dieses eine Ergebnis. So stürmt eine Welle identischer Anfragen nicht im selben Moment für denselben Wert auf die Datenbank ein.",
                highlight: [
                    { phrase: "erledigt nur eine davon tatsächlich die aufwendige Arbeit", tone: "good" },
                    { phrase: "die übrigen warten und teilen sich dieses eine Ergebnis", tone: "good" },
                ],
                tags: ["Cache", "Ansturm", "Single Flight", "bündeln", "gleichzeitig", "Leistung"],
            },
        ],
    },
    {
        id: "cors-setup",
        label: "CORS-Einrichtung",
        description: "Welche Ursprünge die API aufrufen dürfen und warum",
        articles: [
            {
                id: "what-is-cors",
                question: "Was ist CORS und warum setzt die App es durch?",
                answer: "CORS steuert, welche Websites aus einem Browser heraus Anfragen an diese API stellen dürfen. Standardmäßig hindert ein Browser eine Seite auf einer Website daran, eine API auf einer anderen aufzurufen; die App legt eine ausdrückliche Zulassungsliste vertrauenswürdiger Ursprünge fest, sodass nur Ihr eigenes Frontend mit der API sprechen kann. Eine Anfrage von einem nicht gelisteten Ursprung wird abgewiesen, bevor sie irgendeine Anwendungslogik erreicht.",
                highlight: [
                    { phrase: "welche Websites aus einem Browser heraus Anfragen an diese API stellen dürfen", tone: "key" },
                    { phrase: "eine ausdrückliche Zulassungsliste vertrauenswürdiger Ursprünge", tone: "good" },
                    { phrase: "abgewiesen, bevor sie irgendeine Anwendungslogik erreicht", tone: "good" },
                ],
                tags: ["CORS", "Ursprung", "Zulassungsliste", "Cross-Origin", "Browser", "Sicherheit"],
            },
            {
                id: "configure-cors",
                question: "Wo konfiguriere ich die erlaubten Ursprünge?",
                answer: "Die erlaubten Ursprünge werden in der Konfiguration festgelegt, nicht im Code, sodass eine neue Frontend-Adresse eine Umgebungsänderung statt einer Codeänderung ist. Wenn Sie das Frontend auf eine neue Domain ausrollen und Anfragen plötzlich blockiert werden, ist das Hinzufügen dieser Domain zur Einstellung der erlaubten Ursprünge fast immer die Lösung.",
                highlight: [
                    { phrase: "in der Konfiguration festgelegt, nicht im Code", tone: "key" },
                    { phrase: "das Hinzufügen dieser Domain zur Einstellung der erlaubten Ursprünge fast immer die Lösung", tone: "good" },
                ],
                tags: ["CORS", "konfigurieren", "Ursprung", "Domain", "blockiert", "Einrichtung", "Umgebung"],
            },
        ],
    },
    {
        id: "request-lifecycle",
        label: "Anfrage-Lebenszyklus",
        description: "Die geordneten Prüfungen, die jede Anfrage durchläuft",
        articles: [
            {
                id: "middleware-chain",
                question: "Was passiert mit einer Anfrage zwischen Eingang und Verarbeitung?",
                answer: "Jede Anfrage durchläuft eine feste, geordnete Abfolge von Prüfungen, bevor Feature-Code sie sieht. Der Reihe nach passiert sie Sicherheits-Header, einen Sicherheitsfilter, die Vergabe einer Anfrage-ID, das Parsen des Bodys, die Antwortzeitmessung, Komprimierung, Cross-Origin-Prüfungen, das Parsen von Cookies, den Schutz vor seitenübergreifender Anfragefälschung und die Ratenbegrenzung. Nur eine Anfrage, die alle davon besteht, erreicht die Route, die die eigentliche Arbeit erledigt.",
                highlight: [
                    { phrase: "eine feste, geordnete Abfolge von Prüfungen", tone: "key" },
                    { phrase: "Nur eine Anfrage, die alle davon besteht, erreicht die Route", tone: "good" },
                ],
                tags: ["Middleware", "Anfrage", "Lebenszyklus", "Kette", "Reihenfolge", "Pipeline"],
            },
            {
                id: "order-matters",
                question: "Warum spielt die Reihenfolge dieser Prüfungen eine Rolle?",
                answer: "Weil jeder Schritt von den vorherigen abhängt. Sicherheits-Header kommen zuerst, damit sie für alles gelten. Die Anfrage-ID wird früh vergeben, damit jeder spätere Schritt und jede Protokollzeile dieser einen Anfrage zugeordnet werden kann. Das Parsen des Bodys muss geschehen, bevor irgendetwas den Anfrage-Body lesen will. Die Reihenfolge ist bewusst gewählt und fest – eine Umstellung würde die Garantien brechen, auf die sich jeder Schritt verlässt.",
                highlight: [
                    { phrase: "jeder Schritt von den vorherigen abhängt", tone: "key" },
                    { phrase: "Die Reihenfolge ist bewusst gewählt und fest", tone: "good" },
                ],
                tags: ["Middleware", "Reihenfolge", "Abfolge", "Anfrage-ID", "Lebenszyklus", "Abhängigkeit"],
            },
            {
                id: "error-catch-all",
                question: "Was fängt eine Anfrage ab, die keine Route trifft oder einen Fehler wirft?",
                answer: "Zwei Handler sitzen ganz am Ende der Kette. Alles, was keine Route trifft, geht an einen Not-found-Handler; alles, was eine Ausnahme auslöst oder scheitert, landet in einem globalen Fehler-Handler, der daraus die Standard-Fehlerantwort der App macht. Sie werden absichtlich zuletzt eingehängt, denn ein Fehler-Handler kann nur abfangen, was vor ihm registriert wurde.",
                highlight: [
                    { phrase: "einen Not-found-Handler", tone: "key" },
                    { phrase: "einem globalen Fehler-Handler", tone: "key" },
                    { phrase: "absichtlich zuletzt eingehängt", tone: "good" },
                ],
                tags: ["Fehler", "404", "nicht gefunden", "Handler", "Middleware", "Lebenszyklus"],
            },
        ],
    },
    {
        id: "boot-config-build",
        label: "Start, Konfiguration und Build",
        description: "Wie der Server startet, die Konfiguration prüft und paketiert wird",
        articles: [
            {
                id: "boot-guard",
                question: "Was ist der Boot-Guard, der beim Start läuft?",
                answer: "Beim Start prüft der Server seine Konfiguration, bevor er irgendetwas anderes tut. Der Boot-Guard prüft, dass jedes erforderliche Geheimnis vorhanden, lang genug und kein Vorlagen-Platzhalter mehr ist. Fehlt in der Produktion etwas oder ist es unsicher, verweigert der Prozess den Start, statt in einem unsicheren Zustand hochzufahren – eine Fail-closed-Prüfung, die eine Fehlkonfiguration in einen lauten Startfehler statt in eine stille Schwachstelle verwandelt.",
                highlight: [
                    { phrase: "prüft der Server seine Konfiguration, bevor er irgendetwas anderes tut", tone: "key" },
                    { phrase: "verweigert der Prozess den Start, statt in einem unsicheren Zustand hochzufahren", tone: "good" },
                    { phrase: "Fail-closed", tone: "key" },
                ],
                tags: ["Start", "Hochfahren", "Konfiguration", "Geheimnisse", "Validierung", "fail-closed"],
            },
            {
                id: "clustering",
                question: "Läuft der Server als ein Prozess oder als mehrere?",
                answer: "Er kann als Cluster von Worker-Prozessen laufen, um mehr als einen CPU-Kern zu nutzen, oder als einzelner Worker. Im Cluster wird ein Worker zum Leader für geplante Aufgaben gewählt, damit eine wiederkehrende Aufgabe nicht mehrfach läuft. Stürzt ein Worker ab, wird er ersetzt, und das Herunterfahren erfolgt geordnet – laufende Anfragen dürfen abgeschlossen werden, bevor der Prozess endet.",
                highlight: [
                    { phrase: "als Cluster von Worker-Prozessen", tone: "key" },
                    { phrase: "ein Worker zum Leader für geplante Aufgaben gewählt", tone: "good" },
                    { phrase: "das Herunterfahren erfolgt geordnet", tone: "good" },
                ],
                tags: ["Cluster", "Worker", "Prozess", "Leader", "Herunterfahren", "Start"],
            },
            {
                id: "pkg-build",
                question: "Wie wird das Backend für die Bereitstellung paketiert?",
                answer: "Das Backend kann zu einer einzigen, eigenständigen ausführbaren Datei kompiliert werden, sodass es ohne separate Laufzeitinstallation auf dem Zielrechner läuft. Einige native Komponenten, die sich nicht in dieses Paket einbetten lassen, werden beim Build daneben kopiert, damit die ausführbare Datei sie zur Laufzeit findet. Die Konfiguration wird aus einer Datei neben der ausführbaren Datei gelesen, sodass die App unabhängig vom Startordner funktioniert.",
                highlight: [
                    { phrase: "einer einzigen, eigenständigen ausführbaren Datei", tone: "key" },
                    { phrase: "aus einer Datei neben der ausführbaren Datei gelesen", tone: "good" },
                ],
                tags: ["Build", "bun", "ausführbare Datei", "Bereitstellung", "Paket", "nativ"],
            },
        ],
    },
    {
        id: "logging-audit",
        label: "Protokollierung und Audit",
        description: "Die zwei Aufzeichnungen jeder Anfrage und wie Sie sie durchsuchen",
        roleGroup: "System",
        articles: [
            {
                id: "two-records",
                question: "Was zeichnet die App über jede Anfrage auf?",
                answer: "Jede Anfrage erzeugt zwei unabhängige Aufzeichnungen. Die erste sind Klartext-Protokollzeilen auf der Festplatte, nach Schweregrad gruppiert und jeweils mit Zeitstempel, Rechner, Prozess und der Korrelations-ID der Anfrage versehen. Die zweite ist eine einzelne strukturierte Zeile in einer Audit-Tabelle mit Methode, Endpunkt, Status, Dauer, Client-Adresse und Urheber. Die Audit-Zeile wird geschrieben, nachdem die Antwort bereits verschickt ist, sodass die Protokollierung den Benutzer nie ausbremst.",
                highlight: [
                    { phrase: "zwei unabhängige Aufzeichnungen", tone: "key" },
                    { phrase: "Klartext-Protokollzeilen auf der Festplatte", tone: "key" },
                    { phrase: "eine einzelne strukturierte Zeile in einer Audit-Tabelle", tone: "key" },
                ],
                tags: ["Protokollierung", "Audit", "Audit-Protokollierung", "Protokoll", "Aufzeichnung", "Anfrage", "Trace"],
            },
            {
                id: "request-id-trace",
                question: "Wie verfolge ich alles, was eine einzelne Anfrage getan hat?",
                answer: "Über ihre Anfrage-ID. Jede Anfrage erhält beim Eintreffen eine eindeutige ID, die der Antwort hinzugefügt, in jede von ihr erzeugte Protokollzeile geschrieben und in ihrer Audit-Zeile gespeichert wird. Aus einer Audit-Zeile können Sie jede Protokollzeile abrufen, die diese Anfrage geschrieben hat – eine ID verbindet die ganze Geschichte, und genau darum geht es bei diesem Design.",
                highlight: [
                    { phrase: "Über ihre Anfrage-ID", tone: "key" },
                    { phrase: "eine ID verbindet die ganze Geschichte", tone: "good" },
                ],
                tags: ["Anfrage-ID", "Trace", "Korrelation", "Protokollierung", "Audit", "Debugging"],
            },
            {
                id: "redaction",
                question: "Werden sensible Werte aus den Protokollen herausgehalten?",
                answer: "Ja – Zugangsdaten und personenbezogene Daten werden geschwärzt, bevor irgendetwas geschrieben wird. Es gibt bewusst zwei Schwärzungslisten: Die Protokollzeilen entfernen sowohl Zugangsdaten als auch personenbezogene Daten, während die Audit-Aufzeichnung eine engere Liste nur für Zugangsdaten nutzt, weil diese Audit-Spalte forensisches Beweismaterial ist und übermäßiges Schwärzen unbemerkt Details zerstören würde, die eine spätere Untersuchung braucht.",
                highlight: [
                    { phrase: "Zugangsdaten und personenbezogene Daten werden geschwärzt, bevor irgendetwas geschrieben wird", tone: "good" },
                    { phrase: "zwei Schwärzungslisten", tone: "key" },
                ],
                tags: ["Schwärzung", "sensibel", "Zugangsdaten", "Datenschutz", "Protokollierung", "Audit"],
            },
            {
                id: "browse-logs",
                question: "Wo durchsuche ich Protokolle und Audit-Aufzeichnungen?",
                answer: "Auf der Seite „Protokollierung und Observability“, die der höchsten Rolle vorbehalten ist. Der Bereich für Audit-Protokolle hat zwei Ansichten: Eine liest den datenbankgestützten Audit-Trail mit Statistiken, einer filterbaren Tabelle und einem Trace pro Anfrage; die andere liest die Protokolldateien auf der Festplatte nach Schweregrad und bietet einen Live-Tail, der neue Zeilen streamt, sobald sie geschrieben werden.",
                highlight: [
                    { phrase: "der Seite „Protokollierung und Observability“", tone: "key" },
                    { phrase: "einen Live-Tail, der neue Zeilen streamt, sobald sie geschrieben werden", tone: "good" },
                ],
                tags: ["Protokolle", "durchsuchen", "Audit-Trail", "Live-Tail", "Observability", "Protokollierung"],
            },
        ],
    },
    {
        id: "metrics-observability",
        label: "Metriken und Observability",
        description: "Das Live-Metrik-Dashboard, Golden Signals und Alarme",
        roleGroup: "System",
        articles: [
            {
                id: "how-metrics-work",
                question: "Wie misst die App ihre eigene Leistung?",
                answer: "Sie misst sich selbst, ohne externes Monitoring-Werkzeug. Die App führt laufend Buch darüber, wie lange jede Route braucht, wie viele Anfragen sie bedient und wie oft sie scheitern, dazu Hintergrundprüfungen für den Systemzustand. Das Erfassen einer Anfrage bleibt günstig – die Zahlen werden erst sortiert und zusammengefasst, wenn Sie das Dashboard tatsächlich öffnen.",
                highlight: [
                    { phrase: "ohne externes Monitoring-Werkzeug", tone: "key" },
                    { phrase: "wie lange jede Route braucht, wie viele Anfragen sie bedient und wie oft sie scheitern", tone: "key" },
                ],
                tags: ["Metriken", "Observability", "Leistung", "Monitoring", "Dashboard", "Telemetrie"],
            },
            {
                id: "golden-signals",
                question: "Wie lese ich das Metrik-Dashboard?",
                answer: "Die Übersichtskacheln zeigen die vier Golden Signals eines gesunden Dienstes. Latenz ist die Dauer von Anfragen, gemessen an hohen Perzentilen, damit langsame Ausreißer nicht im Durchschnitt verschwinden. Traffic ist die Zahl der bedienten Anfragen. Fehler ist der Anteil, der scheitert. Sättigung ist die Auslastung des Systems – Arbeitsspeicher, Event-Loop-Verzögerung und Datenbank-Pool-Nutzung. Die Aufschlüsselungen pro Route darunter zeigen genau, welcher Endpunkt langsam ist oder scheitert.",
                highlight: [
                    { phrase: "die vier Golden Signals", tone: "key" },
                    { phrase: "Latenz", tone: "key" },
                    { phrase: "Traffic", tone: "key" },
                    { phrase: "Fehler", tone: "key" },
                    { phrase: "Sättigung", tone: "key" },
                ],
                tags: ["Metriken", "Dashboard", "Golden Signals", "Latenz", "Traffic", "Fehler", "Sättigung"],
                detail: {
                    defList: {
                        label: "Die vier Golden Signals",
                        items: [
                            { name: "Latenz", desc: "Wie lange Anfragen dauern, gemessen an hohen Perzentilen, damit langsame Ausreißer sichtbar werden.", color: "blue" },
                            { name: "Traffic", desc: "Wie viele Anfragen die App aktuell bedient.", color: "purple" },
                            { name: "Fehler", desc: "Der Anteil der Anfragen, die mit einem Serverfehler scheitern.", color: "red" },
                            { name: "Sättigung", desc: "Wie ausgelastet das System ist – Arbeitsspeicher, Event-Loop-Verzögerung, Datenbank-Pool-Nutzung.", color: "orange" },
                        ],
                    },
                    callout: {
                        variant: "info",
                        text: "Beginnen Sie mit den Kacheln für einen Zustandsüberblick und nutzen Sie dann die {mark}, um den konkreten Endpunkt hinter einem schlechten Signal zu finden.",
                        mark: "Aufschlüsselung pro Route",
                    },
                },
            },
            {
                id: "alerts",
                question: "Wie funktionieren Metrik-Alarme, und warum lösen sie keine Benachrichtigungsflut aus?",
                answer: "Ein Satz von Regeln wird gegen die neuesten Messwerte ausgewertet, um zu entscheiden, ob etwas nicht in Ordnung ist. Benachrichtigungen werden nur bei Übergängen gesendet – wenn ein Alarm erstmals auslöst, eskaliert oder sich erholt –, nicht bei jeder Prüfung. Ein anhaltendes Problem, das jede Minute abgefragt wird, würde sonst immer wieder denselben Alarm erzeugen; nur die Änderungen festzuhalten, hält die Benachrichtigungen aussagekräftig.",
                highlight: [
                    { phrase: "nur bei Übergängen gesendet", tone: "good" },
                    { phrase: "nur die Änderungen festzuhalten, hält die Benachrichtigungen aussagekräftig", tone: "good" },
                ],
                tags: ["Alarme", "Metriken", "Benachrichtigung", "Übergang", "Regeln", "Observability"],
            },
            {
                id: "frontend-telemetry",
                question: "Misst die App auch das Erlebnis im Browser?",
                answer: "Ja. Das Frontend sammelt Web-Performance-Messwerte – wie schnell die Seite nutzbar wird und wie stabil sie ist – sowie alle nicht abgefangenen Fehler und sendet sie an die App zurück. Diese Meldungen sind bewusst schon vor der Anmeldung erlaubt, denn es geht gerade darum, die Anmeldeseite selbst zu messen, die jede Person zuerst sieht.",
                highlight: [
                    { phrase: "Web-Performance-Messwerte", tone: "key" },
                    { phrase: "schon vor der Anmeldung erlaubt", tone: "good" },
                ],
                tags: ["Frontend", "Telemetrie", "Web Vitals", "Leistung", "Browser", "Metriken"],
            },
        ],
    },
    {
        id: "admin-management",
        label: "Administratorverwaltung und RBAC",
        description: "Privilegierte Konten, Rollen und Zugriffskontrolle",
        roleGroup: "System",
        articles: [
            {
                id: "roles",
                question: "Welche Rollen gibt es und was kann jede?",
                answer: "Privilegierte Konten tragen eine von drei Rollen: eine Basisrolle, eine Administratorrolle und eine Superadmin-Rolle. Der Zugriff ist keine feste Berechtigungstabelle – jede geschützte Aktion legt ihre eigene Regel anhand der Rolle fest. Grob gesagt können Administratoren alltägliche Funktionen verwalten, während Superadmins zusätzlich sensible Bereiche wie Protokollierung, Metriken und Kontoverwaltung erreichen.",
                highlight: [
                    { phrase: "eine von drei Rollen", tone: "key" },
                    { phrase: "jede geschützte Aktion legt ihre eigene Regel anhand der Rolle fest", tone: "key" },
                ],
                tags: ["RBAC", "Rollen", "Admin", "Superadmin", "Zugriffskontrolle", "Berechtigungen"],
            },
            {
                id: "tamper-evident",
                question: "Woher weiß die App, dass eine Kontozeile nicht direkt in der Datenbank bearbeitet wurde?",
                answer: "Jedes privilegierte Konto trägt eine kryptografische Signatur über seine Schlüsselfelder. Vor jeder Änderung an einem Konto berechnet die App diese Signatur neu und verweigert den Vorgang, wenn sie nicht übereinstimmt – eine direkt in der Datenbank bearbeitete Zeile kann also nicht aktualisiert, gelöscht oder deaktiviert werden, bis ihre Signatur repariert ist. Nach jeder legitimen Änderung wird die Zeile neu signiert, damit der Schutz bestehen bleibt.",
                highlight: [
                    { phrase: "eine kryptografische Signatur über seine Schlüsselfelder", tone: "key" },
                    { phrase: "verweigert den Vorgang, wenn sie nicht übereinstimmt", tone: "good" },
                    { phrase: "eine direkt in der Datenbank bearbeitete Zeile kann also nicht aktualisiert, gelöscht oder deaktiviert werden", tone: "good" },
                ],
                tags: ["Signatur", "Manipulation", "Integrität", "Konto", "RBAC", "Sicherheit"],
            },
            {
                id: "safety-guards",
                question: "Was hindert die Administration daran, alle auszusperren?",
                answer: "Zwei Schutzmechanismen. Die App zählt vor dem Löschen oder Deaktivieren die verbleibenden aktiven Superadmins und lehnt ab, wenn danach keiner übrig bliebe – der letzte Superadmin kann nie entfernt werden. Außerdem kann ein neues Passwort beim Zurücksetzen nie auf den bekannten Standardwert gesetzt werden, sodass dieser Platzhalter nie unbemerkt zu einem echten, funktionierenden Zugangsnachweis wird.",
                highlight: [
                    { phrase: "der letzte Superadmin kann nie entfernt werden", tone: "good" },
                    { phrase: "ein neues Passwort beim Zurücksetzen nie auf den bekannten Standardwert gesetzt werden", tone: "good" },
                ],
                tags: ["Schutz", "letzter Admin", "Absicherung", "Standardpasswort", "RBAC", "Aussperren"],
            },
            {
                id: "provisioning",
                question: "Wie werden neue privilegierte Konten angelegt?",
                answer: "Nur über die Kontoverwaltung – es gibt keine öffentliche Selbstregistrierung. Ein bestehendes Administratorkonto legt jedes Konto an, setzt seine Rolle und kann Passwörter zurücksetzen, eine defekte Signatur reparieren oder ein Konto deaktivieren – alles aus derselben Liste, in der jede Zeile Rolle, Aktivstatus und Integritätszustand auf einen Blick zeigt.",
                highlight: [
                    { phrase: "es gibt keine öffentliche Selbstregistrierung", tone: "good" },
                    { phrase: "Ein bestehendes Administratorkonto legt jedes Konto an", tone: "key" },
                ],
                tags: ["Bereitstellung", "Konto anlegen", "Admin", "Registrierung", "Liste", "RBAC"],
            },
        ],
    },
];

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
            tierSuperAdmin: "Superadmin",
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
    corpus,
};

export default de;
