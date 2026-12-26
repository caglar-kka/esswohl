// Gültiges Tagesziel und Wiegen
import type { Gewicht } from '../typen';
import type { Zustand } from '../zustand';
import { plan, streng, type Plan } from './bedarf';
import { iso, tagNummer } from './datum';
import type { Zuruecknahme } from './tagebuch';
import { wochenTag } from './woche';
import { de } from './zahlen';

/** Nach dem Wiegen bleibt das Ziel der laufenden Woche bestehen (week.fest). Sonst gilt die Rechnung von jetzt. */
export function gueltigerPlan(z: Zustand, heute: Date): Plan {
  const neu = plan(z.u);
  const fest = z.week?.fest;
  if (!fest || wochenTag(z.week, heute) > 6 || fest.ziel !== neu.ziel || streng(z.u)) return neu;
  return { ...neu, kcal: fest.kcal, p: fest.p, f: fest.f, c: fest.c, water: fest.water };
}

/** Großer Sprung ist meist ein Tippfehler: mehr als 3 kg, dazu 1 kg je vergangene Woche */
export function grosserSprung(letzte: Gewicht | undefined, kg: number, heute: Date): boolean {
  if (!letzte) return false;
  return Math.abs(kg - letzte.kg) > 3 + (tagNummer(iso(heute)) - tagNummer(letzte.d)) / 7;
}

export interface Gewogen {
  meldung: string;
  rueckgaengig: Zuruecknahme;
}

export function wiege(z: Zustand, kg: number, heute: Date): Gewogen {
  const d = iso(heute);
  const alt = { w: z.w, kg: z.u.kg, st: z.st && { ...z.st }, fest: z.week?.fest };
  const vorher = gueltigerPlan(z, heute);
  z.w = [...z.w.filter((x) => x.d !== d), { d, kg }];
  z.u.kg = kg;
  if (z.st?.d === d) z.st = { ...z.st, kg };
  const neu = plan(z.u);
  const behalten = !!z.week && neu.ziel === vorher.ziel && wochenTag(z.week, heute) <= 6 && !streng(z.u);
  if (z.week) {
    const { kcal, p, f, c, water, ziel } = vorher;
    if (behalten) z.week = { ...z.week, fest: { kcal, p, f, c, water, ziel } };
    else delete z.week.fest;
  }
  let meldung = 'Gewicht gespeichert';
  if (/Wunschgewicht erreicht/.test(neu.grund) && vorher.ziel !== 'halt')
    meldung = `Wunschgewicht erreicht! Ab heute rechnet die App mit ${de(neu.kcal)} kcal am Tag.`;
  else if (behalten && neu.kcal !== vorher.kcal) meldung = `Gespeichert. Ab der nächsten Woche: ${de(neu.kcal)} kcal am Tag`;
  return {
    meldung,
    rueckgaengig: (z) => {
      z.w = alt.w;
      z.u.kg = alt.kg;
      z.st = alt.st;
      if (z.week) {
        if (alt.fest) z.week.fest = alt.fest;
        else delete z.week.fest;
      }
    },
  };
}
