// Tagesbedarf, Ziel, Tempo, Untergrenzen, BMI und Trinkmenge
import { DIABETES_SICHTBAR } from '../app';
import { ALLTAG } from '../inhalte/regeln';
import type { Nutzer, Ziel } from '../typen';
import { clamp, k5, r0 } from './zahlen';

export interface Koerper {
  h: number;
  bmi: number;
  lo: number;
  hi: number;
  ruhe: number;
  umsatz: number;
}

export interface Tempo {
  diff: number;
  lo: number;
  hi: number;
  std: number;
  rate: number;
  perWeek: number;
  weeks: number;
  kcal: number;
}

export interface Plan extends Koerper {
  kcal: number;
  p: number;
  f: number;
  c: number;
  ziel: Ziel;
  grund: string;
  pace: Tempo | null;
  /** Gläser am Tag */
  water: number;
}

export function body(u: Nutzer): Koerper {
  const cm = u.cm ?? 0;
  const kg = u.kg ?? 0;
  const h = cm / 100;
  const bmi = kg / h / h;
  const ruhe = 10 * kg + 6.25 * cm - 5 * (u.age ?? 0) + (u.sex === 'm' ? 5 : u.sex === 'w' ? -161 : -78);
  return {
    h,
    bmi,
    lo: Math.ceil(18.5 * h * h),
    hi: Math.floor(24.9 * h * h),
    ruhe,
    umsatz: ruhe * ALLTAG[u.pal ?? 0]![0],
  };
}

/** Ohne eigene Zielrechnung: Krankheit, Schwangerschaft, Typ 1, Insulin oder bestimmte Tabletten */
export function streng(u: Nutzer, diabetesSichtbar: boolean = DIABETES_SICHTBAR): boolean {
  if (u.care.length > 0) return true;
  if (!u.dia) return false;
  return !diabetesSichtbar || !(u.dia === 't2' && u.med === 'nein');
}

/** Untergrenze beim Abnehmen (NHLBI: Frauen ab 1200, Männer ab 1500 kcal am Tag) */
export const untergrenze = (u: Nutzer): number => (u.sex === 'm' ? 1500 : u.sex === 'w' ? 1200 : 1350);

const ABKLAEREN = 'Bitte lass das ärztlich abklären.';

const ERREICHT = 'Du hast dein Wunschgewicht erreicht. Jetzt rechnet die App „Gewicht halten“.';

const AB65 = 'Ab 65 ist Abnehmen nicht immer gut, weil Muskeln verloren gehen können.';

/** Bei Diabetes und ab 65 endet das Abnehmen bei BMI 25, sonst am unteren Rand des Normalbereichs */
const abGrenze = (u: Nutzer, b: Koerper): number => (u.dia || (u.age ?? 0) >= 65 ? Math.ceil(25 * b.h * b.h) : b.lo);

/** Das Wunschgewicht, mit dem gerechnet wird. Ein älteres, zu niedriges Ziel ab 65 wird auf BMI 25 angehoben. */
export function zielGewicht(u: Nutzer): number | null {
  if (!u.target || u.goal !== 'ab' || u.dia || (u.age ?? 0) < 65) return u.target;
  return Math.max(u.target, abGrenze(u, body(u)));
}

