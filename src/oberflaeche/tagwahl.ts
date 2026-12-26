// Der angezeigte Tag und was für ihn gilt
import { streng } from '../kern/bedarf';
import { bonus } from '../kern/bewegung';
import { iso, tagPlus } from '../kern/datum';
import { naechsterSlot, tagesSumme } from '../kern/tagebuch';
import { stundeVon } from '../kern/trinken';
import type { Plan } from '../kern/bedarf';
import type { Lebensmittelliste, Slot } from '../typen';
import { stand } from '../zustand';
import { ansicht, kontext } from './steuerung';

export const datum = (abstand: number = ansicht.day): Date => tagPlus(new Date(), abstand);
export const schluessel = (abstand: number = ansicht.day): string => iso(datum(abstand));
export const tagesText = (d: Date, angaben: Intl.DateTimeFormatOptions): string => d.toLocaleDateString('de-DE', angaben);

/** Wird für einen früheren Tag eingetragen, steht das überall dabei */
export const fuer = (): string =>
  !ansicht.day ? '' : ansicht.day === -1 ? ' für gestern' : ` für den ${tagesText(datum(), { day: 'numeric', month: 'long' })}`;

export const plan = (): Plan => kontext().P;
export const essen = (): Lebensmittelliste => kontext().F;
export const frei = (): boolean => streng(stand.daten.u);
export const summe = (tag: string = schluessel()) => tagesSumme(stand.daten.log, tag);
export const budget = (tag: string = schluessel()): number => plan().kcal + bonus(stand.daten.act[tag] ?? [], stand.daten.count);
export const vorgeschlagenerSlot = (): Slot =>
  naechsterSlot(stand.daten.log, schluessel(), stundeVon(new Date()), !ansicht.day);
