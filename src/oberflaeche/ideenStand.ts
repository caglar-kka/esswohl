// Was bei „Vorschläge“ und „Einkauf“ gerade ausgewählt ist. Wird nicht gespeichert.
import type { Slot } from '../typen';
import { ansicht, go, merk } from './steuerung';

export const ideen = {
  size: 'sn' as 'sn' | 'fr',
  mk: 'shake' as 'shake' | 'teller',
  slot: 'mi' as Slot,
  flt: '',
  more: 0,
  /** Zutaten, die fehlen dürfen, und Minuten beim Kochen */
  mf: 9,
  mz: 0,
  cat: '',
  tray: false,
  /** gewählter Tag im Wochenplan */
  wd: 0,
  /** Mahlzeit, für die im Plus-Fenster „Was kann ich kochen?“ gewählt wurde */
  slotVonPlus: null as Slot | null,
};

/** Welche Mahlzeit ein Shake aus der Shake-Liste gerade wäre */
export function shSlot(): Slot {
  const h = new Date().getHours();
  return ideen.size === 'sn' ? 'sn' : h < 11 ? 'fr' : h < 16 ? 'mi' : 'ab';
}

export function zuIdeen(tab: string, anders: Partial<typeof ideen> = {}): void {
  merk();
  ansicht.tab = tab;
  if (tab === 'mix') ansicht.mixStep = 'sammeln';
  Object.assign(ideen, { flt: '', more: 0 }, anders);
  go('ideen', true);
}
