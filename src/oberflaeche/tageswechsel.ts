// Über Mitternacht offen gelassen: beim nächsten Blick oder Klick auf den neuen Tag wechseln
import { Tagwaechter } from '../kern/tagebuch';
import { frischeZutaten } from './dienste';
import { ansicht, fenster, toast, zeichne, type Modul } from './steuerung';

const waechter = new Tagwaechter();

function pruefe(): boolean {
  if (!waechter.neuerTag(document.hidden || fenster().open)) return false;
  ansicht.day = 0;
  ansicht.pick = 0;
  ansicht.mixStep = 'sammeln';
  frischeZutaten();
  if (ansicht.view === 'on' || ansicht.view === 'wel') return false;
  zeichne();
  toast('Ein neuer Tag hat begonnen');
  return true;
}

export const beobachteTag = (): void => document.addEventListener('visibilitychange', () => void pruefe());

/** Der erste Klick am neuen Tag zeigt nur den neuen Tag, damit nichts Altes getroffen wird */
export const tageswechsel: Modul = { vorKlick: pruefe };
