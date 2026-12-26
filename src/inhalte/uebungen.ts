// Kraftübungen. Festgelegte Texte, nur bewusst ändern.
// Figuren: Linien im Feld 100 x 100, h = Kopf, o = Möbel und Wand, p = Flaschen.
export interface Pose {
  h: number[];
  l: number[][];
  o?: number[][];
  p?: number[][];
}

export interface Uebung {
  /** Name */
  n: string;
  /** wofür */
  w: string;
  k?: number;
  f?: number;
  /** so geht es */
  t: string;
  /** leichter */
  e: string;
  a: Pose;
  b: Pose;
}
const st: Pose = {h:[50,14],l:[[50,22,50,54],[50,54,47,74,47,94],[50,54,53,74,53,94],[50,28,46,42,48,56]]};
const chair = [[34,62,60,62],[36,62,36,94],[58,62,58,94],[34,62,34,32]];
export const UEBUNG: Readonly<Record<string, Uebung>> = {
 sitzmarsch:{n:'Marschieren im Sitzen',w:'Macht dich warm',t:'Setz dich gerade hin. Heb abwechselnd die Knie und schwing die Arme mit.',e:'Heb die Füße nur wenig an.',a:{o:chair,h:[46,18],l:[[46,26,46,60],[46,60,68,62,68,93],[46,32,56,46]]},b:{o:chair,h:[46,18],l:[[46,26,46,60],[46,60,68,62,68,93],[46,60,70,46,74,72],[46,32,60,38]]}},
 aufstehen:{n:'Vom Stuhl aufstehen',w:'Beine und Po',k:1,t:'Steh langsam auf und setz dich langsam wieder hin. Der Stuhl muss fest stehen.',e:'Stütz dich mit den Händen ab.',a:{o:chair,h:[46,18],l:[[46,26,46,60],[46,60,68,62,68,93],[46,32,68,42]]},b:{o:chair,h:[70,14],l:[[70,22,70,54],[70,54,70,74,70,94],[70,28,82,42]]}},
 wand:{n:'Liegestütz an der Wand',w:'Brust, Schultern und Arme',k:1,t:'Hände schulterbreit an die Wand. Beug die Arme, drück dich wieder weg. Der Körper bleibt gerade.',e:'Stell dich näher an die Wand.',a:{o:[[90,6,90,95]],h:[57,18],l:[[54,27,47,58,40,94],[54,31,88,33]]},b:{o:[[90,6,90,95]],h:[76,23],l:[[70,32,56,60,40,94],[70,36,78,50,88,36]]}},
 waden:{n:'Auf die Zehenspitzen',w:'Waden und Gleichgewicht',k:1,t:'Halt dich am Stuhl fest. Heb die Fersen langsam hoch und senk sie wieder.',e:'Geh nur halb hoch.',a:{o:[[72,50,72,94],[72,50,88,50]],h:[46,16],l:[[46,24,46,56],[46,56,46,92,54,94],[46,30,70,50]]},b:{o:[[72,50,72,94],[72,50,88,50]],h:[46,8],l:[[46,16,46,48],[46,48,46,84,54,94],[46,22,70,50]]}},
 druecken:{n:'Flaschen hochdrücken',w:'Schultern und Arme',k:1,t:'Nimm zwei volle Wasserflaschen. Drück sie über den Kopf und senk sie bis zu den Schultern.',e:'Nimm leichtere Flaschen.',f:1,a:{h:[50,18],l:[[50,26,50,58],[50,58,44,94],[50,58,56,94],[50,31,32,42,32,26],[50,31,68,42,68,26]],p:[[32,22],[68,22]]},b:{h:[50,22],l:[[50,30,50,60],[50,60,44,94],[50,60,56,94],[50,34,38,24,36,9],[50,34,62,24,64,9]],p:[[36,6],[64,6]]}},
 einbein:{n:'Auf einem Bein stehen',w:'Gleichgewicht, schützt vor Stürzen',k:1,t:'Halt dich mit einer Hand am Stuhl fest. Heb einen Fuß an und bleib ruhig stehen. Dann wechseln.',e:'Mit beiden Händen festhalten.',a:{o:[[72,50,72,94],[72,50,88,50]],h:[46,16],l:[[46,24,46,56],[46,56,46,94],[46,30,70,50]]},b:{o:[[72,50,72,94],[72,50,88,50]],h:[46,16],l:[[46,24,46,56],[46,56,46,94],[46,56,32,68,22,84],[46,30,70,50]]}},
 marsch:{n:'Marschieren am Platz',w:'Macht dich warm',t:'Geh zügig auf der Stelle. Knie hoch, Arme mitschwingen.',e:'Knie weniger hoch heben.',a:st,b:{h:[50,14],l:[[50,22,50,54],[50,54,48,74,48,94],[50,54,68,56,66,78],[50,28,40,42,52,46],[50,28,58,42,68,34]]}},
 kniebeuge:{n:'Kniebeuge',w:'Beine und Po',k:1,t:'Füße schulterbreit. Schieb den Po nach hinten, als würdest du dich setzen. Fersen bleiben am Boden.',e:'Stell einen Stuhl hinter dich.',a:st,b:{h:[58,28],l:[[54,38,40,66],[40,66,63,72,54,94],[54,42,80,44]]}},
 rudern:{n:'Rudern mit Flaschen',w:'Rücken und Arme',k:1,t:'Beug dich mit geradem Rücken vor. Zieh die Flaschen zum Bauch und lass sie langsam sinken.',e:'Eine Hand am Stuhl abstützen.',a:{h:[80,32],l:[[72,38,42,54],[42,54,52,74,46,94],[70,40,70,68]],p:[[70,72]]},b:{h:[80,32],l:[[72,38,42,54],[42,54,52,74,46,94],[70,40,52,34,58,54]],p:[[60,57]]}},
 bruecke:{n:'Brücke',w:'Po und Rücken',k:1,t:'Leg dich auf den Rücken, Füße aufstellen. Heb das Becken und senk es langsam.',e:'Heb das Becken nur ein wenig.',a:{h:[14,84],l:[[23,88,52,89],[52,89,68,62,76,93],[25,91,48,93]]},b:{h:[14,84],l:[[23,88,50,68],[50,68,70,60,76,93],[25,91,48,93]]}},
 schritt:{n:'Ausfallschritt',w:'Beine und Gleichgewicht',k:1,t:'Mach einen großen Schritt nach vorn und geh tief. Dann die Seite wechseln.',e:'Halt dich an der Wand fest.',a:st,b:{h:[46,20],l:[[46,28,46,60],[46,60,68,64,68,94],[46,60,36,86,18,93],[46,34,54,48]]}},
 liege:{n:'Liegestütz auf den Knien',w:'Brust, Arme und Bauch',k:1,t:'Knie auf den Boden, Hände unter die Schultern. Senk den Oberkörper und drück dich hoch.',e:'Mach sie an der Wand.',a:{h:[80,48],l:[[70,55,42,72,22,91,8,82],[70,56,72,92]]},b:{h:[82,74],l:[[72,79,44,83,22,91,8,82],[72,80,60,76,72,92]]}},
 plank:{n:'Unterarmstütz',w:'Bauch und Rücken',k:1,t:'Stütz dich auf Unterarme und Zehen. Halt den Körper gerade und atme weiter.',e:'Setz die Knie ab.',a:{h:[84,64],l:[[74,70,42,80,10,92],[74,71,74,92,90,92]]},b:{h:[84,64],l:[[74,70,42,80,10,92],[74,71,74,92,90,92]]}}
};
