// Einkaufsliste
import { okFood } from '../../kern/ausschluss';
import { ABTEILUNGEN, einkaufAbschliessen, einkaufText, gekauftesNachHause } from '../../kern/einkauf';
import { neueId } from '../../kern/kennung';
import { shopAmt } from '../../kern/mengen';
import { findFoods } from '../../kern/suche';
import type { Einkaufsposten } from '../../typen';
import { aendere, stand } from '../../zustand';
import { btn, finder, ic, nav, planBtn } from '../bausteine';
import { fth } from '../bilder';
import { teileText } from '../fenster/teilen';
import { html, type Html, type Wert } from '../html';
import { zuIdeen } from '../ideenStand';
import { element, kontext, neuZeichnen, toast, type Modul } from '../steuerung';

const SYMBOL: Record<string, string> = {
  'Obst & Gemüse': '🍎', Brot: '🍞', 'Kühlregal': '🧀', 'Fleisch & Fisch': '🐟', Vorrat: '🥫', 'Tiefkühl': '❄️', 'Getränke': '🧃', Sonstiges: '🧺', wagen: '🛒', home: '🏠',
};

/** Abteilungen sind offen, „Schon im Wagen“ und „Habe ich zu Hause“ zugeklappt */
const zugeklappt = new Set<string>();
let offen = '';

const istExtra = (id: string): boolean => id === 'wagen' || id === 'home';

function abschnitt(id: string, titel: string, anzahl: number, darunter: string, inhalt: () => Wert): Html {
  const auf = istExtra(id) ? offen === id : !zugeklappt.has(id);
  return html`<section class="acc ${auf && 'on'}"><button class="row" data-a="aisle" data-v="${id}" aria-expanded="${String(auf)}"><span class="big" aria-hidden="true">${SYMBOL[id]!}</span><span class="g"><b>${titel}</b><br><span class="mut one">${darunter}</span></span><span class="cnt">${anzahl}</span>${ic('down2')}</button>${auf && html`<div class="in">${inhalt()}</div>`}</section>`;
}

function zeile(x: Einkaufsposten): Html {
  const { F, u } = kontext();
  const warnung = !!x.essen && !okFood(F, u, x.essen) && html`<br><span class="mut">Passt nicht zu deinen Angaben</span>`;
  const rechts =
    !x.done &&
    (x.essen
      ? html`<button class="ib" data-a="athome" data-v="${x.id}" aria-label="${x.n} habe ich zu Hause">${ic('home')}</button>`
      : html`<button class="ib" data-a="shopdel" data-v="${x.id}" aria-label="${x.n} löschen">${ic('x')}</button>`);
  return html`<div class="item sl ${x.done && 'done'}"><button class="row g" data-a="buy" data-v="${x.id}" aria-pressed="${String(!!x.done)}"><span class="tick">${x.done && ic('check')}</span><span class="g"><b>${x.n}</b>${warnung}</span><span class="mut">${!!x.g && !!x.essen && shopAmt(F, x.essen, x.g)}</span></button>${rechts}</div>`;
}

function liste(): Html {
  const { shop } = stand.daten;
  const fehlt = shop.filter((x) => !x.done);
  const fertig = shop.filter((x) => x.done);
  if (!shop.length)
    return html`<p class="note">Noch leer. Öffne ein Gericht oder einen Shake und tippe auf „Fehlendes auf die Einkaufsliste“. Oder nimm gleich die ganze Woche.</p><div style="margin-top:14px">${btn('toweek', html`${ic('cal')}Zum Wochenplan`, { art: 's' })}</div>`;
  const anfang = fehlt.length
    ? html`<div class="how"><p>${ic('check')}<span>Im Laden: Ware antippen, sobald sie im Wagen liegt.</span></p><p>${ic('home')}<span>Hast du schon zu Hause? Dann auf das Haus tippen.</span></p></div><h2 style="margin:18px 0 10px">Das fehlt noch</h2>`
    : html`<p class="note" style="margin-bottom:12px"><b>Alles eingepackt!</b> Unten kannst du den Einkauf abschließen.</p>${fertig.some((x) => x.essen) && html`<button class="btn" data-a="merkheim" style="margin-bottom:12px">${ic('home')}Gekauftes als „zu Hause“ merken</button>`}`;
  const abteilungen = ABTEILUNGEN.map((a) => {
    const l = fehlt.filter((x) => x.s === a);
    return l.length > 0 && abschnitt(a, a, l.length, l.map((x) => x.n).join(', '), () => l.map(zeile));
  });
  return html`${anfang}${abteilungen}${fertig.length > 0 && abschnitt('wagen', 'Schon im Wagen', fertig.length, 'Musst du nicht mehr kaufen', () => fertig.map(zeile))}`;
}

