// Suche im Ess-Wissen
import { fold } from './suche';

/** Endungen weg, damit „Proteine“ auch „Protein“ findet */
export function suchForm(eingabe: string): string {
  const f = fold(eingabe.trim());
  return f.length > 5 ? f.replace(/(en|e|n|s)$/, '') : f;
}

/** form kommt aus suchForm; Auszeichnungen im Text werden nicht mitgesucht */
export const passtZurSuche = (text: string, form: string): boolean => fold(text.replace(/<[^>]+>/g, '')).includes(form);
