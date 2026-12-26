// Ein Rezept als Text teilen
import { fmt } from '../../kern/mengen';
import { k5, r0 } from '../../kern/zahlen';
import type { Vorschlag } from '../../typen';
import { ic } from '../bausteine';
import { html } from '../html';
import { close, sheet, toast, type Modul } from '../steuerung';
import { essen } from '../tagwahl';

const MIXEN = 'Feste Zutaten mit der Flüssigkeit 45 Sekunden mixen. Früchte dazugeben, noch 30 Sekunden mixen und gleich trinken.';

let inhalt: { titel: string; text: string; foto?: string } | null = null;

export function teile(b: Vorschlag, foto?: string): void {
  const F = essen();
  const zutaten = b.z.map(([i, m]) => `- ${F[i]!.n}, ${fmt(F, i, m)}`).join('\n');
  const wie = b.t.mine === 1 ? '' : b.type === 'shake' ? MIXEN : (b.t.how ?? '');
  const hinweis = b.t.mine === 2 ? 'Diese Anleitung gehört zum Original. Pass sie an deine Zutaten an.\n' : '';
  const anleitung = wie && `\n\n${hinweis}So geht’s: ${wie}`;
  const text = `${b.t.n}\n${k5(b.s.k)} kcal, ${r0(b.s.p)} g Eiweiß, ${r0(b.s.c)} g Kohlenhydrate, ${r0(b.s.f)} g Fett\n\n${zutaten}${anleitung}`;
  teileText(b.t.n, text, foto);
}

export function teileText(titel: string, text: string, foto?: string): void {
  inhalt = { titel, text, foto };
  const e = encodeURIComponent(text);
  const link = (ziel: string, zeichen: string, name: string) =>
    html`<a class="opt" href="${ziel}" target="_blank" rel="noopener noreferrer"><span class="oi big">${zeichen}</span><b>${name}</b></a>`;
  sheet(
    'Teilen',
    html`<pre class="note prev">${text}</pre><p class="mut" style="margin-top:10px">Geteilt wird nur dieser Text, nichts über dein Gewicht oder Ziel.${!!foto && ' Über „Andere Apps“ geht auch dein Foto mit.'} Den Empfänger suchst du danach selbst aus.</p>${link('https://wa.me/?text=' + e, '💬', 'WhatsApp')}${link(`mailto:?subject=${encodeURIComponent(titel)}&body=${e}`, '✉️', 'E-Mail')}${link('sms:?&body=' + e, '📱', 'SMS')}${'share' in navigator && html`<button class="opt" data-a="shmore"><span class="oi">${ic('share')}</span><span><b>Andere Apps${!!foto && ' (mit Foto)'}</b><span class="mut">Kontakte, Telegram, Signal …</span></span></button>`}<button class="opt" data-a="shcopy"><span class="oi">${ic('pen')}</span><b>Text kopieren</b></button>`,
  );
}

/** data:-Bild als Datei, ohne Netzwerkaufruf */
function alsDatei(daten: string): File {
  const roh = atob(daten.slice(daten.indexOf(',') + 1));
  return new File([Uint8Array.from(roh, (c) => c.charCodeAt(0))], 'essen.jpg', { type: 'image/jpeg' });
}

async function kopiere(): Promise<void> {
  try {
    await navigator.clipboard.writeText(inhalt!.text);
    close();
    toast('Text kopiert');
  } catch {
    toast('Kopieren klappt hier nicht. Markiere den Text und kopiere ihn selbst.');
  }
}

async function andereApps(): Promise<void> {
  if (!inhalt) return;
  const o: ShareData = { title: inhalt.titel, text: inhalt.text };
  try {
    if (inhalt.foto) {
      const datei = alsDatei(inhalt.foto);
      if (navigator.canShare?.({ files: [datei] })) o.files = [datei];
    }
    await navigator.share(o);
  } catch (e) {
    if (!(e instanceof Error) || e.name !== 'AbortError') toast('Teilen klappt hier nicht. Nimm „Text kopieren“.');
  }
}

export const teilen: Modul = {
  aktionen: {
    shcopy: () => void kopiere(),
    shmore: () => void andereApps(),
  },
};
