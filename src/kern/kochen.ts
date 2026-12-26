// „Was kann ich heute kochen?“: passende Rezepte, eigene Mischung, eigenes Rezept
import { GERICHTE, HAUPTGERICHTE, SHAKES, STUECK } from '../inhalte/daten';
import { ALLERGIEN } from '../inhalte/regeln';
import type { Lebensmittelliste, Nutzer, Rezept, Vorschlag, Zutat } from '../typen';
import { ok, okFood } from './ausschluss';
import { khOk } from './bedarf';
import type { Kontext } from './kontext';
import { amount, scale, sum } from './mengen';
import { gleich, kurz } from './suche';
import { anteil, passend } from './vorschlaege';
import { zeit } from './zeit';

/** Muss nicht angetippt werden, hat fast jeder da */
const BASIS = /^(wasser|eiswuerfel|rapsoel|olivenoel|bruehe|zitronensaft|zimt-gemahlen)$/;

export const rezepteZum = (shake: boolean): readonly Rezept[] => (shake ? SHAKES : HAUPTGERICHTE);

export interface Kochfilter {
  shake: boolean;
  /** angetippte Zutaten */
  auswahl: readonly string[];
  zuHause: readonly string[];
  /** so viele Zutaten dürfen fehlen */
  fehlen: number;
  /** Minuten, 0 = egal */
  dauer: number;
}

export interface Kochtreffer {
  t: Rezept;
  /** Zahl der angetippten Zutaten im Rezept */
  n: number;
  fehlt: string[];
  b: Vorschlag;
}

export function kochtreffer(k: Kontext, f: Kochfilter): Kochtreffer[] {
  const { F, u, P } = k;
  const hab = (i: string) => f.auswahl.some((x) => gleich(F, x, i)) || f.zuHause.some((x) => gleich(F, x, i));
  return rezepteZum(f.shake)
    .filter((t) => ok(F, u, t.z))
    .map((t) => ({
      t,
      n: f.auswahl.filter((i) => t.z.some((a) => gleich(F, a[0], i))).length,
      fehlt: t.z.map((a) => a[0]).filter((i) => !BASIS.test(i) && !hab(i)),
    }))
    .filter((a) => a.n && a.fehlt.length <= f.fehlen && (!f.dauer || zeit(a.t) <= f.dauer))
    .map((a) => {
      const ziel = P.kcal * anteil(a.t, f.shake);
      return { ...a, ziel, b: passend(k, a.t, f.shake, ziel) };
    })
    .filter((a) => !u.dia || khOk(u, P.kcal, a.b.s, a.ziel))
    .sort((a, b) => b.n - a.n || a.fehlt.length - b.fehlt.length)
    .map(({ t, n, fehlt, b }) => ({ t, n, fehlt, b }));
}

/** Was von „zu Hause“ zum Kochen taugt, jede Sorte nur einmal */
export const vorrat = (k: Kontext, zuHause: readonly string[], shake: boolean): string[] =>
  zuHause.filter(
    (i, n, l) =>
      okFood(k.F, k.u, i) &&
      (shake ? !!k.F[i]!.bls : !!k.F[i]!.r && k.F[i]!.r !== '-') &&
      l.findIndex((x) => gleich(k.F, x, i)) === n,
  );

/** Übliche Menge beim Antippen: der mittlere Wert aus den Rezepten */
export function startMenge(F: Lebensmittelliste, shake: boolean, id: string): number {
  const mengen = rezepteZum(shake)
    .flatMap((t) => t.z.find((a) => a[0] === id)?.[1] ?? [])
    .sort((a, b) => a - b);
  return amount(F, id, mengen[mengen.length >> 1] || (F[id]!.k > 400 ? 10 : 100));
}

/** Ein Tipp auf Plus oder Minus. Menge 0 heißt: Zutat fällt weg */
export function mengeAendern(F: Lebensmittelliste, [id, m]: Zutat, richtung: number): number {
  const s = STUECK[id];
  const schritt = s && s[1] ? s[0] * s[1] : F[id]!.u === 'ml' ? 50 : m > 50 || (richtung > 0 && m === 50) ? 25 : 5;
  return Math.max(0, m + richtung * schritt);
}

/** Mengen an das Ziel anpassen. null = mit diesen Zutaten nicht erreichbar */
export function anZielAnpassen(k: Kontext, zutaten: readonly Zutat[], shake: boolean, teil = shake ? 0.15 : 0.3): Zutat[] | null {
  const ziel = k.P.kcal * teil;
  let beste: { z: Zutat[]; d: number } | null = null;
  for (let x = 0.2; x <= 5; x += 0.05) {
    const z = scale(k.F, zutaten, x);
    const d = Math.abs(sum(k.F, z).k - ziel);
    if (z.reduce((a, i) => a + i[1], 0) <= (shake ? 620 : 900) && (!beste || d < beste.d)) beste = { z, d };
  }
  return beste && beste.d <= ziel * 0.25 ? beste.z : null;
}

