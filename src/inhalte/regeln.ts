// Festgelegte Texte und Werte, nur bewusst ändern.

export const ALLERGIEN: Record<string, readonly string[]> = {Milch:['milch'],Gluten:['weizen','hafer','gluten'],Nüsse:['walnuesse','haselnuesse','mandeln','cashew','pistazie','pekannuss','macadamia','schalenfruechte','erdnuesse'],Erdnüsse:['erdnuesse'],Soja:['soja'],Ei:['eier'],Fisch:['fische'],Meeresfrüchte:['krebstiere'],Sesam:['sesam'],Sellerie:['sellerie']};

export const ERNAEHRUNG: Record<'alles' | 'vegetarisch' | 'vegan', readonly string[]> = {alles:[],vegetarisch:['fleisch','fische','krebstiere'],vegan:['fleisch','fische','krebstiere','milch','eier','honig']};

/** Diabetes: Zuckerreiches und Weißmehl kommt nicht in die Vorschläge. */
export const MEIDE: ReadonlySet<string> = new Set(
  'honig ahornsirup zucker vanillezucker konfituere nuss-nougat-creme orangensaft apfelsaft ananassaft kirschsaft traubensaft moehrensaft rote-bete-saft kokoswasser cola apfelschorle kakaogetraenk vanilleeis schokoladeneis erdbeereis zitronensorbet milchschokolade zartbitterschokolade cornflakes knuspermuesli datteln rosinen trockenpflaumen getrocknete-aprikosen getrocknete-feigen getrocknete-cranberries apfelmus-ungesuesst haferdrink reisdrink croissant toast mischbrot fladenbrot wrap mehl gnocchi spaetzle reis reis-gekocht reisnudeln mienudeln nudeln-hell nudeln-hell-gekocht couscous gepuffter-amaranth pueree pommes pommes-ofen chips pizza doener currywurst burger lasagne haehnchen-paniert schnitzel'.split(' '),
);

export const SAUER: readonly string[] = ['ananas','ananassaft','kiwi','papaya'];

/** Höchstmenge je Portion in Gramm. */
export const HOECHSTMENGE: Record<string, number> = {'leinsamen-geschrotet':15,chiasamen:35,ei:220,tofu:300,raeuchertofu:200,feta:150,halloumi:150,'lachs-geraeuchert':150};

export const GESCHMACK: Record<string, string> = {schokoladig:'Schokolade',beerig:'Beeren',fruchtig:'Obst',tropisch:'Tropisch',nussig:'Nuss',cremig:'Cremig',frisch:'Frisch und leicht',kaffee:'Kaffee',gruen:'Grün'};

export const KUECHE: Record<string, string> = {d:'Hausmannskost',m:'Italien und Mittelmeer',o:'Türkisch und orientalisch',a:'Asiatisch',x:'Mexiko und USA',s:'Süßes Frühstück',h:'Herzhaftes Frühstück'};

/** Faktor, Symbol, Titel, Erklärung */
export const ALLTAG: readonly (readonly [number, string, string, string])[] = [[1.4,'home','Ich sitze viel','Büro, Auto, Sofa'],[1.6,'foot','Teils sitzen, teils gehen','Haushalt, Schule, etwas Bewegung'],[1.8,'up','Viel auf den Beinen','Verkauf, Pflege, Handwerk']];
