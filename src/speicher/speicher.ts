// Speichern nach jeder Änderung, gebündelt. Nichts wird still überschrieben.
import { leererZustand, type Zustand } from '../zustand';
import type { Ablage, FotoAenderungen } from './ablage';
import { BILDDATEN, pruefeZustand } from './pruefen';

export type Problem = 'voll' | 'fehler' | 'konflikt' | 'neuer' | 'laden';

export const MELDUNGEN: Record<Problem, string> = {
  voll: 'Der Speicher ist voll. Deine letzte Änderung oder dein Foto ist noch nicht gespeichert. Mach Platz auf dem Gerät oder speichere jetzt eine Sicherung.',
  fehler: 'Speichern klappt gerade nicht. Deine letzte Änderung ist noch nicht gespeichert. Speichere zur Sicherheit eine Sicherung.',
  konflikt: 'Die App ist in einem zweiten Fenster offen und wurde dort geändert. Lade neu, damit nichts verloren geht.',
  neuer: 'Deine Daten stammen von einer neueren Fassung der App. Bitte lade die Seite neu. Bis dahin wird nichts gespeichert.',
  laden: 'Deine gespeicherten Daten lassen sich gerade nicht öffnen. Damit nichts überschrieben wird, speichert die App jetzt nicht.',
};

export interface Geladen {
  daten: Zustand;
  fotos: Record<string, string>;
}

export class Speicher {
  private stand = 0;
  private offen = false;
  private gesperrt = false;
  private lauf: Promise<void> | null = null;
  private fotos: FotoAenderungen = {};
  private problem: Problem | null = null;

  constructor(
    private readonly ablage: Ablage,
    private readonly daten: () => Zustand,
    private readonly melde: (p: Problem | null) => void = () => {},
    private readonly gespeichert: () => void = () => {},
  ) {}

  /** Gibt es Änderungen, die noch nicht geschrieben sind? */
  get wartet(): boolean {
    return this.offen || this.lauf !== null;
  }

  private setze(p: Problem | null): void {
    if (p === this.problem) return;
    this.problem = p;
    this.melde(p);
  }

  async laden(): Promise<Geladen> {
    const leer = { daten: leererZustand(), fotos: {} };
    try {
      const inhalt = await this.ablage.lesen();
      this.stand = inhalt.stand;
      this.gesperrt = false;
      this.setze(null);
      if (inhalt.daten === null) return leer;
      const { daten, repariert } = pruefeZustand(inhalt.daten, false);
      if (repariert) await this.ablage.aufheben(inhalt.daten);
      const fotos = Object.fromEntries(Object.entries(inhalt.fotos).filter(([, b]) => BILDDATEN.test(b)));
      return { daten, fotos };
    } catch (e) {
      this.gesperrt = true;
      this.setze(e instanceof Error && e.message === 'neuere Version' ? 'neuer' : 'laden');
      return leer;
    }
  }

  /** Nach jeder Änderung aufrufen. Mehrere Änderungen direkt hintereinander werden einmal geschrieben. */
  speichern(): void {
    this.offen = true;
    if (this.gesperrt || this.lauf) return;
    this.lauf = Promise.resolve().then(() => this.schreibe());
  }

  foto(name: string, bild: string | null): void {
    this.fotos[name] = bild;
    this.speichern();
  }

  private async schreibe(): Promise<void> {
    try {
      while (this.offen && !this.gesperrt) {
        this.offen = false;
        const fotos = this.fotos;
        this.fotos = {};
        try {
          const ergebnis = await this.ablage.schreiben(this.stand, structuredClone(this.daten()), fotos);
          if (ergebnis === 'konflikt') {
            this.gesperrt = true;
            this.offen = true;
            this.setze('konflikt');
          } else {
            this.stand++;
            this.setze(null);
            this.gespeichert();
          }
        } catch (e) {
          // Beim nächsten Speichern noch einmal versuchen
          this.fotos = { ...fotos, ...this.fotos };
          const voll = e instanceof Error && e.name === 'QuotaExceededError';
          if (voll && (await this.schreibeOhneNeueFotos())) {
            // Kamen inzwischen Änderungen dazu, läuft die Schleife weiter. Sonst warten nur noch die Fotos.
            if (this.offen) continue;
          }
          this.offen = true;
          this.setze(voll ? 'voll' : 'fehler');
          return;
        }
      }
    } finally {
      this.lauf = null;
    }
  }

  /** Ein zu großes Foto soll die Texteinträge nicht aufhalten. Löschungen gehen mit, sie schaffen Platz. */
  private async schreibeOhneNeueFotos(): Promise<boolean> {
    const alle = Object.entries(this.fotos);
    if (alle.every(([, bild]) => bild === null)) return false;
    const weg = Object.fromEntries(alle.filter(([, bild]) => bild === null));
    try {
      if ((await this.ablage.schreiben(this.stand, structuredClone(this.daten()), weg)) !== 'ok') return false;
    } catch {
      return false;
    }
    for (const name of Object.keys(weg)) if (this.fotos[name] === null) delete this.fotos[name];
    this.stand++;
    this.gespeichert();
    return true;
  }

  async fertig(): Promise<void> {
    await this.lauf;
  }

  /** Alles ersetzen. Bei einem Fehler bleibt der alte Stand, der Fehler geht an den Aufrufer. */
  async ersetze(daten: Zustand, fotos: Record<string, string>): Promise<void> {
    await this.fertig();
    this.stand = await this.ablage.ersetzen(daten, fotos);
    this.offen = false;
    this.fotos = {};
    this.gesperrt = false;
    this.setze(null);
    this.gespeichert();
  }
}
