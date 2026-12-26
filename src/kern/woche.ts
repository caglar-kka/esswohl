// Wochenplan. DGE: höchstens 300 g Fleisch, ein- bis zweimal Fisch, mindestens einmal Hülsenfrüchte in der Woche.
import { SLOTS, slotAnteil } from '../inhalte/daten';
import type { Lebensmittelliste, Slot, Tagesplan, Vorschlag, Woche } from '../typen';
import { passtNoch, options } from './vorschlaege';
import { iso, tagNummer } from './datum';
import type { Kontext } from './kontext';

export interface Planung {
  heute: Date;
  /** Lebensmittel, die schon zu Hause sind */
  zuHause: readonly string[];
  /** Einmal kochen, zweimal essen */
  zweimal: boolean;
  /** für wie viele Personen gekocht wird */
  personen: number;
  /** wie Math.random */
  zufall: () => number;
}

export const grams = (F: Lebensmittelliste, b: Vorschlag, merkmal: string): number =>
  b.z.reduce((a, [i, m]) => a + (F[i]?.a.includes(merkmal) ? m : 0), 0);

export const isFish = (F: Lebensmittelliste, b: Vorschlag): boolean =>
  b.type === 'meal' && grams(F, b, 'fische') + grams(F, b, 'krebstiere') > 0;

const isBean = (b: Vorschlag): boolean =>
  b.type === 'meal' && b.z.some(([i]) => /linsen|bohnen|kichererbsen|hummus|falafel/.test(i) && i !== 'gruene-bohnen');

/** Zum Aufwärmen am nächsten Mittag: keine Brote, kein Fisch, keine Salate */
export const taugtAlsRest = (F: Lebensmittelliste, b: Vorschlag | undefined): boolean =>
  !!b && b.t.b !== 'r' && !isFish(F, b) && !!b.t.s?.includes('mi') && !/salat/i.test(b.t.n);

const dasselbe = (a: Vorschlag, b: Vorschlag): boolean => a.t.n === b.t.n && JSON.stringify(a.z) === JSON.stringify(b.z);

export function isRest(days: readonly Tagesplan[], i: number, slot: Slot): boolean {
  if (slot !== 'mi' || i <= 0 || i >= 7) return false;
  const mittag = days[i]?.mi;
  const vorabend = days[i - 1]?.ab;
  return !!mittag && !!vorabend && dasselbe(mittag, vorabend);
}

const alle = (days: readonly Tagesplan[]): Vorschlag[] => days.flatMap((d) => Object.values(d));

// Weiche Grenzen für Abwechslung: Sie werden bevorzugt eingehalten, lassen aber nie eine Lücke entstehen
export const EIER_JE_WOCHE = 8;
export const TOFU_JE_WOCHE = 1000;
const EI_GRAMM = 55;

const zutatGramm = (b: Vorschlag, zutat: RegExp): number => b.z.reduce((a, [i, m]) => a + (zutat.test(i) ? m : 0), 0);
export const eier = (b: Vorschlag): number => zutatGramm(b, /^(ei|ruehrei)$/) / EI_GRAMM;
export const tofu = (b: Vorschlag): number => zutatGramm(b, /tofu/);
const leinsamen = (b: Vorschlag): number => zutatGramm(b, /^leinsamen-geschrotet$/);

/** Wie stark ein Vorschlag die weichen Grenzen verletzt, 0 = gar nicht. tage = an diesen Tagen wird er gegessen */
function zuViel(days: readonly Tagesplan[], tage: readonly number[], b: Vorschlag): number {
  const schon = alle(days);
  const ueber = (wert: (x: Vorschlag) => number, grenze: number) => {
    const bisher = schon.reduce((a, x) => a + wert(x), 0);
    return Math.max(0, bisher + wert(b) * tage.length - grenze) - Math.max(0, bisher - grenze);
  };
  let strafe = ueber(eier, EIER_JE_WOCHE + 0.01) + ueber(tofu, TOFU_JE_WOCHE) / 125;
  for (const i of tage) {
    const tag = Object.values(days[i] ?? {});
    // Ei oder Tofu nicht zweimal am Tag als Hauptzutat
    if (eier(b) >= 0.9 && tag.some((x) => eier(x) >= 0.9)) strafe += 2;
    if (tofu(b) >= 60 && tag.some((x) => tofu(x) >= 60)) strafe += 2;
    if (leinsamen(b) && tag.some(leinsamen)) strafe += 20;
  }
  return strafe;
}

