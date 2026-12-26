// Das eine Zustandsobjekt. Gespeichert wird alles in „Zustand“, Fotos getrennt.
import type {
  Bewegungswahl,
  Einkaufsposten,
  EigenesRezept,
  Eintrag,
  Gewicht,
  Lebensmittelliste,
  Nutzer,
  Slot,
  Sporteintrag,
  Woche,
  Zutat,
} from './typen';

export const VERSION = 1;

export type Farbwelt = 'beere' | 'sonne' | 'garten' | 'meer';

export interface Zustand {
  version: number;
  /** Einrichtung abgeschlossen */
  eingerichtet: boolean;
  u: Nutzer;
  farben: Farbwelt;
  /** Tagebuch: Datum -> Mahlzeit -> Einträge */
  log: Record<string, Partial<Record<Slot, Eintrag[]>>>;
  /** Gläser je Datum */
  water: Record<string, number>;
  steps: Record<string, number>;
  act: Record<string, Sporteintrag[]>;
  w: Gewicht[];
  /** Start des aktuellen Ziels */
  st: { kg: number; goal: string; z: number | null; d: string } | null;
  week: Woche | null;
  mix: { shake: Zutat[]; teller: Zutat[] };
  /** Tag der letzten Änderung an „mix“, '' = unbekannt */
  mixTag: string;
  shop: Einkaufsposten[];
  home: string[];
  pers: number;
  fav: string[];
  mine: EigenesRezept[];
  /** selbst angelegte Lebensmittel */
  eigene: Lebensmittelliste;
  /** Sport zählt aufs Tagesziel */
  count: boolean;
  cook2: boolean;
  mv: Bewegungswahl | null;
  lvl: number | null;
  rem: { on: boolean; a: number; b: number };
  /** Sicherung schon gemacht; Hinweis auf der Startseite weggeklickt */
  sicherung: { gemacht: boolean; hinweisWeg: boolean };
}

export const leererNutzer = (): Nutzer => ({
  goal: '',
  sex: '',
  age: null,
  cm: null,
  kg: null,
  pal: null,
  target: null,
  rate: null,
  care: [],
  taste: [],
  eat: [],
  no: [],
  like: [],
  hide: [],
  diet: 'alles',
  pork: false,
  dia: '',
  med: '',
});

export const leererZustand = (): Zustand => ({
  version: VERSION,
  eingerichtet: false,
  u: leererNutzer(),
  farben: 'beere',
  log: {},
  water: {},
  steps: {},
  act: {},
  w: [],
  st: null,
  week: null,
  mix: { shake: [], teller: [] },
  mixTag: '',
  shop: [],
  home: [],
  pers: 1,
  fav: [],
  mine: [],
  eigene: {},
  count: true,
  cook2: true,
  mv: null,
  lvl: null,
  rem: { on: false, a: 8, b: 20 },
  sicherung: { gemacht: false, hinweisWeg: false },
});

export interface Stand {
  daten: Zustand;
  /** Gerichtname -> data:-Bild */
  fotos: Record<string, string>;
}

/** Der aktuelle Stand */
export const stand: Stand = { daten: leererZustand(), fotos: {} };

let nachAenderung: () => void = () => {};
export const beiAenderung = (f: () => void): void => {
  nachAenderung = f;
};

/** Einzige Stelle, um den Zustand zu ändern: danach wird gespeichert. Gezeichnet wird getrennt. */
export function aendere(f: (z: Zustand) => void): void {
  f(stand.daten);
  nachAenderung();
}
