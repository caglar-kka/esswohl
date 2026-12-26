// Wo die Daten liegen: IndexedDB. Die Schnittstelle erlaubt Tests ohne Browser.

export interface Inhalt {
  /** Zähler, der bei jedem Schreiben steigt. So fällt ein zweites Fenster auf. */
  stand: number;
  daten: unknown;
  fotos: Record<string, string>;
}

export type FotoAenderungen = Record<string, string | null>;

export interface Ablage {
  lesen(): Promise<Inhalt>;
  /** Schreibt nur, wenn seit dem letzten Lesen niemand anderes geschrieben hat. */
  schreiben(erwartet: number, daten: unknown, fotos: FotoAenderungen): Promise<'ok' | 'konflikt'>;
  /** Ersetzt alles (Sicherung laden, alles löschen), ganz oder gar nicht. Liefert den neuen Zähler. */
  ersetzen(daten: unknown, fotos: Record<string, string>): Promise<number>;
  /** Kopie von Daten, die beim Laden repariert werden mussten */
  aufheben(daten: unknown): Promise<void>;
}

const DATEN = 'daten';
const FOTOS = 'fotos';

const fertig = (t: IDBTransaction): Promise<void> =>
  new Promise((ok, nein) => {
    t.oncomplete = () => ok();
    t.onabort = () => nein(t.error ?? new Error('Abgebrochen'));
  });

export class IdbAblage implements Ablage {
  private db: Promise<IDBDatabase> | null = null;

  constructor(private readonly name = 'esswohl') {}

  private oeffne(): Promise<IDBDatabase> {
    this.db ??= new Promise<IDBDatabase>((ok, nein) => {
      const a = indexedDB.open(this.name, 1);
      a.onupgradeneeded = () => {
        a.result.createObjectStore(DATEN);
        a.result.createObjectStore(FOTOS);
      };
      a.onsuccess = () => {
        const vergiss = () => (this.db = null);
        a.result.onversionchange = () => {
          vergiss();
          a.result.close();
        };
        // Der Browser kann die Verbindung selbst schließen, zum Beispiel nach langer Pause
        a.result.onclose = vergiss;
        ok(a.result);
      };
      a.onerror = () => nein(a.error);
    }).catch((e: unknown) => {
      this.db = null;
      throw e;
    });
    return this.db;
  }

  /** Ist die Verbindung abgerissen, wird einmal neu geöffnet */
  private async transaktion(namen: string | string[], art: IDBTransactionMode): Promise<IDBTransaction> {
    try {
      return (await this.oeffne()).transaction(namen, art);
    } catch (e) {
      if (!(e instanceof Error) || e.name !== 'InvalidStateError') throw e;
      this.db = null;
      return (await this.oeffne()).transaction(namen, art);
    }
  }

  async lesen(): Promise<Inhalt> {
    const t = await this.transaktion([DATEN, FOTOS], 'readonly');
    const satz = t.objectStore(DATEN).get('zustand');
    const namen = t.objectStore(FOTOS).getAllKeys();
    const bilder = t.objectStore(FOTOS).getAll();
    await fertig(t);
    const s = satz.result as { stand: number; daten: unknown } | undefined;
    const fotos = Object.fromEntries(namen.result.map((n, i) => [String(n), bilder.result[i] as string]));
    return { stand: s?.stand ?? 0, daten: s?.daten ?? null, fotos };
  }

  async schreiben(erwartet: number, daten: unknown, fotos: FotoAenderungen): Promise<'ok' | 'konflikt'> {
    const t = await this.transaktion([DATEN, FOTOS], 'readwrite');
    const ende = fertig(t);
    let konflikt = false;
    const lesen = t.objectStore(DATEN).get('zustand');
    lesen.onsuccess = () => {
      try {
        if (((lesen.result as { stand: number } | undefined)?.stand ?? 0) !== erwartet) {
          konflikt = true;
          return;
        }
        t.objectStore(DATEN).put({ stand: erwartet + 1, daten }, 'zustand');
        for (const [name, bild] of Object.entries(fotos)) {
          if (bild === null) t.objectStore(FOTOS).delete(name);
          else t.objectStore(FOTOS).put(bild, name);
        }
      } catch {
        t.abort();
      }
    };
    await ende;
    return konflikt ? 'konflikt' : 'ok';
  }

  async ersetzen(daten: unknown, fotos: Record<string, string>): Promise<number> {
    const t = await this.transaktion([DATEN, FOTOS], 'readwrite');
    const ende = fertig(t);
    let stand = 0;
    const lesen = t.objectStore(DATEN).get('zustand');
    lesen.onsuccess = () => {
      try {
        stand = ((lesen.result as { stand: number } | undefined)?.stand ?? 0) + 1;
        const d = t.objectStore(DATEN);
        d.clear();
        d.put({ stand, daten }, 'zustand');
        const f = t.objectStore(FOTOS);
        f.clear();
        for (const [name, bild] of Object.entries(fotos)) f.put(bild, name);
      } catch {
        t.abort();
      }
    };
    await ende;
    return stand;
  }

  async aufheben(daten: unknown): Promise<void> {
    const t = await this.transaktion(DATEN, 'readwrite');
    t.objectStore(DATEN).put(daten, 'vor-reparatur');
    await fertig(t);
  }
}
