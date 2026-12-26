// Bilder zu Lebensmitteln, Gerichten und Shakes
import emoji from '../inhalte/emoji.json';
import { BILD, FESTE_GERICHTE, FESTE_SYMBOLE, form } from '../inhalte/formen';
import type { Lebensmittelliste, Vorschlag, Zutat } from '../typen';
import { html, roh, type Html } from './html';

const EMOJI = emoji as Record<string, string>;
export const emojiUrl = (zeichen: string): string => `/bilder/emoji/${EMOJI[zeichen]}.webp`;
const essenUrl = (code: string): string => `/bilder/essen/${encodeURIComponent(code)}.webp`;
export const fotoUrl = (name: string): string => `/bilder/fotos/${encodeURIComponent(name)}.jpg`;

const EMO: readonly (readonly [RegExp, string])[] = [
  [/pommes/, '🍟'], [/kartoffel|pueree|gnocchi|chips/, '🥔'], [/haehnchen|pute/, '🍗'], [/spiegelei/, '🍳'],
  [/^(ei|ruehrei)$/, '🥚'], [/schinken/, '🥓'], [/rind|schwein|schnitzel/, '🥩'], [/lachs|forelle|thunfisch/, '🐟'],
  [/garnelen/, '🦐'], [/gruene-bohnen|erbsen$/, '🫛'], [/linsen|bohnen|kichererbsen|hummus|tofu/, '🫘'],
  [/reisnudeln|mienudeln/, '🍜'], [/^reis/, '🍚'], [/nudeln|spaetzle|lasagne/, '🍝'],
  [/couscous|bulgur|quinoa|mehl/, '🌾'], [/knaeckebrot/, '🍘'], [/fladenbrot/, '🫓'], [/broetchen/, '🥖'],
  [/brot|toast/, '🍞'], [/wrap/, '🌯'], [/zwiebel/, '🧅'], [/champignons/, '🍄'], [/aubergine/, '🍆'],
  [/blumenkohl|brokkoli/, '🥦'], [/mais/, '🌽'], [/kohl|kraut|salat|lauch/, '🥬'], [/paprika/, '🫑'],
  [/tomaten|passata/, '🍅'], [/oliven/, '🫒'], [/gouda|mozzarella|parmesan|halloumi|feta/, '🧀'], [/sahne/, '🥛'],
  [/butter/, '🧈'], [/pesto/, '🌿'], [/sojasauce/, '🍶'], [/falafel/, '🧆'], [/konfituere/, '🍓'], [/pizza/, '🍕'],
  [/doener/, '🥙'], [/currywurst/, '🌭'], [/burger/, '🍔'], [/croissant/, '🥐'], [/cola/, '🥤'], [/schorle/, '🧃'],
  [/schokolade/, '🍫'], [/bruehe/, '🍲'], [/beeren|cranberries/, '🫐'], [/pflaume/, '🍑'], [/ingwer/, '🫚'],
  [/kuerbis-/, '🎃'], [/zucker/, '🧂'],
];

const DISH: readonly (readonly [RegExp, string])[] = [
  [/pfannkuchen/i, '🥞'], [/brei|müsli|granola|oats|pudding|milchreis|^hafer|skyr|^quark|^joghurt|^(soja|chia-)joghurt|^hüttenkäse/i, '🥣'],
  [/rührei|omelett|menemen|shakshuka|bauernfr|spiegelei/i, '🍳'], [/nudelsuppe|ramen|mie-|asia/i, '🍜'],
  [/suppe|eintopf|borschtsch|minestrone|gulasch|chili/i, '🍲'], [/curry|dal\b/i, '🍛'], [/pizza/i, '🍕'],
  [/burger/i, '🍔'], [/döner|pita/i, '🥙'], [/salat|bowl/i, '🥗'], [/wrap|burrito/i, '🌯'],
  [/taco|quesadilla|fajita|enchilada/i, '🌮'], [/türkisches|tortilla/i, '🍳'], [/taboul|kisir/i, '🥗'],
  [/linsen-bol/i, '🍝'], [/lasagne|nudel|spaghetti|pasta|penne|spätzle/i, '🍝'], [/falafel/i, '🧆'],
  [/brot|sandwich|brötchen|toast/i, '🥪'], [/risotto|paella/i, '🥘'],
];

function emo(id: string): string {
  if (BILD[id]) return '🍽️';
  if (id in FESTE_SYMBOLE) return FESTE_SYMBOLE[id] || '🍽️';
  return EMO.find((a) => a[0].test(id))?.[1] || '🍽️';
}

