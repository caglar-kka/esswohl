# EssWohl

Kostenlose Ernährungs-App für Menschen ohne Vorkenntnisse. Aufbau und Entscheidungen: `docs/aufbau.md`.
**Bestehende Texte, Farben und Verhalten nur auf Auftrag ändern.**

## Aufbau

```
src/app.ts                 Name der App und Schalter (einzige Stelle)
src/main.ts                Start: laden, zeichnen, Klicks verteilen
src/zustand.ts             Typ „Zustand“, leerer Zustand, aktueller Zustand
src/typen.ts               Lebensmittel, Gericht, Eintrag usw.
src/inhalte/               Daten (JSON) und feste Texte
src/kern/                  Reine Rechenregeln. Kein DOM, kein Speicher, kein globaler Zustand
src/speicher/              IndexedDB und Sicherung
src/oberflaeche/html.ts    Vorlagen mit automatischem Maskieren
src/oberflaeche/seiten/    Eine Datei je Seite: zeichnet sie und liefert ihre Aktionen
src/oberflaeche/fenster/   Fenster (Dialoge), ebenso
src/oberflaeche/stil.css   Aussehen
tests/                     Vitest (Regeln, Speicher)
e2e/                       Playwright (wenige Klickwege)
```

Für neue Seiten vorhanden: `oberflaeche/karten.ts` (Gerichtkarten; `data-a="open"` öffnet die Gerichtansicht),
`tagwahl.ts` (angezeigter Tag, Budget) und `kern/tagebuch.ts` (Änderungen mit Rückgängig).

## Regeln

- TypeScript streng, kein `any`, keine Laufzeit-Abhängigkeiten. Versionen wie in `package.json`.
- Verständliche deutsche Namen, kleine Funktionen, normale Formatierung.
  Kommentare nur bei nicht offensichtlichen Entscheidungen.
- Ausgabe nur über die Vorlage `` html`…` ``. Sie maskiert jeden Wert. Ungeprüftes HTML nur für feste Texte aus `src/inhalte`.
- Klicks: `data-a="aktion"` plus Daten-Attribute, ein Klick-Handler in `main.ts`. Keine Inline-Handler.
- Keine Inline-Skripte und kein Laden von fremden Servern. Einziger Netzwerkaufruf: die Barcode-Suche bei Open Food Facts
  (`oberflaeche/openfoodfacts.ts`), nur auf Knopfdruck. Jede weitere Verbindung braucht eine Freigabe.
- Einträge (Tagebuch, Einkauf, Rezepte, Bewegung) haben eine feste `id`. Nie über die Position ansprechen.
- Nach jeder Änderung am Zustand wird gespeichert. Fehler beim Speichern sieht der Nutzer verständlich.
- Gespeicherte Daten haben eine Versionsnummer. Neue Felder bekommen beim Laden einen Standardwert.
- Oberfläche auf Deutsch, Du-Form, einfache Wörter. Tippflächen mindestens 44 px, Tastatur und Vorleseprogramm bedienbar.
- Diabetes: keine Insulin- oder Dosisberechnung, keine Auswertung von Blutzuckerwerten, keine Heilversprechen.
  Bei `streng()` keine berechneten Ziele. Notfalltexte nicht ändern (`tests/notfalltext.txt`).
- Keine echten Personendaten in Tests, Beispielen oder Logs.

## So hängt es zusammen

- Zustand lesen: `stand.daten`, `stand.fotos` (`src/zustand.ts`). Ändern nur mit `aendere((z) => …)`, das speichert; danach `neuZeichnen()`.
- Fotos: `stand.fotos[name]` setzen und `speicher.foto(name, bildOderNull)` (`oberflaeche/dienste.ts`).
- Neues Feld: in `Zustand`, `leererZustand()` und `speicher/pruefen.ts` eintragen, sonst geht es beim Laden verloren.
- Seite bauen: Datei in `oberflaeche/seiten/` liefert ein `Modul` (`seiten`, `aktionen`, `suchen`, `eingabe`, `aenderung`), anmelden nur in
  `oberflaeche/register.ts` (doppelte Namen werfen einen Fehler). Links zum Diabetes-Bereich nur mit `DIABETES_SICHTBAR`.
- Aus `oberflaeche/steuerung.ts`: `go`, `zeichne`, `neuZeichnen`, `sheet`, `close`, `toast(text, rückgängig)`, `merk`, `zurueck`.
- Regeln brauchen `kontext()` (Lebensmittel `F` inkl. eigene, Nutzer `u`, Plan `P`): `shakes`, `meals`, `options`, `passend` (`kern/vorschlaege`).
- Weitere Regeln: `plan`/`goalOf`/`streng` (bedarf), `findFoods` (suche), `sum`/`scale`/`fmt`/`entry` (mengen), `makeWeek`/`fixWeek`/`choose` (woche),
  `weekShop`/`addShop` (einkauf), `moveGoal`/`program` (bewegung), `trend`/`tempo` (verlauf). Bilder: `pic`, `fth` (`oberflaeche/bilder`).
- Aktionen mit Doppeltipp-Schutz stehen in `GEGEN_DOPPELTIPP` (`main.ts`). Einträge bekommen `neueId()`.

## Prüfen

- Während der Arbeit nur das Neue testen: `npx vitest run tests/<datei>`.
- Am Ende einer Etappe einmal `npm run build` (Typprüfung, Regeltests, Produktionsbuild).
- Browsertests (`npm run test:browser`) nur mit wenigen, wichtigen Klickwegen.
- Kein Push, kein Deployment. Commits nur auf Auftrag.
