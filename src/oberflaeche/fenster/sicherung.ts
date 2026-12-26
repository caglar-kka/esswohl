// Sicherung speichern, laden und alles löschen
import { iso } from '../../kern/datum';
import { UngueltigeDaten } from '../../speicher/pruefen';
import { erstelleSicherung, leseSicherung, MAX_BYTES, type Sicherung } from '../../speicher/sicherung';
import { aendere, leererZustand, stand } from '../../zustand';
import { btn } from '../bausteine';
import { pruefeWoche, speicher, wendeFarbenAn } from '../dienste';
import { html, type Wert } from '../html';
import { ansicht, close, element, go, sheet, toast, type Modul } from '../steuerung';

let geladen: Sicherung | null = null;

function speichereDatei(): void {
  const jetzt = new Date();
  aendere((z) => (z.sicherung.gemacht = true));
  const datei = new Blob([erstelleSicherung(stand.daten, stand.fotos, jetzt)], { type: 'application/json' });
  const url = URL.createObjectURL(datei);
  const a = document.createElement('a');
  a.href = url;
  a.download = `esswohl-sicherung-${iso(jetzt)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  toast('Sicherung gespeichert. Du findest sie bei deinen Downloads.');
}

const frage = (titel: string, text: Wert, ja: string, aktion: string): void =>
  sheet(
    titel,
    html`<p style="margin-bottom:16px">${text}</p><div style="display:grid;gap:10px">${btn(aktion, ja)}${btn('close', 'Abbrechen', { art: 's' })}</div>`,
  );

async function leseDatei(datei: File): Promise<void> {
  try {
    if (datei.size > MAX_BYTES) throw new UngueltigeDaten('Die Datei ist zu groß. Nichts wurde geändert.');
    geladen = leseSicherung(await datei.text());
    const vom = geladen.erstellt ? geladen.erstellt.split('-').reverse().join('.') : '';
    frage(
      'Sicherung laden?',
      `Alles auf diesem Gerät wird durch die Sicherung${vom && ` vom ${vom}`} ersetzt.`,
      'Ja, ersetzen',
      'ersetzen',
    );
  } catch (e) {
    geladen = null;
    sheet(
      'Sicherung laden',
      html`<p role="alert" style="margin-bottom:16px">${e instanceof UngueltigeDaten ? e.message : 'Die Datei lässt sich nicht öffnen. Nichts wurde geändert.'}</p>${btn('close', 'Schließen', { art: 's' })}`,
    );
  }
}

/** Alles ersetzen; bei einem Fehler bleibt alles, wie es ist */
async function uebernimm(neu: Pick<Sicherung, 'daten' | 'fotos'>, meldung: string): Promise<void> {
  try {
    await speicher.ersetze(neu.daten, neu.fotos);
  } catch {
    return toast('Das hat nicht geklappt. Nichts wurde geändert.');
  }
  stand.daten = neu.daten;
  stand.fotos = neu.fotos;
  ansicht.hist = [];
  ansicht.von = null;
  wendeFarbenAn();
  pruefeWoche();
  close();
  go(neu.daten.eingerichtet ? 'heute' : 'wel', true);
  toast(meldung);
}

export const sicherung: Modul = {
  aktionen: {
    sicherung: speichereDatei,
    sicherungLaden() {
      const feld = element<HTMLInputElement>('#datei');
      feld.value = '';
      feld.click();
    },
    ersetzen() {
      if (!geladen) return;
      void uebernimm(geladen, 'Sicherung geladen');
      geladen = null;
    },
    loeschenFragen: () =>
      frage(
        'Alles löschen?',
        'Alle deine Angaben, Einträge und Fotos auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen.',
        'Ja, alles löschen',
        'loeschen',
      ),
    loeschen: () => void uebernimm({ daten: leererZustand(), fotos: {} }, 'Alles gelöscht'),
  },
  aenderung(feld) {
    if (feld.id === 'datei' && feld.files?.[0]) void leseDatei(feld.files[0]);
  },
};