const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function mischfarbe(F: Lebensmittelliste, z: readonly Zutat[]): string {
  const a = [0, 0, 0];
  let n = 0;
  for (const [id, m] of z) {
    if (id === 'wasser') continue;
    const c = hex(F[id]!.col);
    const s = (Math.max(...c) - Math.min(...c)) / 255;
    const w = m * (0.3 + 3 * s) * (id === 'backkakao' ? 9 : 1);
    c.forEach((v, i) => (a[i]! += v * w));
    n += w;
  }
  return `rgb(${a.map((v) => Math.round(v / (n || 1))).join()})`;
}

const box = (x: string): string =>
  `<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${x}</svg>`;

function glas(F: Lebensmittelliste, z: readonly Zutat[]): string {
  const c = mischfarbe(F, z);
  return box(
    `<rect width="300" height="200" fill="color-mix(in srgb,${c} 28%,#fff)"/><path d="M0 150h300v50H0z" fill="color-mix(in srgb,${c} 45%,#fff)"/><ellipse cx="172" cy="178" rx="62" ry="9" fill="color-mix(in srgb,${c} 60%,#222)" opacity=".35"/><path d="m166 60 14-50 22-4" fill="none" stroke="#5a2689" stroke-width="7" stroke-linecap="round"/><path d="M106 34h88l-11 138a9 9 0 0 1-9 8h-48a9 9 0 0 1-9-8z" fill="#fff" opacity=".6"/><path d="M109 58c22-9 42 7 82 0l-9 112a6 6 0 0 1-6 5h-52a6 6 0 0 1-6-5z" fill="${c}"/><path d="M165 60q14 1 26-2l-9 112a6 6 0 0 1-6 5h-20z" fill="#000" opacity=".12"/><path d="m118 74 6 82" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>`,
  );
}

const bildKennung = (F: Lebensmittelliste, id: string): string => {
  if (BILD[id]) return BILD[id].join();
  const e = (!(id in FESTE_SYMBOLE) && F[id]!.img) || emo(id);
  return e === '🍽️' ? id : e;
};

/** Eine Zutat im Teller, Mittelpunkt x/y, Größe s */
function zeichen(F: Lebensmittelliste, id: string, x: number, y: number, s: number): string {
  if (BILD[id]) return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 40})">${form(id)}</g>`;
  const lage = `x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}"`;
  if (F[id]!.img && !(id in FESTE_SYMBOLE)) return `<image href="${essenUrl(F[id]!.img!)}" ${lage}/>`;
  return emo(id) === '🍽️'
    ? `<circle cx="${x}" cy="${y}" r="${s * 0.36}" fill="${F[id]!.col}"/>`
    : `<image href="${emojiUrl(emo(id))}" ${lage}/>`;
}

/** Gericht als Symbolbild, bis es Fotos gibt. n = Name, b = Art ('t' Teller, 'b' Schale, 's' Suppe, 'r' Brot) */
function teller(F: Lebensmittelliste, z: readonly Zutat[], b: string, n = ''): string {
  const s = z
    .filter((a) => a[1] >= 10 && F[a[0]]!.r !== '-' && !/oel|bruehe|wasser/.test(a[0]))
    .sort((x, y) => y[1] - x[1])
    .map((a) => a[0]);
  const c = mischfarbe(F, z);
  const grund = `<rect width="300" height="200" fill="color-mix(in srgb,${c} 24%,#fff3e0)"/><ellipse cx="156" cy="112" rx="92" ry="86" fill="#5b2a1a" opacity=".13"/>`;
  const haupt =
    n &&
    (FESTE_GERICHTE[n] ??
      (DISH.find((a) => a[0].test(n))?.[1] || ({ r: '🥪', s: '🍲', b: '🥗' } as Record<string, string>)[b] || ''));
  const verschieden = [...new Map(s.map((id) => [bildKennung(F, id), id])).values()];
  // Frühstücksschale von oben: Joghurt oder Brei mit dem, was obendrauf kommt
  if (n && b === 'b' && DISH[1]![0].test(n)) {
    const oben = s
      .filter((id) => !(BILD[id] && /becher|schale|glas|flasche/.test(BILD[id][0]!)) && !/milch|drink|kakao/.test(id))
      .slice(0, 3);
    const stellen: [number, number, number][] = [[118, 84, 46], [176, 74, 46], [150, 118, 48], [196, 116, 38], [108, 126, 38]];
    const grundfarbe = /schoko|kakao/i.test(n) ? '#b98a66' : /brei|hafer|oats|müsli/i.test(n) ? '#f0dfbd' : '#fffaf2';
    return box(
      `${grund}<circle cx="150" cy="100" r="90" fill="#4f86a6"/><circle cx="150" cy="100" r="80" fill="${grundfarbe}"/>` +
        (oben.length ? stellen.map((p, i) => zeichen(F, oben[i % oben.length]!, ...p)).join('') : ''),
    );
  }
  if (!haupt) {
    const q = verschieden.slice(0, 4);
    const stellen: [number, number, number][] =
      (
        [
          [[150, 100, 88]],
          [[118, 100, 68], [184, 100, 62]],
          [[120, 82, 68], [184, 84, 60], [152, 136, 54]],
          [[118, 78, 62], [182, 78, 58], [122, 132, 52], [180, 132, 50]],
        ] as [number, number, number][][]
      )[q.length - 1] ?? [];
    return box(
      `${grund}<circle cx="150" cy="100" r="92" fill="#fff"/><circle cx="150" cy="100" r="78" fill="#fff8ee"/>` +
        q.map((id, i) => zeichen(F, id, ...stellen[i]!)).join(''),
    );
  }
  return box(
    `${grund}<circle cx="150" cy="100" r="80" fill="#fff"/><circle cx="150" cy="100" r="66" fill="#fff8ee"/><image href="${emojiUrl(haupt)}" x="98" y="48" width="104" height="104"/>` +
      verschieden
        .slice(0, 3)
        .map((id, i) => zeichen(F, id, [80, 222, 218][i]!, [46, 50, 156][i]!, 42))
        .join(''),
  );
}