/** Kurzes Urteil zur Portion. nurSnack: ein Gericht, das nur als Snack gedacht ist */
export function passung(kcal: number, tagesKcal: number, shake: boolean, nurSnack = false): string {
  const [a, b] = shake || nurSnack ? [0.1, 0.27] : [0.22, 0.36];
  if (kcal < tagesKcal * a) return 'Da passt noch etwas dazu.';
  if (kcal > tagesKcal * b) return 'Das ist mehr, als für dich geplant ist.';
  return nurSnack || (shake && kcal < tagesKcal * 0.17) ? 'Gut als Snack.' : 'Gut als Mahlzeit.';
}

/** „Mein Teller“, „Mein Teller 2“ … */
export function freierName(eigene: readonly Vorschlag[], shake: boolean): string {
  const basis = shake ? 'Mein Shake' : 'Mein Teller';
  let n = basis;
  for (let i = 2; eigene.some((b) => b.t.n === n); i++) n = `${basis} ${i}`;
  return n;
}

export const nameVergeben = (eigene: readonly Vorschlag[], name: string): boolean =>
  [...eigene.map((b) => b.t), ...GERICHTE, ...SHAKES].some((t) => t.n.toLowerCase() === name.toLowerCase());

/** Vorschlag für ein geändertes Rezept: „<Original> (meins)“, höchstens 40 Zeichen und noch frei */
export function meinName(eigene: readonly Vorschlag[], original: string): string {
  const stamm = original.replace(/ \(meins\)( \d+)?$/, '');
  for (let i = 1; ; i++) {
    const ende = i === 1 ? ' (meins)' : ` (meins) ${i}`;
    let kopf = stamm.slice(0, 40 - ende.length);
    // Zu lange Namen am Wortende kürzen, nicht mitten im Wort
    if (kopf.length < stamm.length && stamm[kopf.length] !== ' ') kopf = kopf.replace(/\s+\S*$/, '');
    // Nach dem Kürzen kein hängendes Bindewort
    if (kopf.length < stamm.length) kopf = kopf.trimEnd().replace(/(\s+(und|mit|auf|in|&))+$/, '');
    const name = kopf.trimEnd() + ende;
    if (!nameVergeben(eigene, name)) return name;
  }
}

/**
 * Ein Gericht oder Shake mit eigenen Zutaten. mine 1 = selbst gemischt, mine 2 = aus einem Rezept
 * geändert: dann bleibt dessen Anleitung dabei.
 */
export function geaendertesRezept(F: Lebensmittelliste, name: string, original: Vorschlag, zutaten: readonly Zutat[]): Vorschlag {
  const z = zutaten.map(([i, m]): Zutat => [i, m]);
  const { t, type } = original;
  const slots = t.s ?? (type === 'shake' ? ['sn', 'fr'] : ['mi', 'ab', 'fr']);
  return {
    t: { n: name, z, s: slots, b: t.b ?? 't', r: t.r, how: t.how ?? '', mine: t.mine === 1 ? 1 : 2 },
    z,
    s: sum(F, z),
    type,
  };
}

/** Kurze Zeile: Was ist gegenüber dem Original anders? */
export function unterschied(F: Lebensmittelliste, original: readonly Zutat[], neu: readonly Zutat[]): string {
  const ohne = original.filter(([i]) => !neu.some((a) => a[0] === i)).map(([i]) => kurz(F, i));
  const dazu = neu.filter(([i]) => !original.some((a) => a[0] === i)).map(([i]) => kurz(F, i));
  const mengen = neu.some(([i, m]) => original.some((a) => a[0] === i && a[1] !== m));
  if (!ohne.length && !dazu.length && !mengen) return 'Noch wie im Original.';
  const d = Math.round((sum(F, neu).k - sum(F, original).k) / 5) * 5;
  const kcal = d ? `${Math.abs(d)} kcal ${d < 0 ? 'weniger' : 'mehr'} als im Original.` : 'Etwa gleich viele Kalorien wie im Original.';
  return [kcal, ohne.length ? `Ohne: ${ohne.join(', ')}.` : '', dazu.length ? `Neu: ${dazu.join(', ')}.` : ''].filter(Boolean).join(' ');
}

/** Welche Zutaten nicht zu den Angaben passen, in kurzen Worten */
export function warumNicht(F: Lebensmittelliste, u: Nutzer, zutaten: readonly Zutat[]): string[] {
  const gruende = zutaten
    .map((a) => a[0])
    .filter((i) => !okFood(F, u, i))
    .flatMap((i) => {
      const allergien = u.no.filter((n) => ALLERGIEN[n]?.some((x) => F[i]?.a.includes(x)));
      return allergien.length ? allergien.map((n) => `enthält ${n}`) : [`enthält ${F[i] ? kurz(F, i) : i}`];
    });
  return [...new Set(gruende)];
}

export function eigenesRezept(F: Lebensmittelliste, name: string, zutaten: readonly Zutat[], shake: boolean): Vorschlag {
  const z = zutaten.map(([i, m]): Zutat => [i, m]);
  return {
    t: { n: name, z, s: shake ? ['sn', 'fr'] : ['mi', 'ab', 'fr'], b: 't', r: '', how: '', mine: 1 },
    z,
    s: sum(F, z),
    type: shake ? 'shake' : 'meal',
  };
}
