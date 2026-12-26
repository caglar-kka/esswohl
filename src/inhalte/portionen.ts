// Übliche Portionen als Vorschlag, damit niemand 100 g Butter einträgt. Ungefähre Haushaltsmengen.
import { STUECK } from './daten';

export type Portion = readonly [number, string];

const loeffel = (a: number, b: number): Portion[] => [[a, '1 Teelöffel'], [b, '1 Esslöffel']];

const PORTIONEN: readonly (readonly [RegExp, readonly Portion[]])[] = [
  [/^doener$/, [[350, '1 Döner'], [175, 'Halber Döner']]],
  [/^pizza$/, [[350, '1 Pizza'], [175, 'Halbe Pizza']]],
  [/^lasagne$/, [[350, '1 Portion']]],
  [/^schnitzel$/, [[150, '1 Schnitzel']]],
  [/^currywurst$/, [[200, '1 Portion']]],
  [/^croissant$/, [[60, '1 Croissant']]],
  [/oel$/, loeffel(5, 10)],
  [/^butter$/, [[5, '1 Teelöffel'], [10, 'Für 1 Brot']]],
  [/^(zucker|vanillezucker)$/, loeffel(5, 15)],
  [/^(honig|ahornsirup|konfituere|nuss-nougat-creme|.*mus|pesto)$/, loeffel(10, 20)],
  [/^gouda$/, [[30, '1 Scheibe'], [60, '2 Scheiben']]],
  [/^parmesan$/, loeffel(5, 10)],
  [/^(feta|halloumi|mozzarella)$/, [[50, 'Kleines Stück'], [100, 'Großes Stück']]],
  [/^(schlagsahne-30|saure-sahne|frischkaese-natur|hummus|ricotta)$/, [[15, '1 Esslöffel'], [30, '2 Esslöffel']]],
  [/^(sojasauce|zitronensaft|limettensaft)$/, loeffel(5, 10)],
  [/^cashewkerne$/, [[25, '1 Handvoll'], [50, '2 Handvoll']]],
  [/samen|leinsamen|kerne$|^sesam$|weizenkeime|raspeln|backkakao/, loeffel(5, 10)],
  [/nuesse|mandeln|pistazien|rosinen|cranberries$/, [[25, '1 Handvoll'], [50, '2 Handvoll']]],
  [/^(schinken|pute)$/, [[20, '1 Scheibe'], [60, '3 Scheiben']]],
  [/^chips$/, [[25, '1 Handvoll'], [175, '1 Tüte']]],
  [/schokolade$/, [[20, '1 Reihe'], [100, '1 Tafel']]],
  [/^zimt/, [[1, '1 Prise'], [3, '1 Teelöffel']]],
  [/(vanille|schokoladen|erdbeer)eis$|^zitronensorbet/, [[60, '1 Kugel'], [120, '2 Kugeln']]],
  [/^kaffee|tee-auf/, [[150, '1 Tasse'], [250, '1 Becher']]],
  [/^espresso/, [[40, '1 Tasse'], [80, '2 Tassen']]],
  [/milch|drink|saft|wasser$|kefir|cola|schorle|getraenk|molke/, [[250, '1 Glas'], [150, '1 Tasse']]],
];

/** null: Das Lebensmittel zählt in Stück oder hat keine übliche Portion */
export const portionen = (id: string): readonly Portion[] | null =>
  STUECK[id] || /kokosmilch/.test(id) ? null : (PORTIONEN.find((a) => a[0].test(id))?.[1] ?? null);