export const glasBild = (F: Lebensmittelliste, z: readonly Zutat[]): Html => roh(glas(F, z));
export const tellerBild = (F: Lebensmittelliste, z: readonly Zutat[], b: string, n = ''): Html =>
  roh(teller(F, z, b, n));

/** Bild zu einem Vorschlag: eigenes Foto, mitgeliefertes Foto oder Zeichnung */
export function pic(F: Lebensmittelliste, fotos: Record<string, string>, b: Vorschlag): Html {
  const eigenes = fotos[b.t.n];
  if (eigenes) return html`<img src="${eigenes}" alt="Dein Foto">`;
  if (b.t.img) return html`<img src="${fotoUrl(b.t.img)}" alt="">`;
  return b.type === 'meal' ? tellerBild(F, b.z, b.t.b ?? '', b.t.mine ? '' : b.t.n) : glasBild(F, b.z);
}

/** Kleines Vorschaubild eines Lebensmittels */
export function fth(F: Lebensmittelliste, id: string): Html {
  if (BILD[id]) return html`<span class="th"><svg viewBox="-8 -8 56 56" aria-hidden="true">${roh(form(id))}</svg></span>`;
  const f = F[id]!;
  if (f.img && !(id in FESTE_SYMBOLE)) return html`<span class="th e"><img src="${essenUrl(f.img)}" alt=""></span>`;
  return emo(id) === '🍽️' && !f.own
    ? html`<span class="th"><i class="blob" style="background:${f.col}"></i></span>`
    : html`<span class="th em" aria-hidden="true">${emo(id)}</span>`;
}

// Überall dieselben Symbole (Fluent Emoji, MIT) statt der je nach Handy anderen Geräte-Emoji
const PIC = /\p{Extended_Pictographic}/u;

function ersetzeEmoji(wurzel: Node): void {
  const teiler = new Intl.Segmenter('de', { granularity: 'grapheme' });
  const lauf = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
  const texte: Text[] = [];
  while (lauf.nextNode()) {
    const t = lauf.currentNode as Text;
    if (PIC.test(t.data) && t.parentElement && !t.parentElement.closest('svg,pre,script,option,textarea'))
      texte.push(t);
  }
  for (const t of texte) {
    const teile = document.createDocumentFragment();
    for (const { segment } of teiler.segment(t.data)) {
      if (EMOJI[segment]) {
        const bild = new Image();
        bild.src = emojiUrl(segment);
        bild.alt = '';
        bild.className = 'fe';
        teile.append(bild);
      } else teile.append(segment);
    }
    t.replaceWith(teile);
  }
}

export function beobachteEmoji(): void {
  new MutationObserver((m) =>
    m.forEach((x) =>
      x.addedNodes.forEach((n) => {
        if (n instanceof Element && n.isConnected) ersetzeEmoji(n);
      }),
    ),
  ).observe(document.body, { childList: true, subtree: true });
}
