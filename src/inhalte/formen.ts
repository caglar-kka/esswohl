// Feste Symbole und eigene Zeichnungen, 40 x 40.
// Feste Symbole. Leer ('') bei Lebensmitteln = Farbkreis in Zutatenfarbe, bei Gerichten = Teller aus den Zutaten.
// Vorrang vor F[id].img, EMO und DISH. Mit "id in FIXE" prüfen, nicht mit ||, sonst greift bei '' wieder das alte Bild.
export const FESTE_SYMBOLE: Record<string, string> = {
// Nüsse, Kerne, Samen
'walnuesse':'','haselnuesse':'','mandeln-gemahlen':'','cashewkerne':'','pistazien':'','pekannuesse':'','macadamianuesse':'',
'leinsamen-geschrotet':'','chiasamen':'','kuerbiskerne':'','sesam':'','weizenkeime':'',
// Getreide
'haferflocken':'','dinkelflocken':'','haferkleie':'','hirseflocken':'','gepuffter-amaranth':'','mehl':'','couscous':'','bulgur':'','quinoa':'',
'knaeckebrot':'','broetchen':'','spaetzle':'','gnocchi':'','reisnudeln':'','lasagne':'',
// Öle, Süßes, Würze
'rapsoel':'','leinoel':'','walnussoel':'','ahornsirup':'','zucker':'','vanillezucker':'','sojasauce':'','bruehe':'','pesto':'','limettensaft':'',
// Obst
'himbeeren':'','brombeeren':'','rote-johannisbeeren':'','cranberries':'','getrocknete-cranberries':'','pflaume':'','trockenpflaumen':'','apfelmus-ungesuesst':'','getrocknete-aprikosen':'',
// Gemüse und Hülsenfrüchte
'zucchini':'','blumenkohl':'','lauch':'','stangensellerie':'','rotkohl':'','sauerkraut':'','kuerbis-gekocht':'',
'kichererbsen':'','linsen':'','linsen-gekocht':'','weisse-bohnen':'','tofu':'','raeuchertofu':'','seidentofu':'','hummus':'',
'pueree':'','chips':'',
// Fleisch und Ei
'schinken':'','pute':'','schnitzel':'','ruehrei':'🍳',
// Milchprodukte (bisher leere blaue Schale oder gelber Lochkäse)
'naturjoghurt-3-5':'','naturjoghurt-1-5':'','joghurt-10':'','laktosefreier-naturjoghurt':'','sojajoghurt-natur':'','speisequark-20':'','magerquark':'','skyr-natur':'',
'koerniger-frischkaese':'','frischkaese-natur':'','ricotta':'','mozzarella':'','feta':'','halloumi':'','saure-sahne':'',
// Getränke
'kakaogetraenk':'','schwarzer-tee-aufgebrueht':''
};
export const FESTE_GERICHTE: Record<string, string> = {
// Salatschüssel, Sandwich oder Nudelteller, obwohl etwas anderes auf dem Teller liegt
'Käsespätzle mit Salat':'','Schnitzel mit Kartoffeln und Salat':'','Käsebrot mit Gurkensalat':'🍞','Quarkbrot mit Konfitüre':'🍞',
'Knäckebrot mit Thunfischcreme':'','Caprese mit Brot':'','Reisnudeln mit Garnelen':'🍜','Spätzle mit Linsen':'','Linsen mit Paprika':'',
'Lachs-Bowl mit Reis':'','Hähnchen-Bowl mit Quinoa':'','Burrito-Bowl':'','Quesadilla mit Bohnen':'','Tofu-Rührei mit Brot':'','Tofu-Rührei mit Spinat':'',
// Bisher leere blaue Schale
'Chia-Pudding mit Mango':'','Hirsebrei mit Beeren und Cashew':'','Quinoa-Brei mit Apfel und Zimt':'','Skyr mit Beeren und Kürbiskernen':'','Amaranth-Müsli mit Banane':'',
'Milchreis mit Mandeldrink und Himbeeren':'','Haferbrei mit Pflaumen':'','Haferbrei mit Beeren':'','Skyr mit Banane und Mandeln':'','Quark mit Apfel und Zimt':'',
'Hafer mit Sojajoghurt und Erdbeeren':'','Hirsebrei mit Birne':'','Overnight Oats mit Heidelbeeren':'','Schoko-Haferbrei mit Banane':'','Bircher Müsli':'',
'Joghurt mit Mango und Kokos':'','Quark mit Himbeeren und Nüssen':'','Hüttenkäse mit Pfirsich':'','Erdnuss-Haferbrei':'','Granola-Schale mit Joghurt':'','Milchreis mit Kirschen':''
};

