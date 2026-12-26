import { btn } from '../bausteine';
import { fotoUrl } from '../bilder';
import { istInstalliert } from '../fenster/meinPlan';
import { html } from '../html';
import type { Modul } from '../steuerung';

export const willkommen: Modul = {
  seiten: {
    wel: {
      titel: 'Willkommen',
      zeichne: () =>
        html`<div class="wel"><div class="ph"><img src="${fotoUrl('beeren-quark-shake')}" alt="Beerenshake im Glas"></div><div class="pad g" style="padding-top:28px;padding-bottom:28px;display:flex;flex-direction:column;gap:14px"><h1>Sag dein Ziel. Den Rest rechnet die App.</h1><p style="opacity:.9">Essen, Shakes, Trinken und Bewegung. Einfach erklärt und passend zu dir. Kostenlos und ohne Konto.</p><div class="g"></div>${!istInstalliert() && html`<p class="sm" style="opacity:.9"><b>Tipp:</b> Öffne die Seite zuerst in Safari (iPhone) oder Chrome (Android), nicht in einer anderen App. Dann leg sie auf den Startbildschirm, bevor du loslegst.</p>`}${btn('start', 'Los geht’s', { art: 'm' })}<button class="link" style="color:#fff;text-align:center;text-decoration:underline" data-a="sicherungLaden">Ich habe schon eine Sicherung</button><p class="sm" style="opacity:.9;text-align:center">Deine Angaben bleiben auf diesem Gerät.<button class="link" style="display:block;margin:0 auto;color:#fff;text-decoration:underline" data-a="datenschutz">Datenschutz</button></p></div></div>`,
    },
  },
};