export function choose(
  k: Kontext,
  p: Planung,
  slot: Slot,
  days: readonly Tagesplan[],
  ohne: string,
  wunsch: ((b: Vorschlag) => boolean) | null,
  tage: readonly number[],
): Vorschlag | null {
  const portionen = tage.length;
  const { F, P } = k;
  const schon = alle(days);
  const namen = new Set(schon.map((b) => b.t.n));
  const fleisch = schon.reduce((a, b) => a + grams(F, b, 'fleisch'), 0);
  const fisch = schon.filter((b) => isFish(F, b)).length;
  let o = options(k, slot, P.kcal * slotAnteil(slot)).filter((b) => b.t.n !== ohne);
  // Frühstücke und Snacks wiederholen sich, darum im Wochenplan ohne Fleisch und Fisch
  if (slot === 'fr' || slot === 'sn') {
    const f = o.filter((b) => !grams(F, b, 'fleisch') && !isFish(F, b));
    if (f.length) o = f;
  }
  const passt = (b: Vorschlag) =>
    (!grams(F, b, 'fleisch') || fleisch + grams(F, b, 'fleisch') * portionen <= 300) && !(isFish(F, b) && fisch >= 2);
  let c = o.filter(passt);
  if (!c.length) c = o;
  if (wunsch) {
    const f = c.filter(wunsch);
    if (f.length) c = f;
  }
  const strafen = c.map((b) => zuViel(days, tage, b));
  const kleinste = Math.min(...strafen);
  c = c.filter((_, i) => strafen[i]! <= kleinste);
  const ungenutzt = c.filter((b) => !namen.has(b.t.n));
  if (ungenutzt.length) c = ungenutzt;
  // Alltagstauglich: aus den passenden zuerst nehmen, was wenig neue Zutaten braucht
  const vorhanden = new Set([...p.zuHause, ...schon.flatMap((b) => b.z.map((i) => i[0]))]);
  const menge: Record<string, number> = {};
  for (const b of schon) for (const [i, m] of b.z) menge[i] = (menge[i] || 0) + m;
  // Neue Zutat zählt 1, eine schon reichlich verplante 2: so bleibt es abwechslungsreich
  const neu = (b: Vorschlag) =>
    b.z.reduce(
      (n, [i, m]) =>
        n +
        (vorhanden.has(i) ? 0 : 1) +
        (m >= 40 && (menge[i] || 0) + m > (F[i]!.s === 'Brot' ? 500 : 900) ? 2 : 0),
      0,
    );
  c = c.slice(0, slot === 'fr' ? 12 : 40);
  if (vorhanden.size) c = [...c].sort((a, b) => neu(a) - neu(b)).slice(0, 6);
  return c[Math.floor(p.zufall() * c.length)] ?? null;
}

function fillDay(k: Kontext, p: Planung, days: Tagesplan[], i: number, fest: Tagesplan): void {
  const tag: Tagesplan = (days[i] = { ...fest });
  const zwei = p.zweimal;
  const rest = (b: Vorschlag) => taugtAlsRest(k.F, b);
  const fischTag = (b: Vorschlag) => isFish(k.F, b);
  for (const [s] of SLOTS) {
    if (tag[s]) continue;
    const doppelt = zwei && s === 'ab' && i % 2 === 0 && i < 6;
    const fisch = zwei ? (i === 1 && s === 'ab') || (i === 4 && s === 'mi') : (i === 1 && s === 'mi') || (i === 4 && s === 'ab');
    const huelsen = zwei ? i === 2 && s === 'ab' : i === 2 && s === 'mi';
    const tage = doppelt && !days[i + 1]?.mi ? [i, i + 1] : [i];
    const wunsch = doppelt && huelsen ? (x: Vorschlag) => rest(x) && isBean(x) : doppelt ? rest : fisch ? fischTag : huelsen ? isBean : null;
    const b = choose(k, p, s, days, '', wunsch, tage);
    if (b) tag[s] = b;
  }
}

