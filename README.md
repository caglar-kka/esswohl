# EssWohl

[![Prüfen](https://github.com/caglar-kka/esswohl/actions/workflows/pruefen.yml/badge.svg)](https://github.com/caglar-kka/esswohl/actions/workflows/pruefen.yml)

Eine kostenlose Ernährungs- und Bewegungs-App für Menschen ohne Vorkenntnisse. Du sagst dein Ziel, die App rechnet, schlägt Essen und Shakes vor und zeigt deinen Fortschritt. Ohne Konto, ohne Werbung, und deine Eingaben bleiben auf deinem Gerät. Die App läuft im Browser; eine Android-App ist geplant.

**[App ausprobieren](https://esswohl.pages.dev)** (Testfassung, am besten auf dem Handy)

*English summary [below](#english-summary).*

| Dein Tag | Vorschläge | Rezept |
|---|---|---|
| <img src="docs/bilder/tag.png" width="250" alt="Tagesübersicht mit Kalorien, Nährstoffen und einem Vorschlag"> | <img src="docs/bilder/vorschlaege.png" width="250" alt="Liste passender Shakes"> | <img src="docs/bilder/gericht.png" width="250" alt="Rezept mit Foto, Nährwerten und Zutaten"> |
| **Wochenplan** | **Einkaufsliste** | **Bewegung** |
| <img src="docs/bilder/woche.png" width="250" alt="Geplante Mahlzeiten der Woche"> | <img src="docs/bilder/einkauf.png" width="250" alt="Einkaufsliste nach Gruppen"> | <img src="docs/bilder/bewegung.png" width="250" alt="Wochenplan für Ausdauer und Kraft"> |

Die Bilder zeigen erfundene Beispielangaben. Die Shake-Fotos sind mit ChatGPT erstellte Symbolbilder.

## Was die App kann

- **Persönlicher Tagesbedarf:** Kalorien, Eiweiß, Fett, Kohlenhydrate und Trinkmenge, mit Untergrenzen gegen zu starkes Abnehmen
- **Vorschläge:** 237 Gerichte und 176 Shakes, passend zu Ziel, Geschmack, Ernährungsweise und Allergien
- **„Was kann ich heute kochen?“:** Zutaten antippen, passende Rezepte sehen
- **Wochenplan und Einkaufsliste:** Mengen werden zusammengezählt, Vorhandenes wird berücksichtigt
- **Tagebuch:** 231 Lebensmittel mit üblichen Portionen, eigene Lebensmittel (auch ändern und löschen) und eigene Rezepte, Favoriten
- **Fortschritt und Bewegung:** Gewichtsverlauf, Wochenplan, Kraftübungen für zu Hause
- **Barcode scannen:** auf Android mit Chrome per Kamera, sonst durch Eintippen der Nummer. Werte kommen von [Open Food Facts](https://world.openfoodfacts.org), werden vor dem Speichern geprüft und bleiben auf dem Gerät. Unbekannte Produkte trägst du selbst ein; beim nächsten Scan sind sie sofort da
- **Diabetes-Einstellung:** passt Vorschläge und Hinweise an und rechnet keine Insulindosen
- **Offline nutzbar** und auf dem Startbildschirm ablegbar, mit Sicherung als Datei

## Technik

| Bereich | Wahl |
|---|---|
| Sprache | TypeScript, streng, ohne `any` |
| Oberfläche | Ohne Framework, keine Laufzeit-Abhängigkeiten |
| Speicher | IndexedDB, nur auf dem Gerät |
| Build | Vite mit Service Worker (`vite-plugin-pwa`) |
| Tests | 78 Regeltests (Vitest), 8 Klickwege (Playwright) |
| Betrieb | Statische Dateien auf Cloudflare Pages |

Wie das Projekt aufgebaut ist und warum, steht in [docs/aufbau.md](docs/aufbau.md).

## Lokal starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.12.

```bash
npm ci
npm run dev
```

Unter Windows genügt auch ein Doppelklick auf `start.cmd`. In Visual Studio öffnest du `esswohl.slnx` und drückst Strg+F5.

Prüfen:

```bash
npm run build                      # Typprüfung, Regeltests, Produktionsbuild
npx playwright install chromium    # einmalig
npm run test:browser               # Klickwege im Browser, nach dem Build
```

## Datenschutz und Sicherheit

- Angaben, Tagebuch und Fotos liegen nur im Browser auf dem Gerät. Die App hat keinen eigenen Server, keine Cookies und keine Auswertung des Verhaltens. Beim Laden sieht der Hosting-Anbieter wie bei jeder Website technische Daten wie die IP-Adresse.
- Einzige Ausnahme: Wer ein neues Produkt per Barcode sucht, schickt die Nummer an Open Food Facts. Der Dienst sieht dabei auch die IP-Adresse. Angaben und Kamerabild werden nicht verschickt. Bereits gespeicherte Produkte brauchen keine Verbindung.
- Jede Ausgabe läuft über eine Vorlage, die Eingaben maskiert. Eine strenge Content-Security-Policy sperrt fremden Code und alle fremden Server außer Open Food Facts.
- Geladene Sicherungen werden vollständig geprüft, fehlerhafte werden abgelehnt.
- Die Sicherungsdatei ist nicht verschlüsselt. Sie enthält auch Gesundheitsangaben.

Eine externe Sicherheits- oder Rechtsprüfung gab es noch nicht.

## Wichtig zu wissen

EssWohl ist **kein Medizinprodukt und kein Ersatz für ärztlichen Rat**. Die App richtet sich an Erwachsene von 18 bis 85 Jahren. Wer Diabetes hat, besonders mit Insulin oder Tabletten, die Unterzucker auslösen können, oder schwanger oder krank ist, sollte Ernährungsfragen mit der Praxis besprechen. Die Diabetes-Funktionen sind noch nicht fachlich geprüft.

## Stand und nächste Schritte

Version 0.2.0, eine Testfassung. Offen sind:

- Tests auf verschiedenen echten Handys und mit Vorleseprogramm
- Fachliche Prüfung des Diabetes-Bereichs und der Regeln ab 65 Jahren
- Impressum und rechtlich geprüfter Datenschutztext
- Eine Android-App; bis dahin läuft EssWohl auf Android als Web-App vom Startbildschirm
- Für eine weitere Version geplant: KI, zum Beispiel um Essen per Foto zu erkennen

## Wie ich gearbeitet habe

Die Idee, die Anforderungen und die Entscheidungen stammen von mir. Ich habe zuerst einen klickbaren Entwurf entwickelt und dann in Schritten umgesetzt. Programmiert wurde mit KI (Claude Code). Die Regeln dafür stehen offen in [CLAUDE.md](CLAUDE.md), zum Beispiel: keine Insulinberechnung, keine Veröffentlichung ohne meine Freigabe.

Geprüft wurde mit automatischen Tests und mit mehreren Prüfrunden durch KI-Agenten in verschiedenen Rollen. Die gefundenen Fehler wurden behoben. Diese Prüfungen ersetzen weder Fachleute noch Tests mit echten Menschen.

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Nährwerte, Bilder und Schriften haben eigene Bedingungen, siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## English summary

EssWohl is a free nutrition and exercise web app for beginners, with a German user interface. It calculates daily needs, suggests meals and shakes that respect allergies and diet, plans the week, builds a shopping list and tracks progress. Data stays on the device: no account, no own backend, works offline. The only exception is the optional barcode lookup, which sends the barcode number to Open Food Facts. An Android app is planned. Built with strict TypeScript, no framework and no runtime dependencies, tested with Vitest and Playwright. Developed with AI assistance (Claude Code); product ideas, requirements and decisions are mine. It is a test version and not a medical device.
