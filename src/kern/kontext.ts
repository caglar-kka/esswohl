import { LEBENSMITTEL } from '../inhalte/daten';
import type { Lebensmittelliste, Nutzer, Vorschlag } from '../typen';
import { plan as planFuer, type Plan } from './bedarf';

/**
 * Alles, was Vorschläge brauchen: Lebensmittel, Nutzer und gültiger Plan.
 * Ein Kontext gilt für genau diesen Stand; nach geänderten Angaben einen neuen erstellen.
 */
export interface Kontext {
  F: Lebensmittelliste;
  u: Nutzer;
  P: Plan;
  /** Zwischenspeicher für Vorschläge */
  merker: Map<string, Vorschlag[]>;
}

export function erstelleKontext(u: Nutzer, eigene: Lebensmittelliste = {}, plan: Plan = planFuer(u)): Kontext {
  return { F: { ...LEBENSMITTEL, ...eigene }, u: structuredClone(u), P: plan, merker: new Map() };
}
