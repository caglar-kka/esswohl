// Gespeicherte Daten und Sicherungen prüfen.
// streng (Sicherung): jeder ungültige Wert bricht ab. Nicht streng (eigener Speicher): ungültige Werte werden
// durch den Standardwert ersetzt bzw. weggelassen. Fehlende Felder bekommen in beiden Fällen den Standardwert.
import { LEBENSMITTEL } from '../inhalte/daten';
import { SPORT } from '../inhalte/sport';
import type {
  Einkaufsposten,
  EigenesRezept,
  Eintrag,
  Lebensmittel,
  Nutzer,
  Rezept,
  Slot,
  Sporteintrag,
  Tagesplan,
  Vorschlag,
  Woche,
  Zutat,
} from '../typen';
import { leererNutzer, leererZustand, VERSION, type Zustand } from '../zustand';

export class UngueltigeDaten extends Error {}

type Roh = Record<string, unknown>;

export interface Ergebnis {
  daten: Zustand;
  /** Es musste etwas ersetzt oder weggelassen werden */
  repariert: boolean;
}

const VERBOTEN = new Set(['__proto__', 'constructor', 'prototype']);
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const SLOT: readonly Slot[] = ['fr', 'mi', 'sn', 'ab'];

function fehler(wo: string): never {
  throw new UngueltigeDaten(`Ungültiger Wert: ${wo}`);
}

const objekt = (w: unknown): Roh =>
  typeof w === 'object' && w !== null && !Array.isArray(w) ? (w as Roh) : fehler('Objekt');
const text = (w: unknown, max = 200): string => (typeof w === 'string' && w.length <= max ? w : fehler('Text'));
const zahl = (w: unknown, min = 0, max = 1e7): number =>
  typeof w === 'number' && Number.isFinite(w) && w >= min && w <= max ? w : fehler('Zahl');
const ganz = (w: unknown, min: number, max: number): number =>
  Number.isInteger(zahl(w, min, max)) ? (w as number) : fehler('Ganze Zahl');
const bool = (w: unknown): boolean => (typeof w === 'boolean' ? w : fehler('Ja/Nein'));
const eins = <T extends string>(w: unknown, werte: readonly T[]): T =>
  werte.includes(w as T) ? (w as T) : fehler('Auswahl');
const datum = (w: unknown): string => (typeof w === 'string' && DATUM.test(w) ? w : fehler('Datum'));
const zahlOderLeer = (w: unknown, min: number, max: number): number | null => (w === null ? null : zahl(w, min, max));

function pruefer(streng: boolean) {
  let repariert = false;

  /** Feld prüfen; fehlt es, gilt der Standard. Ist es ungültig: streng abbrechen, sonst Standard. */
  function feld<T>(w: unknown, standard: T, f: (w: unknown) => T): T {
    if (w === undefined) return standard;
    try {
      return f(w);
    } catch (e) {
      if (streng || !(e instanceof UngueltigeDaten)) throw e;
      repariert = true;
      return standard;
    }
  }
  const WEG = Symbol();
  const einzeln = <T>(w: unknown, f: (w: unknown) => T): T | typeof WEG => feld<T | typeof WEG>(w, WEG, f);

  function liste<T>(w: unknown, f: (w: unknown) => T, max = 5000): T[] {
    if (!Array.isArray(w) || w.length > max) fehler('Liste');
    return w.map((x) => einzeln(x, f)).filter((x): x is T => x !== WEG);
  }
  function tabelle<T>(w: unknown, f: (w: unknown) => T, schluessel?: RegExp): Record<string, T> {
    const out: Record<string, T> = {};
    for (const [k, v] of Object.entries(objekt(w))) {
      const x = einzeln(v, (v) =>
        VERBOTEN.has(k) || k.length > 100 || (schluessel && !schluessel.test(k)) ? fehler('Schlüssel') : f(v),
      );
      if (x !== WEG) out[k] = x as T;
    }
    return out;
  }
  return { feld, liste, tabelle, istRepariert: () => repariert };
}