export function makeWeek(k: Kontext, p: Planung): Woche {
  const days: Tagesplan[] = Array.from({ length: 7 }, () => ({}));
  // Frühstück und Shake wechseln zwischen drei Sorten, sonst wird der Einkauf zu groß
  // Sie werden zuerst gewählt, damit die weichen Grenzen alle Wiederholungen mitzählen
  for (let i = 0; i < 3; i++) {
    const tage = i ? [i, i + 3] : [0, 3, 6];
    for (const s of ['fr', 'sn'] as const) {
      const b = choose(k, p, s, days, '', null, tage);
      if (b) for (const t of tage) days[t]![s] = b;
    }
  }
  for (let i = 0; i < 7; i++) {
    const fest: Tagesplan = { ...days[i] };
    const vorabend = days[i - 1]?.ab;
    if (p.zweimal && i % 2 && vorabend && taugtAlsRest(k.F, vorabend)) fest.mi = vorabend;
    fillDay(k, p, days, i, fest);
  }
  return { start: iso(p.heute), days, k: k.P.kcal, got: {} };
}

/** Eine Mahlzeit tauschen. Gehört der Rest am nächsten Mittag dazu, wird er mitgetauscht. */
export function tausche(
  k: Kontext,
  p: Planung,
  days: readonly Tagesplan[],
  i: number,
  slot: Slot,
): { days: Tagesplan[]; getauscht: boolean } {
  const neu: Tagesplan[] = days.map((d) => ({ ...d }));
  const alt = neu[i]![slot]!;
  const mitRest = slot === 'ab' && i < 6 && isRest(neu, i + 1, 'mi');
  delete neu[i]![slot];
  if (mitRest) delete neu[i + 1]!.mi;
  const rest = (b: Vorschlag) => taugtAlsRest(k.F, b);
  const gefunden = choose(k, p, slot, neu, alt.t.n, mitRest ? rest : null, mitRest ? [i, i + 1] : [i]);
  const b = gefunden ?? alt;
  neu[i]![slot] = b;
  if (mitRest) neu[i + 1]!.mi = b;
  return { days: neu, getauscht: !!gefunden };
}

/** Der wievielte Tag der Woche ist heute? 9 = es gibt keine Woche */
export const wochenTag = (w: Woche | null, heute: Date): number =>
  w ? tagNummer(iso(heute)) - tagNummer(w.start) : 9;

export const weekSig = (w: Woche, personen: number): string =>
  w.days.map((d) => SLOTS.map((a) => d[a[0]]?.t.n)).join('|') + personen;

export interface Angepasst {
  woche: Woche;
  /** Zahl der getauschten oder ergänzten Gerichte, -1 = ganz neu geplant */
  geaendert: number;
}

/** Nach geänderten Angaben bleibt die Woche; nur was nicht mehr passt, wird ersetzt */
export function fixWeek(k: Kontext, woche: Woche | null, p: Planung): Angepasst {
  // Beginnt die Woche erst später (Uhr verstellt), gilt sie ab ihrem ersten Tag
  const off = Math.max(0, wochenTag(woche, p.heute));
  if (!woche || off > 6) return { woche: makeWeek(k, p), geaendert: -1 };
  const days: Tagesplan[] = woche.days.map((d) => ({ ...d }));
  const raus = new Map<string, { b: Vorschlag; wo: [number, Slot][] }>();
  // Erst alles Unpassende herausnehmen, dann ersetzen. Sonst stimmt die Fleischmenge der Woche nicht
  for (const [i, d] of days.entries()) {
    for (const [s] of SLOTS) {
      const b = d[s];
      if (i < off || !b || passtNoch(k, b, k.P.kcal * slotAnteil(s))) continue;
      const schluessel = b.t.n + JSON.stringify(b.z);
      const eintrag = raus.get(schluessel) ?? { b, wo: [] };
      eintrag.wo.push([i, s]);
      raus.set(schluessel, eintrag);
      delete d[s];
    }
  }
  let geaendert = raus.size;
  const rest = (b: Vorschlag) => taugtAlsRest(k.F, b);
  for (const { b, wo } of raus.values()) {
    const doppelt = wo.length > 1 && wo.some((a) => a[1] === 'ab');
    const n = choose(k, p, wo[0]![1], days, b.t.n, doppelt ? rest : null, wo.map((a) => a[0]));
    if (n) for (const [i, s] of doppelt && !rest(n) ? wo.slice(0, 1) : wo) days[i]![s] = n;
  }
  for (let i = off; i < 7; i++) {
    const vorher = Object.keys(days[i]!).length;
    if (vorher < 4) {
      fillDay(k, p, days, i, days[i]!);
      if (Object.keys(days[i]!).length > vorher) geaendert++;
    }
  }
  return { woche: { ...woche, days }, geaendert };
}
