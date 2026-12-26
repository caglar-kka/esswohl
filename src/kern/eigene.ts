// Selbst angelegte Lebensmittel löschen
import type { Zustand } from '../zustand';
import type { Zuruecknahme } from './tagebuch';

/**
 * Wird das Lebensmittel noch irgendwo verwendet (Tagebuch, Rezept, Einkauf …), bleibt es unsichtbar erhalten:
 * sonst würden diese Einträge beim nächsten Laden als ungültig verworfen.
 */
export function loescheEigenes(z: Zustand, id: string): Zuruecknahme | null {
  const alt = z.eigene[id];
  if (!alt) return null;
  const verwendet = JSON.stringify({ ...z, eigene: undefined }).includes(`"${id}"`);
  if (verwendet) z.eigene[id] = { ...alt, weg: 1 };
  else delete z.eigene[id];
  return (z) => void (z.eigene[id] = alt);
}
