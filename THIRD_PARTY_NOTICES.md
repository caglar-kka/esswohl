# Fremde Inhalte und ihre Lizenzen

Der eigene Code von EssWohl steht unter der [MIT-Lizenz](LICENSE). Für die folgenden Inhalte gelten eigene Bedingungen.
Die Lizenztexte liegen in [`public/lizenzen`](public/lizenzen) und werden mit der App ausgeliefert.

| Inhalt | Wo | Herkunft | Lizenz |
|---|---|---|---|
| Nährwerte | `src/inhalte` | Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0, [DOI 10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0). Auszug, gerundet, siehe [naehrwerte.md](docs/naehrwerte.md) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de) |
| Produktwerte beim Barcode-Scan | nicht mitgeliefert, Abruf auf Knopfdruck | [Open Food Facts](https://world.openfoodfacts.org) | Datenbank [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), Inhalte [DbCL 1.0](https://opendatacommons.org/licenses/dbcl/1-0/) |
| Nährwerte für Zimt | `src/inhalte` | USDA FoodData Central | [CC0 1.0](https://fdc.nal.usda.gov/) |
| Emoji- und Zutatenbilder | `public/bilder/emoji`, `public/bilder/essen` | [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) von Microsoft, bezogen über [`@lobehub/fluent-emoji-3d`](https://github.com/lobehub/fluent-emoji) | [MIT](public/lizenzen/LICENSE-fluent-emoji.txt) |
| Bediensymbole | `src/inhalte/symbolpfade.ts` | Teilweise aus [Lucide](https://lucide.dev), zum Teil angepasst | [ISC und MIT](public/lizenzen/LICENSE-lucide.txt) |
| Schrift Inter | `public/schriften/Inter.ttf` | [The Inter Project Authors](https://github.com/rsms/inter) | [SIL OFL 1.1](public/lizenzen/OFL-Inter.txt) |
| Schrift Poppins | `public/schriften/Poppins.ttf` | [The Poppins Project Authors](https://github.com/itfoundry/Poppins) | [SIL OFL 1.1](public/lizenzen/OFL-Poppins.txt) |
| Offline-Funktion | im fertigen Build | [Workbox](https://github.com/GoogleChrome/workbox) von Google | [MIT](public/lizenzen/LICENSE-workbox.txt) |

## Mit KI erstellte Bilder

Die Shake-Fotos in `public/bilder/fotos` sowie das App-Symbol und das Vorschaubild in `public/symbole` wurden mit ChatGPT erstellt.
Sie zeigen keine echten Aufnahmen der Rezepte. Ob an solchen Bildern ein Urheberrecht besteht, ist nicht sicher.
Soweit Rechte bestehen, dürfen sie zu denselben Bedingungen wie der Code genutzt werden.