/** Gerechnetes Ziel mit Begründung */
export function goalOf(u: Nutzer): [Ziel, string] {
  const b = body(u);
  const kg = u.kg ?? 0;
  const age = u.age ?? 0;
  if (streng(u))
    return ['halt', 'Für dich rechnet die App keine Ziele aus. Bitte sprich mit deiner Ärztin oder deinem Arzt, was für dich gut ist.'];
  if (u.goal === 'halt')
    return [
      'halt',
      b.bmi < 18.5
        ? 'Dein Gewicht liegt unter dem Normalbereich. Bitte lass das ärztlich abklären. Vielleicht passt „Zunehmen“ besser zu dir.'
        : '',
    ];
  if (u.dia && u.goal === 'zu')
    return [
      'halt',
      'Zunehmen bei Diabetes sollte ärztlich begleitet werden. Vor allem, wenn du vorher ungewollt abgenommen hast. Darum rechnet die App hier „Gewicht halten“.',
    ];
  // Unterwegs zu einem erlaubten Wunschgewicht nicht kurz vor dem Ziel abbrechen
  const grenze = abGrenze(u, b);
  const unterwegs = (u.target ?? 0) >= grenze && kg > (u.target ?? 0);
  if (u.goal === 'ab' && b.bmi < 18.5)
    return ['halt', `Dein Gewicht liegt schon unter dem Normalbereich. Darum rechnet die App kein Abnehmen. ${ABKLAEREN}`];
  if (u.target && (u.goal === 'ab' ? u.target >= grenze && kg <= u.target : kg >= u.target)) return ['halt', ERREICHT];
  const vorsicht = !!u.dia || age >= 65;
  if (vorsicht && u.goal === 'ab' && (b.bmi < 25 || (u.dia && age >= 65) || (!unterwegs && kg - 1 < grenze))) {
    // Ohne Diabetes kommt man nur ab 65 hierher
    if (!u.dia) return ['halt', `${AB65} Darum rechnet die App „Gewicht halten“. Bitte besprich dein Gewicht in deiner Praxis.`];
    return [
      'halt',
      age >= 65
        ? 'Ab 65 ist Abnehmen bei Diabetes nicht immer gut, weil Muskeln verloren gehen können. Bitte besprich das zuerst mit deiner Praxis.'
        : 'Dein Gewicht liegt im Normalbereich oder knapp darüber. Ob Abnehmen bei Diabetes trotzdem sinnvoll ist, besprich bitte mit deiner Praxis.',
    ];
  }
  if (u.goal === 'ab' && kg - 1 < b.lo && !unterwegs)
    return ['halt', 'Du bist schon am unteren Rand des Normalbereichs. Darum rechnet die App kein Abnehmen.'];
  if (u.goal === 'ab' && b.umsatz - untergrenze(u) < 100)
    return [
      'halt',
      'Dein Körper verbraucht nur wenig Energie. Noch weniger zu essen wäre nicht gesund. Mehr Bewegung hilft hier besser.',
    ];
  if (u.goal === 'zu' && b.bmi >= 30)
    return ['halt', 'Dein Gewicht liegt deutlich über dem Normalbereich. Darum rechnet die App kein Zunehmen.'];
  if (u.goal === 'zu' && b.bmi >= 25)
    return ['zu', 'Du liegst schon über dem Normalbereich. Für mehr Muskeln reicht oft Krafttraining mit genug Eiweiß.'];
  if (u.goal === 'zu' && b.bmi < 18.5) return ['zu', `Dein Gewicht liegt unter dem Normalbereich. ${ABKLAEREN}`];
  if (u.goal === 'ab' && age >= 65)
    return ['ab', `${AB65} Bitte besprich dein Gewicht in deiner Praxis. Die App rechnet das Abnehmen höchstens bis BMI 25.`];
  return [u.goal || 'halt', ''];
}

/** Erlaubter Bereich für das Wunschgewicht */
export function bounds(u: Nutzer): [number, number] {
  const b = body(u);
  const kg = u.kg ?? 0;
  return u.goal === 'ab'
    ? [abGrenze(u, b), Math.ceil(kg) - 1]
    : [Math.floor(kg) + 1, Math.max(b.hi, Math.ceil(kg + 5))];
}

/** Wunschgewicht in den erlaubten Bereich holen, sonst ein Vorschlag */
export function wunschgewicht(u: Nutzer): number {
  const [a, z] = bounds(u);
  if (u.target && u.target >= a && u.target <= z) return u.target;
  const kg = u.kg ?? 0;
  return clamp(r0(u.goal === 'ab' ? kg * 0.93 : kg + 3), a, z);
}