function seite(): Html {
  const { shop, home } = stand.daten;
  const F = kontext().F;
  const fehlt = shop.filter((x) => !x.done).length;
  const fertig = shop.length - fehlt;
  const zuHause =
    home.length > 0 &&
    abschnitt('home', 'Habe ich zu Hause', home.length, 'Kommt nicht auf die Liste', () =>
      html`<p class="mut" style="margin:4px 0 10px">Ist etwas leer? Antippen, dann kommt es beim nächsten Mal wieder auf die Liste.</p><div class="chips">${home.map((i) => html`<button class="chip" data-a="empty" data-v="${i}">${F[i]!.n} ×</button>`)}</div>`,
    );
  const balken =
    shop.length > 0 &&
    html`<div class="row" style="margin-top:12px"><span class="bar g" style="margin:0;height:12px;color:var(--vt)"><i style="width:${(fertig / shop.length) * 100}%;background:var(--vt)"></i></span><b class="sm">${fehlt ? `noch ${fehlt} kaufen` : 'fertig'}</b></div>`;
  return html`<div class="sec"><div class="row sp"><h1 style="font-size:28px">Einkaufsliste</h1><span class="row" style="gap:4px">${fehlt > 0 && html`<button class="btn s" data-a="share" style="width:auto;min-height:44px">${ic('share')}Teilen</button>`}${planBtn()}</span></div>${balken}<div style="margin-top:14px">${finder('shop', 'Etwas hinzufügen', 'zum Beispiel Bananen')}</div></div>
  <div class="pad" style="padding-top:16px">${liste()}
  ${zuHause}
  ${fertig > 0 && html`<div style="margin-top:16px">${btn('shopclean', html`${ic('check')}Einkauf abschließen`, { art: fehlt ? 's' : '' })}</div>`}</div>${nav('kauf')}`;
}

function treffer(q: string): Html {
  if (q.trim().length < 2) return html``;
  const F = kontext().F;
  const a = findFoods(F, q);
  const echte = a.filter((x) => x[1] < 6);
  const l = (echte.length ? echte : a).slice(0, 5);
  return html`${l.length > 0 && !echte.length && html`<p class="mut" style="padding-top:8px">Meintest du …?</p>`}${l.map(([i]) => html`<button class="item" data-a="shoppick" data-v="${i}">${fth(F, i)}<b class="g">${F[i]!.gr || F[i]!.n}</b>${ic('plus')}</button>`)}<button class="item" data-a="shopfree">${ic('pen')}<span class="g">„${q.trim()}“ so auf die Liste schreiben</span></button>`;
}

/** Liste ändern und neu zeigen; liefert die Rücknahme */
function setze(shop: Einkaufsposten[], zuHause = stand.daten.home): () => void {
  const vorher = { shop: stand.daten.shop, home: stand.daten.home };
  aendere((z) => Object.assign(z, { shop, home: zuHause }));
  neuZeichnen();
  return () => aendere((z) => Object.assign(z, vorher));
}

const posten = (id: string): Einkaufsposten | undefined => stand.daten.shop.find((x) => x.id === id);
const ohne = (id: string): Einkaufsposten[] => stand.daten.shop.filter((x) => x.id !== id);

export const einkauf: Modul = {
  seiten: { kauf: { titel: 'Einkaufsliste', zeichne: seite } },
  suchen: { shop: treffer },
  aktionen: {
    buy({ v = '' }) {
      setze(stand.daten.shop.map((x) => (x.id === v ? { ...x, done: !x.done } : x)));
    },
    athome({ v = '' }) {
      const x = posten(v);
      if (!x?.essen) return;
      const zurueck = setze(ohne(v), [...new Set([...stand.daten.home, x.essen])]);
      toast(`${x.n}: hast du zu Hause`, zurueck);
    },
    shopdel({ v = '' }) {
      const x = posten(v);
      if (x) toast(`${x.n} gelöscht`, setze(ohne(v)));
    },
    shoppick({ v = '' }) {
      const F = kontext().F;
      const { shop } = stand.daten;
      const n = F[v]!.gr || F[v]!.n;
      if (shop.some((x) => x.essen === v && !x.done)) {
        neuZeichnen();
        return toast('Steht schon auf der Liste');
      }
      setze([...shop, { id: neueId(), essen: v, n, s: F[v]!.s || 'Sonstiges', man: 1 }]);
      toast(`${n} steht auf der Liste`);
    },
    shopfree() {
      const n = element<HTMLInputElement>('#f-shop').value.trim().slice(0, 40);
      if (!n) return;
      if (stand.daten.shop.some((x) => !x.done && x.n.toLowerCase() === n.toLowerCase()))
        return toast('Steht schon auf der Liste');
      setze([...stand.daten.shop, { id: neueId(), n, s: 'Sonstiges' }]);
      toast(`${n} steht auf der Liste`);
    },
    empty({ v }) {
      setze(stand.daten.shop, stand.daten.home.filter((x) => x !== v));
    },
    aisle({ v = '' }) {
      if (istExtra(v)) offen = offen === v ? '' : v;
      else if (!zugeklappt.delete(v)) zugeklappt.add(v);
      neuZeichnen();
    },
    shopclean() {
      const vorher = { shop: stand.daten.shop, week: stand.daten.week };
      const r = einkaufAbschliessen(vorher.shop, vorher.week);
      aendere((z) => Object.assign(z, { shop: r.liste, week: r.woche }));
      neuZeichnen();
      toast('Einkauf erledigt', () => aendere((z) => Object.assign(z, vorher)));
    },
    merkheim() {
      const r = gekauftesNachHause(stand.daten.shop, stand.daten.home);
      toast('Gemerkt: Das hast du jetzt zu Hause', setze(r.liste, r.zuHause));
    },
    share: () => teileText('Einkaufsliste', einkaufText(kontext().F, stand.daten.shop)),
    toweek: () => zuIdeen('woche'),
  },
};
