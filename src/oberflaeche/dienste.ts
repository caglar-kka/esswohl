// Speicher der App und Abgleich mit einem zweiten Fenster
import { wocheAnpassen } from '../kern/anpassen';
import { ok } from '../kern/ausschluss';
import { iso } from '../kern/datum';
import { mischungNeu } from '../kern/tagebuch';
import { wochenTag } from '../kern/woche';
import { IdbAblage } from '../speicher/ablage';
import { MELDUNGEN, Speicher } from '../speicher/speicher';
import { aendere, beiAenderung, stand } from '../zustand';
import { ansicht, close, fenster, go, hinweis, kontext, versteckeRueckgaengig, zeichne } from './steuerung';

const kanal = typeof BroadcastChannel === 'function' ? new BroadcastChannel('esswohl') : null;
let dauerhaftAngefragt = false;

export const speicher = new Speicher(
  new IdbAblage(),
  () => stand.daten,
  (problem) => {
    hinweis(
      'speicher',
      problem && MELDUNGEN[problem],
      problem === 'konflikt' || problem === 'neuer' || problem === 'laden'
        ? { a: 'neuLaden', text: 'Neu laden' }
        : { a: 'sicherung', text: 'Sicherung speichern' },
    );
  },
  () => {
    kanal?.postMessage('geändert');
    // Bittet den Browser, die Daten nicht von selbst zu löschen
    if (stand.daten.eingerichtet && !dauerhaftAngefragt) {
      dauerhaftAngefragt = true;
      void navigator.storage?.persist?.();
    }
  },
);

export async function ladeStand(): Promise<void> {
  const { daten, fotos } = await speicher.laden();
  stand.daten = daten;
  stand.fotos = fotos;
  wendeFarbenAn();
}

/** Die beim Kochen angetippten Zutaten vom Vortag leeren */
export function frischeZutaten(): void {
  const neu = mischungNeu(stand.daten, iso(new Date()));
  if (neu) aendere((z) => Object.assign(z, neu));
}

/** Regeln zu Allergien können mit einer neuen Fassung strenger werden: dann gilt das auch für die schon geplante Woche */
export function pruefeWoche(): void {
  const { week, u } = stand.daten;
  if (!week) return;
  const heute = new Date();
  const kommend = week.days.slice(Math.max(0, wochenTag(week, heute))).flatMap((t) => Object.values(t));
  if (kommend.every((b) => ok(kontext().F, u, b.z))) return;
  aendere((z) => void wocheAnpassen(z, kontext(), heute));
}

export function wendeFarbenAn(): void {
  if (stand.daten.farben === 'beere') delete document.documentElement.dataset.th;
  else document.documentElement.dataset.th = stand.daten.farben;
}

export function verbinde(): void {
  beiAenderung(() => {
    versteckeRueckgaengig();
    speicher.speichern();
  });
  // Ein anderes Fenster hat gespeichert: neu lesen, solange hier nichts Ungespeichertes wartet
  if (kanal) {
    kanal.onmessage = () => {
      if (speicher.wartet) return;
      versteckeRueckgaengig();
      const war = stand.daten.eingerichtet;
      void ladeStand().then(() => {
        // Dort wurde alles gelöscht: hier gibt es nichts mehr anzuzeigen
        if (war && !stand.daten.eingerichtet) {
          close();
          ansicht.hist = [];
          go('wel', true);
        } else if (!fenster().open) zeichne();
      });
    };
  }
}
