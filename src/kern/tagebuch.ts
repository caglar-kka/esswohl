// Tagebuch: Summen, Vorschlag zur Uhrzeit, Änderungen mit Rückgängig
import { SLOTS } from '../inhalte/daten';
import type { Eintrag, Naehrwerte, Slot, Zutat } from '../typen';
import type { Zustand } from '../zustand';
import { iso } from './datum';
import { neueId } from './kennung';

type Tagebuch = Zustand['log'];

/** Macht eine Änderung wieder rückgängig */
export type Zuruecknahme = (z: Zustand) => void;

export const eintraege = (log: Tagebuch, tag: string, slot: Slot): readonly Eintrag[] => log[tag]?.[slot] ?? [];

const liste = (z: Zustand, tag: string, slot: Slot): Eintrag[] => ((z.log[tag] ??= {})[slot] ??= []);

export function tagesSumme(log: Tagebuch, tag: string): Naehrwerte {
  const s = { k: 0, p: 0, f: 0, c: 0 };
  for (const [slot] of SLOTS) {
    for (const e of eintraege(log, tag, slot)) for (const q of ['k', 'p', 'f', 'c'] as const) s[q] += e[q];
  }
  return s;
}

export const hatEintraege = (log: Tagebuch, tag: string): boolean =>
  SLOTS.some(([slot]) => eintraege(log, tag, slot).length > 0);

/** An so vielen Tagen wurde etwas gegessen eingetragen */
export const tageMitEintraegen = (log: Tagebuch): number => Object.keys(log).filter((tag) => hatEintraege(log, tag)).length;

/** Vorgeschlagen wird, was zur Uhrzeit passt; ist das schon gegessen, das Nächste am Tag */
export function naechsterSlot(log: Tagebuch, tag: string, stunde: number, istHeute: boolean): Slot {
  const i = !istHeute || stunde < 10.5 ? 0 : stunde < 14.5 ? 1 : stunde < 17 ? 2 : 3;
  return SLOTS.slice(i).find(([slot]) => !eintraege(log, tag, slot).length)?.[0] ?? 'sn';
}

/** Zuletzt Gegessenes, gleiche Mahlzeit zuerst, jedes nur einmal */
export function zuletzt(log: Tagebuch, slot: Slot | null, passt: (z: Zutat[]) => boolean): Eintrag[] {
  const alle = Object.keys(log)
    .sort()
    .reverse()
    .flatMap((tag) => SLOTS.flatMap(([s]) => eintraege(log, tag, s).map((e): [Eintrag, Slot] => [e, s])));
  const gesehen = new Set<string>();
  return alle
    .sort((a, b) => Number(b[1] === slot) - Number(a[1] === slot))
    .map((a) => a[0])
    .filter((e) => passt(e.z) && !gesehen.has(e.n) && Boolean(gesehen.add(e.n)))
    .slice(0, 4);
}

export const kopie = (e: Eintrag): Eintrag => ({ ...e, id: neueId(), z: e.z.map((a): Zutat => [a[0], a[1]]) });

export function fuegeEin(z: Zustand, tag: string, slot: Slot, neu: readonly Eintrag[]): Zuruecknahme {
  liste(z, tag, slot).push(...neu);
  const ids = new Set(neu.map((e) => e.id));
  return (z) => {
    const l = liste(z, tag, slot);
    for (let i = l.length - 1; i >= 0; i--) if (ids.has(l[i]!.id)) l.splice(i, 1);
  };
}

/** Rückgängig stellt den Eintrag wieder an dieselbe Stelle */
export function entferne(z: Zustand, tag: string, slot: Slot, id: string): Zuruecknahme | null {
  const l = liste(z, tag, slot);
  const i = l.findIndex((e) => e.id === id);
  if (i < 0) return null;
  const [weg] = l.splice(i, 1);
  return (z) => void liste(z, tag, slot).splice(i, 0, weg!);
}

/** Eintrag durch eine neue Fassung ersetzen, auch in einer anderen Mahlzeit. Die Kennung bleibt. */
export function ersetze(z: Zustand, tag: string, slot: Slot, neu: Eintrag, nach: Slot = slot): Zuruecknahme | null {
  const zurueck = entferne(z, tag, slot, neu.id);
  if (!zurueck) return null;
  if (nach === slot) {
    // An derselben Stelle wieder einsetzen
    const l = liste(z, tag, slot);
    zurueck(z);
    const i = l.findIndex((e) => e.id === neu.id);
    const alt = l[i]!;
    l[i] = neu;
    return (z) => {
      const l = liste(z, tag, slot);
      const j = l.findIndex((e) => e.id === alt.id);
      if (j >= 0) l[j] = alt;
    };
  }
  const raus = fuegeEin(z, tag, nach, [neu]);
  return (z) => {
    raus(z);
    zurueck(z);
  };
}

/**
 * Angetippte Zutaten gelten nur am Tag der letzten Änderung. Ältere Stände ohne Tag behalten sie einmal.
 * null = nichts zu tun
 */
export function mischungNeu(z: Zustand, heute: string): Pick<Zustand, 'mix' | 'mixTag'> | null {
  if (z.mixTag === heute || !(z.mix.shake.length + z.mix.teller.length)) return null;
  return { mix: z.mixTag ? { shake: [], teller: [] } : z.mix, mixTag: heute };
}

/** Merkt sich den Tag und meldet einmal, wenn ein neuer begonnen hat */
export class Tagwaechter {
  private tag: string;
  constructor(private readonly jetzt: () => Date = () => new Date()) {
    this.tag = iso(jetzt());
  }
  /** blockiert: App unsichtbar oder Fenster offen, dann später noch einmal prüfen */
  neuerTag(blockiert = false): boolean {
    const t = iso(this.jetzt());
    if (t === this.tag || blockiert) return false;
    this.tag = t;
    return true;
  }
}