// Eigene kleine Zeichnungen (40 x 40) für alles, wofür es kein passendes freies Emoji gibt
const PUNKTE = (l: number[][], r: number, c: string): string =>
  l.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
type Zeichnung = (c: string, i: string, k: string) => string;
const FORM: Record<string, Zeichnung> = {
becher:c=>`<path d="M7 13h26l-3 21a3 3 0 0 1-3 2H13a3 3 0 0 1-3-2z" fill="#fff" stroke="#c9b8ac"/><path d="M8.500 22h23l-1.300 8H9.800z" fill="#8fb8d8"/><ellipse cx="20" cy="13" rx="14" ry="5" fill="#fff" stroke="#c9b8ac"/><path d="M9 13c2-5 7-3 9-6 2 3 1 4 4 4s6-1 9 2c-3 4-19 4-22 0z" fill="${c}" stroke="#d9cbbd" stroke-width=".7"/>`,
schale:c=>`<path d="M6 20c1-8 8-12 14-12s13 4 14 12z" fill="${c}"/>${PUNKTE([[13,15],[19,11],[25,14],[17,17],[23,18],[29,18]],1.4,'#0002')}<path d="M4 19h32c0 10-7 16-16 16S4 29 4 19z" fill="#d9713f"/><path d="M4 19h32l-.4 3H4.400z" fill="#fff" opacity=".35"/>`,
flasche:c=>`<path d="M16 9h8v5c0 3 5 4 5 9v12a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V23c0-5 5-6 5-9z" fill="${c}"/><rect x="15" y="3" width="10" height="6" rx="1.500" fill="#6b4a35"/><rect x="11" y="23" width="18" height="8" fill="#fff" opacity=".85"/>`,
glas:c=>`<path d="M9 6h22l-3 29H12z" fill="#fff" stroke="#b9cbd6"/><path d="M10 13h20l-2.200 21H12.200z" fill="${c}"/>`,
beeren:c=>`${PUNKTE([[13,17],[26,16],[20,26],[10,27],[30,27]],7.5,c)}${PUNKTE([[11,15],[24,14],[18,24],[8,25],[28,25]],1.8,'#fff8')}<path d="M20 11c0-5 4-7 8-7-1 5-4 7-8 7z" fill="#5f9e3e"/>`,
himbeere:c=>`<path d="M20 9c8 0 13 5 11 13-1 7-7 13-11 13S10 29 9 22C7 14 12 9 20 9z" fill="${c}"/>${PUNKTE([[14,15],[20,14],[26,15],[12,21],[17,20],[23,20],[28,21],[15,26],[20,26],[25,26],[20,31]],2.6,'#fff3')}<path d="M10 9c4-2 7-1 10-6 3 5 6 4 10 6-5 4-15 4-20 0z" fill="#5f9e3e"/>`,
frucht:c=>`<circle cx="20" cy="23" r="13" fill="${c}"/><ellipse cx="15" cy="18" rx="4" ry="3" fill="#fff" opacity=".4"/><path d="M20 11c0-5 5-7 10-6-1 5-5 7-10 6z" fill="#5f9e3e"/>`,
halb:(c,i,k)=>`<circle cx="20" cy="21" r="15" fill="${c}"/><circle cx="20" cy="21" r="12" fill="${i}"/>${PUNKTE([[16,17],[24,17],[20,21],[15,24],[25,24],[20,27]],1.9,k)}`,
kerne:c=>`<g fill="${c}" stroke="#0002"><ellipse cx="14" cy="15" rx="8" ry="5.500" transform="rotate(-35 14 15)"/><ellipse cx="27" cy="17" rx="8" ry="5.500" transform="rotate(30 27 17)"/><ellipse cx="19" cy="28" rx="8.500" ry="5.500" transform="rotate(-8 19 28)"/></g><g fill="none" stroke="#fff7" stroke-width="1.500" stroke-linecap="round"><path d="m10 16 6-5M23 13l7 5M14 27l9-1"/></g>`,
stange:c=>`<rect x="14" y="2" width="12" height="36" rx="6" fill="${c}" transform="rotate(42 20 20)"/><path d="M12 24 25 11M16 29l13-13" stroke="#fff6" stroke-width="1.800" stroke-linecap="round"/>`,
lauch:c=>`<g transform="rotate(35 20 20)"><path d="M15 38V17L8 3l9 8 3-9 3 9 9-8-7 14v21z" fill="${c}"/><path d="M15 24h10v12a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z" fill="#f4f3df"/></g>`,
kohl:c=>`<circle cx="20" cy="21" r="15" fill="${c}"/><g fill="none" stroke="#fff8" stroke-width="1.600" stroke-linecap="round"><path d="M20 35c-1-9-1-17 0-27M20 28c-5-2-9-6-10-11M20 28c5-2 9-6 10-11M20 18c-3-1-5-3-6-6M20 18c3-1 5-3 6-6"/></g>`,
blume:c=>`<path d="M9 23c-2 9 5 14 11 14s13-5 11-14z" fill="#7fae55"/><g fill="${c}" stroke="#d8cfae" stroke-width=".8"><circle cx="12" cy="20" r="6"/><circle cx="28" cy="20" r="6"/><circle cx="16" cy="13" r="6"/><circle cx="25" cy="13" r="6"/><circle cx="20" cy="21" r="7"/></g>`,
block:c=>`<path d="m5 15 14-7 16 6-14 8z" fill="${c}"/><path d="m5 15 16 7v13L5 27z" fill="color-mix(in srgb,${c} 88%,#6b4a35)"/><path d="m21 22 14-8v12l-14 9z" fill="color-mix(in srgb,${c} 76%,#6b4a35)"/>`,
kugel:c=>`<circle cx="16" cy="23" r="12" fill="${c}" stroke="#d6c8b8"/><circle cx="29" cy="15" r="8" fill="${c}" stroke="#d6c8b8"/><ellipse cx="12" cy="18" rx="4" ry="2.500" fill="#fff"/>`,
scheibe:c=>`<ellipse cx="17" cy="25" rx="14" ry="10" fill="color-mix(in srgb,${c} 80%,#7a3b2a)"/><ellipse cx="22" cy="17" rx="14" ry="10" fill="${c}"/><path d="M13 16c4-5 13-5 17 0" fill="none" stroke="#fff9" stroke-width="2" stroke-linecap="round"/>`,
broetchen:c=>`<ellipse cx="20" cy="22" rx="16" ry="12" fill="${c}"/><path d="M9 19c6-6 16-6 22 0" fill="none" stroke="#f3dcb4" stroke-width="3" stroke-linecap="round"/>`,
knaecke:c=>`<rect x="5" y="9" width="30" height="22" rx="3" fill="${c}"/>${PUNKTE([[11,15],[17,15],[23,15],[29,15],[14,20],[20,20],[26,20],[11,25],[17,25],[23,25],[29,25]],1.3,'#0004')}`,
glasdose:c=>`<rect x="9" y="11" width="22" height="25" rx="4" fill="#fff" stroke="#b9cbd6"/><rect x="11" y="16" width="18" height="18" rx="3" fill="${c}"/><rect x="8" y="5" width="24" height="7" rx="2" fill="#c08a4e"/>`,
auflauf:c=>`<path d="M5 13h30v20H5z" fill="#f0cf6a"/><path d="M5 17h30v4H5zM5 25h30v4H5z" fill="${c}"/><path d="M5 13c5-4 9 1 14-2s10-1 16 2v3c-5 3-8-1-12 1s-9 1-18-1z" fill="#f7e3a0"/>`};
export const BILD: Record<string, string[]> = {};
for (const [f, l] of Object.entries({
becher:'naturjoghurt-3-5 naturjoghurt-1-5 joghurt-10 laktosefreier-naturjoghurt sojajoghurt-natur speisequark-20 magerquark skyr-natur koerniger-frischkaese frischkaese-natur ricotta seidentofu saure-sahne:#fffdf8',
schale:'haferflocken dinkelflocken haferkleie hirseflocken weizenkeime:#e3c48c,leinsamen-geschrotet:#a0703f,chiasamen:#6d6470,sesam:#efdcae,gepuffter-amaranth:#f0dfb4,mehl:#fbf6ea,zucker vanillezucker:#ffffff,couscous:#e9c97c,bulgur:#d9ae62,quinoa:#e6d3a3,spaetzle:#f0cf6a,gnocchi:#f0dc9c,reisnudeln:#f3eee0,pueree:#f2dc8c,linsen linsen-gekocht:#a8643a,kichererbsen:#dcb878,weisse-bohnen:#efe6cf,hummus:#e3c68e,sauerkraut:#e6dfa6,apfelmus-ungesuesst:#e6c86e',
flasche:'rapsoel:#e5b92f,leinoel:#c9962a,walnussoel:#b98a3c,ahornsirup:#a4561f,sojasauce:#4a2a1a,limettensaft:#a9cf4a',
glas:'kakaogetraenk:#9a5530,schwarzer-tee-aufgebrueht:#b5651d',glasdose:'pesto:#5d8a33,bruehe:#d9b84a',
beeren:'rote-johannisbeeren:#c8102e,cranberries:#a4133c,getrocknete-cranberries:#7d1230',himbeere:'himbeeren:#d92b6a,brombeeren:#4a1f4f',
frucht:'pflaume:#6e2c6b,kaki:#f47b20,rote-bete-gekocht:#8e1b4e',
kerne:'walnuesse:#b07a45,haselnuesse:#9c5f2e,mandeln-gemahlen:#c99a63,cashewkerne:#ead2a4,pistazien:#9fb35a,pekannuesse:#8a4d26,macadamianuesse:#e8d5ad,kuerbiskerne:#6f8f3f,datteln:#7a4522,trockenpflaumen:#4b2142,getrocknete-aprikosen:#e08a2b,getrocknete-feigen:#8a5a44,chips:#eec04a',
stange:'zucchini:#5f9440,stangensellerie:#9ccc7c,zimt-gemahlen:#9a5a2c',lauch:'lauch:#6fa04a',kohl:'rotkohl:#7b2d5e',blume:'blumenkohl:#f6f0dc',
block:'tofu:#f3ead6,raeuchertofu:#c79a62,feta:#fbf9f4,halloumi:#f2e2b6,kuerbis-gekocht:#e8871e',kugel:'mozzarella:#fdfaf4',
scheibe:'pute:#efc4ae,schinken:#e9a7a0,schnitzel:#c98a35',broetchen:'broetchen:#a9713a',knaeckebrot:'',knaecke:'knaeckebrot:#b9854a',auflauf:'lasagne:#cf4a2f'}))
 for(const g of (l as string).split(',').filter(Boolean)){const [ids = '', c] = g.split(':');for (const id of ids.split(' ')) BILD[id] = c === undefined ? [f] : [f, c]; }
Object.assign(BILD,{papaya:['halb','#ff9a4d','#ff7a3a','#3a2a22'],'maracuja-passionsfrucht':['halb','#6b3558','#f2b705','#2f2a1c'],granatapfel:['halb','#b11e3a','#f6dccb','#c4173a'],'frische-feigen':['halb','#6a3557','#e58a8a','#f7dca0'],guave:['halb','#a9c25a','#f28b82','#f7e6c4']});
export const form = (id: string): string => {
  const [f = '', c = '', i = '', k = ''] = BILD[id] ?? [];
  return FORM[f]?.(c, i, k) ?? '';
};
