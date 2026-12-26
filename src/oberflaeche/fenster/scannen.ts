// Barcode mit der Kamera lesen oder eintippen und das Produkt nachschlagen
import { istBarcode } from '../../kern/barcode';
import { btn } from '../bausteine';
import { html } from '../html';
import { holeProdukt } from '../openfoodfacts';
import { element, fenster, sheet, type Modul } from '../steuerung';
import { ausBarcode, zeigeBekanntes } from './eintragen';

// Der eingebaute Scanner von Chrome (Android, ChromeOS, macOS). TypeScript kennt ihn noch nicht.
declare class BarcodeDetector {
  static getSupportedFormats(): Promise<string[]>;
  constructor(optionen: { formats: string[] });
  detect(bild: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

const FORMATE = ['ean_13', 'ean_8', 'upc_a'];
const PAUSE_MS = 200;

async function kannScannen(): Promise<boolean> {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) return false;
  return (await BarcodeDetector.getSupportedFormats()).includes('ean_13');
}

const melde = (text: string): void => {
  element('#serr').textContent = text;
};

const kamerabereich = (): HTMLElement | null => fenster().querySelector<HTMLElement>('#kamerabereich');

const zeigeStartknopf = (bereich: HTMLElement): void => {
  bereich.innerHTML = html`${btn('kamera', 'Kamera starten')}`.wert;
};

function scanFenster(): void {
  sheet(
    'Barcode scannen',
    html`<p class="note" style="margin-bottom:14px">Die Nummer des Barcodes wird an Open Food Facts geschickt, um das Produkt zu finden. Der Dienst sieht dabei auch deine IP-Adresse. Das Kamerabild wird nicht gespeichert und nicht verschickt.</p><div id="kamerabereich" style="margin-bottom:14px"></div><label>Nummer unter dem Barcode<input id="ean" inputmode="numeric" maxlength="14" autocomplete="off"></label><p id="serr" role="alert" style="font-weight:600;margin:12px 0"></p>${btn('codesuchen', 'Produkt suchen')}`,
  );
  const bereich = kamerabereich()!;
  void kannScannen().then((kann) => {
    if (kann) zeigeStartknopf(bereich);
    else bereich.innerHTML = html`<p class="mut">Dieser Browser kann nicht mit der Kamera scannen. Tippe die Nummer ein.</p>`.wert;
  });
}

/** Kamera nur, solange ihr Bild zu sehen ist */
const sichtbar = (video: HTMLVideoElement): boolean => video.isConnected && fenster().open && !document.hidden;

/** Sucht im Kamerabild, bis ein Barcode erkannt ist oder das Bild verschwindet */
async function lies(video: HTMLVideoElement): Promise<string | null> {
  const leser = new BarcodeDetector({ formats: FORMATE });
  while (sichtbar(video)) {
    const treffer = (await leser.detect(video)).find((t) => istBarcode(t.rawValue));
    if (treffer) return treffer.rawValue;
    await new Promise((weiter) => setTimeout(weiter, PAUSE_MS));
  }
  return null;
}

async function starteKamera(): Promise<void> {
  const bereich = kamerabereich()!;
  bereich.innerHTML = html`<video playsinline muted aria-label="Kamerabild" style="width:100%;max-height:40vh;object-fit:cover;border-radius:16px;background:#000"></video><p class="mut">Halte den Barcode ruhig ins Bild.</p>`.wert;
  const video = bereich.querySelector('video')!;
  melde('');
  let strom: MediaStream | null = null;
  let nummer: string | null = null;
  try {
    strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    // Während der Frage nach der Erlaubnis kann das Fenster schon wieder zu sein
    if (sichtbar(video)) {
      video.srcObject = strom;
      await video.play();
      nummer = await lies(video);
    }
  } catch {
    if (video.isConnected) melde('Die Kamera lässt sich nicht nutzen. Erlaube sie im Browser oder tippe die Nummer ein.');
  } finally {
    strom?.getTracks().forEach((spur) => spur.stop());
  }
  if (!video.isConnected) return;
  zeigeStartknopf(bereich);
  if (nummer && fenster().open) {
    element<HTMLInputElement>('#ean').value = nummer;
    await suche(nummer);
  }
}

async function suche(nummer: string): Promise<void> {
  if (!istBarcode(nummer)) return melde('Die Nummer stimmt nicht. Prüfe die Ziffern unter dem Barcode.');
  if (zeigeBekanntes(nummer)) return;
  const feld = element<HTMLInputElement>('#ean');
  const knopf = fenster().querySelector<HTMLButtonElement>('[data-a=codesuchen]')!;
  knopf.disabled = true;
  melde('Suche …');
  try {
    const produkt = await holeProdukt(nummer);
    // Fenster inzwischen geschlossen oder gewechselt: nichts mehr aufmachen
    if (feld.isConnected && fenster().open) ausBarcode(nummer, produkt);
  } catch {
    if (!feld.isConnected) return;
    knopf.disabled = false;
    melde('Open Food Facts ist gerade nicht erreichbar. Prüfe deine Verbindung und versuche es noch einmal.');
  }
}

export const scannen: Modul = {
  aktionen: {
    scan: scanFenster,
    kamera: () => void starteKamera(),
    codesuchen: () => void suche(element<HTMLInputElement>('#ean').value.replace(/\s/g, '')),
  },
};
