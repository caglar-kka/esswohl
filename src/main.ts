// Start: laden, zeichnen, Klicks und Eingaben verteilen
import { registerSW } from 'virtual:pwa-register';
import './oberflaeche/stil.css';
import { beobachteEmoji } from './oberflaeche/bilder';
import { frischeZutaten, ladeStand, pruefeWoche, verbinde } from './oberflaeche/dienste';
import { starteErinnerung } from './oberflaeche/fenster/trinken';
import { registriereAlles } from './oberflaeche/register';
import {
  aktionen, close, element, fenster, fokusNachSchliessen, go, hinweis, module, startZurueckTaste, suchen, zurueck,
} from './oberflaeche/steuerung';
import { beobachteTag } from './oberflaeche/tageswechsel';
import { stand } from './zustand';

/** Ein schneller Doppeltipp soll nicht gleich das Nächste treffen */
const GEGEN_DOPPELTIPP = new Set([
  'log', 'del', 'buy', 'athome', 'actdel', 'shopdel', 'logfood', 'actsave', 'savemix', 'logday', 'shopweek',
  'shopone', 'again', 'wiegestern', 'walk', 'edel', 'swap', 'savepor', 'fitsave', 'shopclean', 'merkheim', 'ersetzen', 'loeschen',
  'rzfertig', 'mixweg', 'owndel',
]);
const DOPPELT_MS = 400;
const DOPPELT_PX = 24;
let letzterTipp = { zeit: 0, x: NaN, y: NaN };

/**
 * Kurz nach einer geschützten Aktion zählt an derselben Stelle gar nichts, egal was dort jetzt liegt.
 * Die Tastatur (detail 0) hat keine Stelle: sie wird nur vor der nächsten geschützten Aktion gebremst.
 */
function doppeltipp(e: MouseEvent, geschuetzt: boolean): boolean {
  if (Date.now() - letzterTipp.zeit >= DOPPELT_MS) return false;
  if (!e.detail) return geschuetzt;
  return Math.hypot(e.clientX - letzterTipp.x, e.clientY - letzterTipp.y) <= DOPPELT_PX;
}

function klick(e: MouseEvent): void {
  const knopf = (e.target as Element).closest<HTMLElement>('[data-a]');
  const name = knopf?.dataset.a ?? '';
  const geschuetzt = GEGEN_DOPPELTIPP.has(name);
  if (doppeltipp(e, geschuetzt)) return;
  if (e.target === fenster()) return close();
  if (!knopf || (knopf as HTMLButtonElement).disabled) return;
  if (module.some((m) => m.vorKlick?.(name))) return;
  if (geschuetzt) letzterTipp = { zeit: Date.now(), x: e.detail ? e.clientX : NaN, y: e.detail ? e.clientY : NaN };
  aktionen[name]?.(knopf.dataset, knopf);
}

let neueFassung: () => void = () => location.reload();

async function start(): Promise<void> {
  registriereAlles();
  Object.assign(aktionen, {
    close,
    zur: zurueck,
    neuLaden: () => neueFassung(),
  });
  verbinde();
  beobachteEmoji();
  await ladeStand();
  frischeZutaten();
  pruefeWoche();

  document.addEventListener('click', klick);
  document.addEventListener('input', (e) => {
    const feld = e.target as HTMLInputElement;
    const art = feld.dataset.find;
    if (art && suchen[art]) element('#h-' + art).innerHTML = suchen[art](feld.value).wert;
    module.forEach((m) => m.eingabe?.(feld));
  });
  // Enter im Einkaufsfeld nimmt den ersten passenden Treffer, sonst das Geschriebene
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || (e.target as HTMLElement).id !== 'f-shop') return;
    e.preventDefault();
    const treffer = element('#h-shop');
    // Ein Absatz heißt „Meintest du …?“: dann zählt, was da steht
    const wahl = treffer.querySelector('p') ? '[data-a=shopfree]' : 'button';
    treffer.querySelector<HTMLElement>(wahl)?.click();
  });
  document.addEventListener('change', (e) => module.forEach((m) => m.aenderung?.(e.target as HTMLInputElement)));
  fenster().addEventListener('close', () => {
    // „close“ kommt verzögert: inzwischen kann schon das nächste Fenster offen sein
    if (!fenster().open) document.body.append(element('#toast'));
    fokusNachSchliessen();
  });
  startZurueckTaste();
  starteErinnerung();
  beobachteTag();
  go(stand.daten.eingerichtet ? 'heute' : 'wel', true);

  // Nie von allein neu laden: erst wenn der Knopf gedrückt wird
  const aktualisiere = registerSW({
    // Eine lange offene App sucht beim Zurückkommen nach einer neuen Fassung
    onRegisteredSW(_, registrierung) {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registrierung?.update().catch(() => {});
      });
    },
    onNeedRefresh() {
      neueFassung = () =>
        void aktualisiere(true).then(() => {
          // Beim Erstbesuch steuert noch kein Service Worker die Seite: dann lädt niemand von selbst neu
          if (!navigator.serviceWorker.controller) location.reload();
        });
      hinweis('fassung', 'Es gibt eine neue Fassung der App.', { a: 'neuLaden', text: 'Neu laden' });
    },
  });
}

void start();
