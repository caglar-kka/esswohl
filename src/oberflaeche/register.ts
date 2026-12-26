// Die eine Stelle, an der Seiten und Fenster angemeldet werden
import { bewegung } from './fenster/bewegung';
import { eintragen } from './fenster/eintragen';
import { foto } from './fenster/foto';
import { gericht } from './fenster/gericht';
import { gewicht } from './fenster/gewicht';
import { meinPlan } from './fenster/meinPlan';
import { scannen } from './fenster/scannen';
import { sicherung } from './fenster/sicherung';
import { teilen } from './fenster/teilen';
import { trinken } from './fenster/trinken';
import { einkauf } from './seiten/einkauf';
import { einrichtung } from './seiten/einrichtung';
import { ideenSeite } from './seiten/ideen';
import { kochen } from './seiten/kochen';
import { rezeptSeite } from './seiten/rezept';
import { favoritenSeite } from './seiten/favoriten';
import { wochenplan } from './seiten/wochenplan';
import { heute } from './seiten/heute';
import { hilfe } from './seiten/hilfe';
import { uebungen } from './fenster/uebungen';
import { bewegungsSeite } from './seiten/bewegung';
import { datenschutz } from './seiten/datenschutz';
import { diabetes } from './seiten/diabetes';
import { fortschritt } from './seiten/fortschritt';
import { wissen } from './seiten/wissen';
import { tagebuch } from './seiten/tagebuch';
import { willkommen } from './seiten/willkommen';
import { registriere } from './steuerung';
import { tageswechsel } from './tageswechsel';

export const registriereAlles = (): void =>
  registriere(
    // Zuerst: am neuen Tag wird der erste Klick verworfen
    tageswechsel,
    willkommen, einrichtung, hilfe, meinPlan, sicherung,
    heute, tagebuch, eintragen, scannen, gericht, teilen, foto, bewegung, gewicht, trinken,
    ideenSeite, wochenplan, kochen, rezeptSeite, favoritenSeite, einkauf,
    fortschritt, bewegungsSeite, uebungen, wissen, diabetes, datenschutz,
  );