export function pruefeZustand(roh: unknown, streng: boolean): Ergebnis {
  const { feld, liste, tabelle, istRepariert } = pruefer(streng);
  const leer = leererZustand();
  const r = objekt(roh);
  const version = zahl(r.version ?? VERSION, 1, 1e6);
  if (version > VERSION) throw new UngueltigeDaten('neuere Version');

  // Zuerst die eigenen Lebensmittel: andere Felder verweisen darauf
  const lebensmittel = (w: unknown): Lebensmittel => {
    const o = objekt(w);
    return {
      n: text(o.n, 100),
      k: zahl(o.k, 0, 5000),
      p: zahl(o.p, 0, 500),
      f: zahl(o.f, 0, 500),
      c: zahl(o.c, 0, 500),
      a: [],
      col: typeof o.col === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(o.col) ? o.col : fehler('Farbe'),
      u: eins(o.u, ['g', 'ml']),
      s: text(o.s, 40),
      own: 1,
      ...(typeof o.ean === 'string' && /^\d{8,14}$/.test(o.ean) ? { ean: o.ean } : {}),
      ...(o.por === undefined ? {} : { por: zahl(o.por, 0, 1) }),
      ...(o.weg === undefined ? {} : { weg: zahl(o.weg, 0, 1) }),
    };
  };
  const eigene = feld(r.eigene, leer.eigene, (w) => tabelle(w, lebensmittel, /^own[\w-]+$/));

  const essen = (w: unknown): string =>
    typeof w === 'string' && (Object.hasOwn(LEBENSMITTEL, w) || Object.hasOwn(eigene, w)) ? w : fehler('Lebensmittel');
  const essensliste = (w: unknown) => liste(w, essen, 500);
  const texte = (w: unknown) => liste(w, (x) => text(x, 100), 500);
  const zutat = (w: unknown): Zutat =>
    Array.isArray(w) && w.length === 2 ? [essen(w[0]), zahl(w[1], 0, 1e5)] : fehler('Zutat');
  // Zutaten eines Rezepts nur vollständig: sonst stimmen Allergene und Werte nicht
  const zutaten = (w: unknown): Zutat[] => (Array.isArray(w) && w.length <= 100 ? w.map(zutat) : fehler('Zutaten'));
  const naehrwerte = (o: Roh) => ({
    k: zahl(o.k),
    p: zahl(o.p),
    f: zahl(o.f),
    c: zahl(o.c),
  });

  const rezept = (w: unknown): Rezept => {
    const o = objekt(w);
    const t: Rezept = { n: text(o.n, 100), z: zutaten(o.z), r: text(o.r, 40) };
    if (o.s !== undefined) t.s = liste(o.s, (x) => eins(x, SLOT), 4);
    if (o.b !== undefined) t.b = text(o.b, 4);
    if (o.how !== undefined) t.how = text(o.how, 2000);
    // Viele Shakes haben "img": null, also kein Foto
    if (o.img != null)
      t.img = typeof o.img === 'string' && /^[a-z0-9-]{1,80}$/.test(o.img) ? o.img : fehler('Bildname');
    for (const k of ['d', 'min', 'nr', 'rez', 'mine'] as const) if (o[k] !== undefined) t[k] = zahl(o[k]);
    return t;
  };
  const vorschlag = (w: unknown): Vorschlag => {
    const o = objekt(w);
    const v: Vorschlag = { t: rezept(o.t), z: zutaten(o.z), s: naehrwerte(objekt(o.s)), type: eins(o.type, ['meal', 'shake']) };
    if (o.boost !== undefined) v.boost = zahl(o.boost, 0, 1000);
    return v;
  };
  const eintrag = (w: unknown): Eintrag => {
    const o = objekt(w);
    const e: Eintrag = { id: text(o.id, 60), n: text(o.n, 100), z: zutaten(o.z), ...naehrwerte(o) };
    if (!e.z.length) fehler('Zutaten');
    if (o.b !== undefined) e.b = vorschlag(o.b);
    if (o.q !== undefined) e.q = zahl(o.q, 0, 100);
    if (o.nm !== undefined) e.nm = bool(o.nm);
    return e;
  };
  const tag = (w: unknown): Partial<Record<Slot, Eintrag[]>> => {
    const o = objekt(w);
    const out: Partial<Record<Slot, Eintrag[]>> = {};
    for (const s of SLOT) if (o[s] !== undefined) out[s] = feld(o[s], [], (x) => liste(x, eintrag, 200));
    return out;
  };
  const tagesplan = (w: unknown): Tagesplan => {
    const o = objekt(w);
    const out: Tagesplan = {};
    for (const s of SLOT) if (o[s] !== undefined) out[s] = vorschlag(o[s]);
    return out;
  };
  const festesZiel = (w: unknown): NonNullable<Woche['fest']> => {
    const o = objekt(w);
    return {
      kcal: zahl(o.kcal),
      p: zahl(o.p),
      f: zahl(o.f),
      c: zahl(o.c, -1e7),
      water: zahl(o.water, 0, 100),
      ziel: eins(o.ziel, ['ab', 'halt', 'zu']),
    };
  };
  const woche = (w: unknown): Woche | null => {
    if (w === null) return null;
    const o = objekt(w);
    if (!Array.isArray(o.days) || o.days.length !== 7) fehler('Woche');
    return {
      start: datum(o.start),
      days: o.days.map(tagesplan),
      k: zahl(o.k),
      got: tabelle(o.got ?? {}, (x) => zahl(x, -1e7)),
      ...(o.sig === undefined ? {} : { sig: text(o.sig, 5000) }),
      ...(o.fest === undefined ? {} : { fest: festesZiel(o.fest) }),
    };
  };
  const posten = (w: unknown): Einkaufsposten => {
    const o = objekt(w);
    const x: Einkaufsposten = { id: text(o.id, 60), n: text(o.n, 100), s: text(o.s, 40) };
    if (o.essen !== undefined) x.essen = essen(o.essen);
    for (const k of ['g', 'w', 'man'] as const) if (o[k] !== undefined) x[k] = zahl(o[k]);
    if (o.done !== undefined) x.done = bool(o.done);
    return x;
  };
  const sport = (w: unknown): Sporteintrag => {
    const o = objekt(w);
    return {
      id: text(o.id, 60),
      n: text(o.n, 100),
      e: text(o.e, 10),
      min: zahl(o.min, 0, 1440),
      met: zahl(o.met, 0, 30),
      kc: zahl(o.kc, 0, 1e5),
      str: zahl(o.str, 0, 1),
    };
  };
  const eigenesRezept = (w: unknown): EigenesRezept => ({ ...vorschlag(w), id: text(objekt(w).id, 60) });

  // Während der ersten Einrichtung dürfen halb getippte Zahlen dastehen, danach nur gültige
  const eingerichtet = feld(r.eingerichtet, false, bool);
  const nutzer = (w: unknown): Nutzer => {
    const o = objekt(w);
    const l = leererNutzer();
    const mass = (x: unknown, min: number, max: number) =>
      eingerichtet ? zahl(x, min, max) : zahlOderLeer(x, 0, 1e6);
    return {
      goal: feld(o.goal, l.goal, (x) => eins(x, ['', 'ab', 'halt', 'zu'])),
      sex: feld(o.sex, l.sex, (x) => eins(x, ['', 'w', 'm', 'x'])),
      age: feld(o.age, l.age, (x) => mass(x, 18, 110)),
      cm: feld(o.cm, l.cm, (x) => mass(x, 130, 220)),
      kg: feld(o.kg, l.kg, (x) => mass(x, 35, 300)),
      pal: feld(o.pal, l.pal, (x) => (x === null ? null : [0, 1, 2].includes(x as number) ? (x as number) : fehler('Alltag'))),
      target: feld(o.target, l.target, (x) => zahlOderLeer(x, 0, 1000)),
      rate: feld(o.rate, l.rate, (x) => zahlOderLeer(x, 0, 2)),
      care: feld(o.care, l.care, (x) => liste(x, (y) => eins(y, ['s', 'k', 'e']), 3)),
      taste: feld(o.taste, l.taste, texte),
      eat: feld(o.eat, l.eat, texte),
      no: feld(o.no, l.no, texte),
      like: feld(o.like, l.like, essensliste),
      hide: feld(o.hide, l.hide, essensliste),
      diet: feld(o.diet, l.diet, (x) => eins(x, ['alles', 'vegetarisch', 'vegan'])),
      pork: feld(o.pork, l.pork, bool),
      dia: feld(o.dia, l.dia, (x) => eins(x, ['', 'offen', 't2', 't1', 'ss', 'x'])),
      med: feld(o.med, l.med, (x) => eins(x, ['', 'ja', 'nein', 'x'])),
    };
  };

  const proDatum = <T>(w: unknown, f: (x: unknown) => T) => tabelle(w, f, DATUM);
  const daten: Zustand = {
    version: VERSION,
    eingerichtet,
    u: feld(r.u, leer.u, nutzer),
    farben: feld(r.farben, leer.farben, (w) => eins(w, ['beere', 'sonne', 'garten', 'meer'])),
    log: feld(r.log, leer.log, (w) => proDatum(w, tag)),
    water: feld(r.water, leer.water, (w) => proDatum(w, (x) => zahl(x, 0, 100))),
    steps: feld(r.steps, leer.steps, (w) => proDatum(w, (x) => zahl(x, 0, 1e6))),
    act: feld(r.act, leer.act, (w) => proDatum(w, (x) => liste(x, sport, 200))),
    w: feld(r.w, leer.w, (w) =>
      liste(w, (x) => ({ d: datum(objekt(x).d), kg: zahl(objekt(x).kg, 35, 300) }), 20000),
    ),
    st: feld(r.st, leer.st, (w) => {
      if (w === null) return null;
      const o = objekt(w);
      return { kg: zahl(o.kg, 0, 1000), goal: text(o.goal, 10), z: zahlOderLeer(o.z, 0, 1000), d: datum(o.d) };
    }),
    week: feld(r.week, leer.week, woche),
    mix: feld(r.mix, leer.mix, (w) => {
      const o = objekt(w);
      return {
        shake: feld(o.shake, [], (x) => liste(x, zutat, 100)),
        teller: feld(o.teller, [], (x) => liste(x, zutat, 100)),
      };
    }),
    mixTag: feld(r.mixTag, leer.mixTag, (w) => (w === '' ? '' : datum(w))),
    shop: feld(r.shop, leer.shop, (w) => liste(w, posten)),
    home: feld(r.home, leer.home, essensliste),
    pers: feld(r.pers, leer.pers, (w) => ganz(w, 1, 6)),
    fav: feld(r.fav, leer.fav, texte),
    mine: feld(r.mine, leer.mine, (w) => liste(w, eigenesRezept, 500)),
    eigene,
    count: feld(r.count, leer.count, bool),
    cook2: feld(r.cook2, leer.cook2, bool),
    mv: feld(r.mv, leer.mv, (w) => {
      if (w === null) return null;
      const o = objekt(w);
      return {
        lo: zahl(o.lo, 0, 600),
        hi: zahl(o.hi, 0, 600),
        days: ganz(o.days, 1, 7),
        like: liste(o.like, (x) => eins(x, SPORT.map((s) => s[0])), 50),
        ...(o.plus === undefined ? {} : { plus: zahl(o.plus, -600, 600) }),
      };
    }),
    lvl: feld(r.lvl, leer.lvl, (w) => (w === null ? null : ganz(w, 0, 2))),
    rem: feld(r.rem, leer.rem, (w) => {
      const o = objekt(w);
      return { on: bool(o.on), a: zahl(o.a, 0, 23), b: zahl(o.b, 0, 23) };
    }),
    sicherung: feld(r.sicherung, leer.sicherung, (w) => {
      const o = objekt(w);
      return { gemacht: bool(o.gemacht), hinweisWeg: bool(o.hinweisWeg) };
    }),
  };
  return { daten, repariert: istRepariert() };
}

export const BILDDATEN = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
