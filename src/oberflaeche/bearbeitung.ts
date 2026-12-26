// „Rezept ändern“: die laufende Bearbeitung. Getrennt von der eigenen Mischung und nicht gespeichert.
import type { Slot, Vorschlag, Zutat } from '../typen';

export interface Bearbeitung {
  original: Vorschlag;
  z: Zutat[];
  /** Zutaten, die beim Öffnen wegfielen, weil sie nicht zu den Angaben passen */
  entfernt: string[];
  slot: Slot;
  schritt: 'mengen' | 'sammeln';
  /** Die Zutaten beim Öffnen, für „Zurück zum Original“ */
  start: Zutat[];
  /** Aus einem zukünftigen Tag im Wochenplan geöffnet: heute gibt es nichts einzutragen */
  geplant: boolean;
}

export const bearbeitung: { akt: Bearbeitung | null } = { akt: null };

export const geaendert = (b: Bearbeitung): boolean => JSON.stringify(b.z) !== JSON.stringify(b.start);
