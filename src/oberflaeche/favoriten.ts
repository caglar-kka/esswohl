// Favoriten und Fotos hängen am Namen: beim Umbenennen oder Löschen eines eigenen Rezepts mitführen
import { aendere, stand } from '../zustand';
import { speicher } from './dienste';

function setzeFoto(name: string, bild: string | undefined): void {
  if (bild) stand.fotos[name] = bild;
  else delete stand.fotos[name];
  speicher.foto(name, bild ?? null);
}

/** neu = null: gelöscht. Liefert die Rücknahme. */
export function nimmMit(alt: string, neu: string | null): () => void {
  const fav = stand.daten.fav;
  const altesFoto = stand.fotos[alt];
  const neuesFoto = neu === null ? undefined : stand.fotos[neu];
  // Schon eingetragene Mahlzeiten zeigen ihr Foto weiter
  const imTagebuch = Object.values(stand.daten.log).some((tag) => Object.values(tag).some((l) => l.some((e) => e.n === alt)));
  if (fav.includes(alt)) aendere((z) => (z.fav = z.fav.flatMap((n) => (n !== alt ? [n] : neu === null ? [] : [neu]))));
  if (altesFoto) {
    if (neu !== null) setzeFoto(neu, altesFoto);
    if (!imTagebuch) setzeFoto(alt, undefined);
  }
  return () => {
    aendere((z) => (z.fav = fav));
    if (!altesFoto) return;
    setzeFoto(alt, altesFoto);
    if (neu !== null) setzeFoto(neu, neuesFoto);
  };
}
