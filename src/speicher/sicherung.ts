// Sicherung als JSON-Datei
import type { Zustand } from '../zustand';
import { BILDDATEN, pruefeZustand, UngueltigeDaten } from './pruefen';

export const SICHERUNG_VERSION = 1;
export const MAX_BYTES = 50 * 1024 * 1024;

export interface Sicherung {
  daten: Zustand;
  fotos: Record<string, string>;
  erstellt: string;
}

export const erstelleSicherung = (daten: Zustand, fotos: Record<string, string>, jetzt: Date): string =>
  JSON.stringify({
    app: 'esswohl',
    sicherung: SICHERUNG_VERSION,
    erstellt: jetzt.toISOString(),
    zustand: daten,
    fotos,
  });

const KEINE = 'Das ist keine Sicherung dieser App. Nichts wurde geändert.';
const KAPUTT = 'Die Sicherung ist beschädigt. Nichts wurde geändert.';

/** Streng geprüft. Wirft UngueltigeDaten mit einem Text für den Nutzer. */
export function leseSicherung(text: string): Sicherung {
  if (text.length > MAX_BYTES) throw new UngueltigeDaten('Die Datei ist zu groß. Nichts wurde geändert.');
  let r: Record<string, unknown>;
  try {
    r = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new UngueltigeDaten(KEINE);
  }
  if (!r || r.app !== 'esswohl' || typeof r.sicherung !== 'number') throw new UngueltigeDaten(KEINE);
  if (r.sicherung > SICHERUNG_VERSION)
    throw new UngueltigeDaten('Die Sicherung stammt von einer neueren Fassung der App. Nichts wurde geändert.');
  try {
    const { daten } = pruefeZustand(r.zustand, true);
    const fotos: Record<string, string> = {};
    for (const [name, bild] of Object.entries((r.fotos ?? {}) as Record<string, unknown>)) {
      if (name === '__proto__' || typeof bild !== 'string' || !BILDDATEN.test(bild)) throw new UngueltigeDaten('Foto');
      fotos[name] = bild;
    }
    return { daten, fotos, erstellt: typeof r.erstellt === 'string' ? r.erstellt.slice(0, 10) : '' };
  } catch {
    throw new UngueltigeDaten(KAPUTT);
  }
}
