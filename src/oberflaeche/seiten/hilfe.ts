// Bei Essstörung rechnet die App nicht weiter
import { btn, scene } from '../bausteine';
import { html } from '../html';
import { aktionen, type Modul } from '../steuerung';

export const hilfe: Modul = {
  seiten: {
    hilfe: {
      titel: 'Hilfe',
      zurueckTaste: () => aktionen.hzur!({}, document.body),
      zeichne: () =>
        html`<div class="pad" style="padding-top:28px">${scene('💛')}<h1 class="q">Schön, dass du das sagst</h1><p style="margin-top:14px">In dieser App stehen viele Zahlen zu Kalorien und Gewicht. Das kann bei einer Essstörung belasten, auch wenn sie schon länger her ist. Darum rechnet die App hier nicht weiter.</p><div class="note" style="margin-top:18px"><b>Hier hilft dir jemand, vertraulich:</b><br>Beratungstelefon Essstörungen<br><a href="tel:+49221892031" style="font:700 24px Poppins,sans-serif;color:var(--vt)">0221 892031</a><br>Oder sprich mit deiner Ärztin oder deinem Arzt.</div><div style="margin-top:22px">${btn('hzur', 'Zurück', { art: 's' })}</div></div>`,
    },
  },
};
