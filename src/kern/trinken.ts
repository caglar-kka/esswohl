// Zeiten für die Trink-Erinnerung, als Stunden mit Nachkommateil (8,25 = 8:15 Uhr)
export interface Erinnerungszeiten {
  a: number;
  b: number;
}

export const trinkZeiten = ({ a, b }: Erinnerungszeiten, glaeser: number): number[] =>
  Array.from({ length: glaeser }, (_, i) => Math.round((a + (i * (b - a)) / (glaeser - 1)) * 4) / 4);

export const uhr = (h: number): string => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')} Uhr`;

export const stundeVon = (d: Date): number => d.getHours() + d.getMinutes() / 60;

/** Wie viele Gläser bis jetzt dran wären, falls erinnert werden soll. Sonst null. */
export function faellig(zeiten: Erinnerungszeiten, glaeser: number, getrunken: number, stunde: number): number | null {
  const dran = trinkZeiten(zeiten, glaeser).filter((t) => t <= stunde).length;
  return stunde <= zeiten.b + 0.5 && getrunken < dran ? dran : null;
}
