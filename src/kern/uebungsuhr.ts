// Ablauf „Alle 5 Übungen“: zweimal hintereinander, 40 Sekunden üben, 20 Sekunden Pause
export const RUNDE = 10;
const UEBEN = 40;
const PAUSE = 20;

export interface Uhr {
  /** Nummer der Übung, 0 bis 9 */
  i: number;
  /** wirklich geschaffte Übungen */
  n: number;
  /** Sekunden übrig */
  s: number;
  pause: boolean;
  uebersprungen: boolean;
}

export const neueUhr = (): Uhr => ({ i: 0, n: 0, s: UEBEN, pause: false, uebersprungen: false });

/** Eine Sekunde weiter. null = alle Übungen vorbei; die Zahl der geschafften steht dann in fertig. */
export function tick(u: Uhr): { uhr: Uhr | null; fertig: number } {
  if (u.s > 1) return { uhr: { ...u, s: u.s - 1 }, fertig: u.n };
  if (u.pause) return { uhr: { ...u, pause: false, i: u.i + 1, s: UEBEN }, fertig: u.n };
  const n = u.n + (u.uebersprungen ? 0 : 1);
  if (u.i >= RUNDE - 1) return { uhr: null, fertig: n };
  return { uhr: { ...u, n, pause: true, uebersprungen: false, s: PAUSE }, fertig: n };
}

/** „Überspringen“: die Übung zählt nicht, eine Pause wird nur beendet */
export const ueberspringe = (u: Uhr) => tick({ ...u, s: 1, uebersprungen: u.uebersprungen || !u.pause });
