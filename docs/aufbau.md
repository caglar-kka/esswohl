# Aufbau und Entscheidungen

EssWohl ist eine Web-App ohne Server: Der Browser lädt einmal die Dateien, danach rechnet und speichert alles das Gerät selbst. Einzige Ausnahme ist die Barcode-Suche bei Open Food Facts.

## Schichten

| Ordner | Aufgabe | Regel |
|---|---|---|
| `src/inhalte` | Lebensmittel, Gerichte, Shakes und feste Texte | Nur Daten |
| `src/kern` | Bedarf, Vorschläge, Wochenplan, Einkauf, Verlauf | Reine Funktionen, kein DOM und kein Speicher |
| `src/speicher` | IndexedDB, Prüfung der Daten, Sicherung | Nichts Ungeprüftes kommt in die App |
| `src/oberflaeche` | Seiten, Fenster, Bausteine | Ausgabe nur über die maskierende Vorlage |

So lassen sich die Rechenregeln ohne Browser testen. Eine Änderung am Aussehen berührt sie nicht.

## Entscheidungen

| Entscheidung | Warum | Nachteil |
|---|---|---|
| Kein Konto, kein Server | Gewicht, Allergien und Diabetes sind Gesundheitsdaten. Was nicht übertragen wird, kann dort nicht verloren gehen. | Kein Abgleich zwischen Geräten, dafür eine Sicherungsdatei |
| Barcode-Suche bei Open Food Facts, nur auf Knopfdruck | Produktwerte lassen sich nicht vollständig mitliefern | Nummer und IP-Adresse gehen an einen fremden Dienst, die Werte können lückenhaft sein |
| Eingebauter Scanner des Browsers | Keine Zusatzbibliothek | Kamera nur dort, wo der Browser es kann, zum Beispiel Chrome auf Android |
| TypeScript ohne Framework | Keine Laufzeit-Abhängigkeiten, wenig Wartung | Manches, was ein Framework mitbringt, ist selbst geschrieben |
| IndexedDB statt `localStorage` | Platz für eigene Fotos | Mehr Code |
| Vorlage `` html`…` `` maskiert jeden Wert | Eingaben können nicht als Code ausgeführt werden | Festes HTML muss ausdrücklich gekennzeichnet werden |
| Strenge Content-Security-Policy | Zweiter Schutz: fremder Code und fremde Server (außer Open Food Facts) sind gesperrt | Keine Inline-Skripte möglich |
| Service Worker | Die App startet auch ohne Internet | Neue Fassungen brauchen einen Hinweis zum Neuladen |

## Grenzen bei Gesundheit

- Keine Insulin- oder Dosisberechnung und keine Auswertung von Blutzuckerwerten.
- In heiklen Fällen, zum Beispiel in der Schwangerschaft oder bei Typ-1-Diabetes, zeigt die App keine berechneten Ziele.
- Die App ist für Erwachsene von 18 bis 85 Jahren.
- `npx vite build --mode release` baut eine Fassung ohne die Diabetes-Einstellung. Der normale Build zeigt sie.

## Tests

- **Vitest** prüft Rechenregeln, Allergien, Wochenplan, Speicher und Sicherung.
- **Playwright** prüft wenige, wichtige Klickwege im echten Browser.
- Der Notfalltext bei Unterzucker ist in `tests/notfalltext.txt` festgehalten. Weicht die App davon ab, schlägt ein Test fehl.

Woher die Nährwerte kommen, steht in [naehrwerte.md](naehrwerte.md).
