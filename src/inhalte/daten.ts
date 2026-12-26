// Die mitgelieferten Daten mit ihren Typen. Unveränderlich; eigene Lebensmittel stehen im Zustand.
import type { Lebensmittelliste, Rezept, Slot } from '../typen';
import lebensmittel from './lebensmittel.json';
import gerichte from './gerichte.json';
import shakes from './shakes.json';
import stueck from './stueck.json';

export const LEBENSMITTEL = lebensmittel as unknown as Lebensmittelliste;
export const GERICHTE = gerichte as unknown as readonly Rezept[];
export const SHAKES = shakes as unknown as readonly Rezept[];
/** [Gramm je Stück, 1 = nur ganze oder halbe Stücke, Einzahl, Mehrzahl] */
export const STUECK = stueck as unknown as Record<string, [number, number, string, string]>;
/** Gerichte, die nicht nur zum Frühstück passen */
export const HAUPTGERICHTE: readonly Rezept[] = GERICHTE.filter((m) => m.s?.join() !== 'fr');
export const SLOTS: readonly (readonly [Slot, string, number])[] = [
  ['fr', 'Frühstück', 0.25],
  ['mi', 'Mittagessen', 0.3],
  ['sn', 'Shake oder Snack', 0.15],
  ['ab', 'Abendessen', 0.3],
];
export const slotName = (s: Slot): string => SLOTS.find((a) => a[0] === s)![1];
export const slotAnteil = (s: Slot): number => SLOTS.find((a) => a[0] === s)![2];
