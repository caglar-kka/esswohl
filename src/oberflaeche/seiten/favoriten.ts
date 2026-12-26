// „Deine Favoriten“ und das Herz an jedem Gericht und Shake
import { GERICHTE, SHAKES, slotName } from '../../inhalte/daten';
import { favoritPortion } from '../../kern/vorschlaege';
import type { Slot, Vorschlag } from '../../typen';
import { aendere, stand } from '../../zustand';
import { head, nav } from '../bausteine';
import { html, type Html } from '../html';
import { ideen } from '../ideenStand';
import { karte } from '../karten';
import { ansicht, close, go, kontext, neuZeichnen, toast, type Modul } from '../steuerung';
import { fuer } from '../tagwahl';

function favoriten(slot: Slot | undefined): Vorschlag[] {
  const k = kontext();
  const alle = [...GERICHTE.map((t) => ({ t, shake: false })), ...SHAKES.map((t) => ({ t, shake: true }))];
  return stand.daten.fav.flatMap((name) => {
    const x = alle.find((a) => a.t.n === name);
    return x ? [favoritPortion(k, x.t, x.shake, slot)] : [];
  });
}

function seite(): Html {
  const { fav, mine } = stand.daten;
  const slot = ideen.slotVonPlus ?? undefined;
  const liste = favoriten(slot);
  const kleineShakes = (!slot || slot === 'sn') && liste.some((b) => b.type === 'shake');
  const leer = mine.length
    ? 'Noch kein Herz vergeben. Tippe bei einem Essen oder Shake auf das Herz.'
    : 'Noch keine Favoriten. Tippe bei einem Essen oder Shake auf das Herz. Dann findest du es hier wieder.';
  return html`${head('Deine Favoriten')}<div class="pad" style="padding-top:14px">${ansicht.day < 0 && html`<p class="note" style="margin-bottom:12px">Du trägst${fuer()} ein.</p>`}${!!slot && html`<p class="mut" style="margin-bottom:6px">Für ${slotName(slot)}</p>`}${kleineShakes && html`<p class="mut" style="margin-bottom:6px">Shakes stehen hier als kleine Portion.</p>`}${!fav.length && html`<p class="note">${leer}</p>`}${liste.map((b) => karte(b, slot))}${mine.length > 0 && html`<h2 style="margin:20px 0 4px">Von dir</h2>${mine.map((b) => karte(b, slot))}`}</div>${nav('')}`;
}

/** Alle Herzen desselben Gerichts gleich mitändern, auch in einem offenen Fenster */
function zeigeHerz(name: string): void {
  const an = stand.daten.fav.includes(name);
  document.querySelectorAll<HTMLElement>('[data-a=herz]').forEach((k) => {
    if (k.dataset.v !== name) return;
    k.setAttribute('aria-pressed', String(an));
  });
}

export const favoritenSeite: Modul = {
  seiten: { fav: { titel: 'Deine Favoriten', zeichne: seite } },
  aktionen: {
    herz({ v = '' }) {
      const vorher = stand.daten.fav;
      const war = vorher.includes(v);
      aendere((z) => (z.fav = war ? vorher.filter((x) => x !== v) : [...vorher, v]));
      neuZeichnen();
      zeigeHerz(v);
      toast(war ? 'Aus Favoriten genommen' : 'Zu deinen Favoriten hinzugefügt', () => {
        aendere((z) => (z.fav = vorher));
        zeigeHerz(v);
      });
    },
    favoriten() {
      close();
      ideen.slotVonPlus = null;
      go('fav');
    },
  },
};
