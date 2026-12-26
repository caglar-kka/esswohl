// Eigene Fotos: verkleinert gespeichert; beim Neuzeichnen gehen die Ortsdaten verloren
import { stand } from '../../zustand';
import { speicher } from '../dienste';
import { element, toast, type Modul } from '../steuerung';

const MAX_KANTE = 1200;
/** Größere Dateien bringen manche Handys beim Verkleinern zum Absturz */
const MAX_BYTES = 30 * 1024 * 1024;

let auftrag: { name: string; fertig: () => void } | null = null;

export function macheFoto(name: string, fertig: () => void, entfernen = false): void {
  if (entfernen) {
    const alt = stand.fotos[name];
    delete stand.fotos[name];
    speicher.foto(name, null);
    fertig();
    if (alt)
      toast('Foto entfernt', () => {
        stand.fotos[name] = alt;
        speicher.foto(name, alt);
        fertig();
      });
    return;
  }
  auftrag = { name, fertig };
  const feld = element<HTMLInputElement>('#foto');
  feld.value = '';
  feld.click();
}

async function uebernimm(datei: File): Promise<void> {
  if (!auftrag) return;
  const { name, fertig } = auftrag;
  if (datei.size > MAX_BYTES) return toast('Dieses Bild ist zu groß. Bitte nimm ein kleineres.');
  try {
    const b = await createImageBitmap(datei, { imageOrientation: 'from-image' });
    const s = Math.min(1, MAX_KANTE / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.round(b.width * s);
    c.height = Math.round(b.height * s);
    c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height);
    const bild = c.toDataURL('image/jpeg', 0.82);
    stand.fotos[name] = bild;
    speicher.foto(name, bild);
    fertig();
    toast('Dein Foto ist drin');
  } catch {
    toast('Dieses Bild lässt sich nicht öffnen. Bitte nimm ein anderes.');
  }
}

export const foto: Modul = {
  aenderung(feld) {
    if (feld.id === 'foto' && feld.files?.[0]) void uebernimm(feld.files[0]);
  },
};
