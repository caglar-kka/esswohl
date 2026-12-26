export const r0 = Math.round;
export const k5 = (x: number): number => Math.round(x / 5) * 5;
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
export const de = (x: number, stellen = 0): string =>
  Number(x).toLocaleString('de-DE', { maximumFractionDigits: stellen, minimumFractionDigits: stellen });

/** Liest eine deutsche Zahl. Punkt mit genau drei Ziffern dahinter ist ein Tausenderpunkt (8.500 Schritte). */
export function num(wert: string | number): number {
  let s = String(wert).trim();
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replaceAll('.', '');
  s = s.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}
