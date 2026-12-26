export type Slot = 'fr' | 'mi' | 'sn' | 'ab';
export type Ziel = 'ab' | 'halt' | 'zu';
export type Geschlecht = 'w' | 'm' | 'x';
export type DiabetesArt = 't2' | 't1' | 'ss' | 'x';

/** Werte je 100 g */
export interface Lebensmittel {
  n: string;
  k: number;
  p: number;
  f: number;
  c: number;
  /** Allergene und Herkunft, z. B. 'milch' */
  a: string[];
  col: string;
  u: 'g' | 'ml';
  s: string;
  /** Emoji-Bild */
  img?: string;
  /** Dichte bei ml */
  d?: number;
  bls?: number;
  mg?: string;
  y?: string[];
  r?: string;
  /** 1 = ungeprüfter Beispielwert */
  b?: number;
  gr?: string;
  v?: string;
  /** selbst angelegt */
  own?: number;
  /** Barcode, damit ein zweiter Scan dasselbe Lebensmittel findet */
  ean?: string;
  /** in Portionen statt Gramm */
  por?: number;
  /** gelöscht: nirgends mehr anbieten, alte Einträge brauchen die Werte noch */
  weg?: number;
}
export type Lebensmittelliste = Record<string, Lebensmittel>;

/** [Lebensmittel-Kennung, Menge] */
export type Zutat = [string, number];

/** Gericht oder Shake */
export interface Rezept {
  n: string;
  z: Zutat[];
  r: string;
  s?: Slot[];
  b?: string;
  how?: string;
  /** passt besonders gut bei Diabetes */
  d?: number;
  min?: number;
  nr?: number;
  img?: string;
  /** festes Shake-Rezept */
  rez?: number;
  mine?: number;
}

export interface Naehrwerte {
  k: number;
  p: number;
  f: number;
  c: number;
}

/** Ein Rezept in einer bestimmten Menge */
export interface Vorschlag {
  t: Rezept;
  z: Zutat[];
  s: Naehrwerte;
  type: 'meal' | 'shake';
  /** Abstand zum Kalorienziel */
  d?: number;
  dens?: number;
  score?: number;
  /** Gramm zusätzlicher Magerquark */
  boost?: number;
}

export interface Nutzer {
  goal: '' | Ziel;
  sex: '' | Geschlecht;
  age: number | null;
  cm: number | null;
  kg: number | null;
  /** Alltag: 0, 1 oder 2 */
  pal: number | null;
  target: number | null;
  rate: number | null;
  /** s = schwanger/stillend, k = Krankheit, e = Essstörung */
  care: string[];
  taste: string[];
  eat: string[];
  no: string[];
  like: string[];
  hide: string[];
  diet: 'alles' | 'vegetarisch' | 'vegan';
  pork: boolean;
  /** 'offen' = Haken gesetzt, Art noch nicht gewählt */
  dia: '' | 'offen' | DiabetesArt;
  med: '' | 'ja' | 'nein' | 'x';
}

export interface Eintrag extends Naehrwerte {
  id: string;
  n: string;
  z: Zutat[];
  b?: Vorschlag;
  /** Portionen */
  q?: number;
  /** ohne Angaben zu Eiweiß, Kohlenhydraten, Fett */
  nm?: boolean;
}

export type Tagesplan = Partial<Record<Slot, Vorschlag>>;

export interface Woche {
  /** erster Tag, JJJJ-MM-TT */
  start: string;
  days: Tagesplan[];
  /** Tagesziel beim Planen */
  k: number;
  /** schon gekaufte Gramm je Lebensmittel */
  got: Record<string, number>;
  /** Stand, mit dem die Einkaufsliste erstellt wurde */
  sig?: string;
  /** Tagesziel, das nach dem Wiegen bis zum Ende dieser Woche gilt */
  fest?: { kcal: number; p: number; f: number; c: number; water: number; ziel: Ziel };
}

export interface Einkaufsposten {
  id: string;
  /** Lebensmittel-Kennung; fehlt bei frei geschriebenen Posten */
  essen?: string;
  n: string;
  /** Abteilung */
  s: string;
  g?: number;
  /** davon aus dem Wochenplan */
  w?: number;
  /** von Hand hinzugefügt */
  man?: number;
  done?: boolean;
}

export interface EigenesRezept extends Vorschlag {
  id: string;
}

export interface Sporteintrag {
  id: string;
  n: string;
  e: string;
  min: number;
  met: number;
  kc: number;
  str: number;
}

export interface Gewicht {
  d: string;
  kg: number;
}

export interface Bewegungswahl {
  lo: number;
  hi: number;
  days: number;
  like: string[];
  plus?: number;
}