/** 1 kg entspricht grob 7000 kcal, also kg pro Woche * 1000 = kcal pro Tag */
export function pace(u: Nutzer): Tempo | null {
  const b = body(u);
  const [g] = goalOf(u);
  const ziel = zielGewicht(u);
  if (g === 'halt' || !ziel) return null;
  const diff = Math.abs((u.kg ?? 0) - ziel);
  const cap =
    g === 'zu'
      ? 0.5
      : Math.min(b.bmi >= 25 && (u.age ?? 0) < 65 && !u.dia ? 0.9 : 0.5, (b.umsatz - untergrenze(u)) / 1000);
  const hi = Math.max(0.1, Math.floor(cap * 10 + 1e-6) / 10);
  const lo = Math.min(g === 'zu' ? 0.2 : 0.3, hi);
  const std = Math.min(g === 'zu' ? 0.3 : 0.5, hi);
  const rate = clamp(u.rate || std, lo, hi);
  return { diff, lo, hi, std, rate, perWeek: rate, weeks: Math.ceil(diff / rate - 1e-6), kcal: rate * 1000 };
}

/** DGE: Gesamtwasser je kg nach Alter, davon Anteil aus Getränken. Ergebnis in Gläsern zu 250 ml. */
export function water(u: Nutzer): number {
  const age = u.age ?? 0;
  const [a, s] =
    age < 25 ? [35, 1470 / 2700] : age < 51 ? [35, 1410 / 2600] : age < 65 ? [30, 1230 / 2250] : [30, 1310 / 2250];
  const b = body(u);
  const kg = (u.kg ?? 0) / b.h / b.h > 25 ? 22 * b.h * b.h : (u.kg ?? 0);
  return clamp(r0((a * s * kg) / 250), 6, 8);
}

export function plan(u: Nutzer): Plan {
  const b = body(u);
  let [ziel, grund] = goalOf(u);
  const pc = pace(u);
  const kg = u.kg ?? 0;
  if (pc && (ziel === 'ab' ? kg <= zielGewicht(u)! : kg >= zielGewicht(u)!)) {
    ziel = 'halt';
    grund = ERREICHT;
  }
  const kcal = r0((b.umsatz + (ziel === 'halt' || !pc ? 0 : ziel === 'ab' ? -pc.kcal : pc.kcal)) / 10) * 10;
  const ref = b.bmi > 25 ? 22 * b.h * b.h : kg;
  // DGE: 0,8 g je kg, ab 65 1,0 g. Beim Abnehmen mindestens 1,2 g, damit es bei schnellem Tempo nicht sinkt;
  // nie über 2 g (eigene Setzung)
  const p = Math.min(2 * ref, Math.max(ref * (ziel === 'ab' ? 1.2 : (u.age ?? 0) >= 65 ? 1 : 0.8), (kcal * 0.2) / 4));
  // Diabetes: moderat weniger Kohlenhydrate, höchstens 40 % der Energie
  const f = (kcal * (u.dia ? 0.4 : 0.3)) / 9;
  return { ...b, kcal, p, f, c: (kcal - p * 4 - f * 9) / 4, ziel, grund, pace: ziel === 'halt' ? null : pc, water: water(u) };
}

/** Eigene Vorgabe der App für Kohlenhydrate je Essen: Snack bis 25–35 g, Mahlzeit bis 60–80 g */
export const khMax = (kcal: number, snack: boolean): number =>
  k5(snack ? clamp(kcal * 0.0125, 25, 35) : clamp(kcal * 0.03, 60, 80));

/** Weniger als die Hälfte der Energie aus Kohlenhydraten und unter der Grenze je Essen. Nur mit Diabetes. */
export const khOk = (u: Nutzer, kcal: number, s: { k: number; c: number }, ziel: number): boolean =>
  !u.dia || (s.c * 4 <= s.k * 0.46 && s.c <= khMax(kcal, ziel < kcal * 0.2));
