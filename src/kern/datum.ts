/** JJJJ-MM-TT in Ortszeit */
export const iso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function tagPlus(heute: Date, tage: number): Date {
  const d = new Date(heute);
  d.setDate(d.getDate() + tage);
  return d;
}

/** Fortlaufende Tagesnummer, unabhängig von der Sommerzeit */
export function tagNummer(datum: string): number {
  const [y = 0, m = 1, d = 1] = datum.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
}
