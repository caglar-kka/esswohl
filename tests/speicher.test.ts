import { describe, expect, it } from 'vitest';
import { erstelleKontext } from '../src/kern/kontext';
import { makeWeek } from '../src/kern/woche';
import { entry } from '../src/kern/mengen';
import { html } from '../src/oberflaeche/html';
import type { Ablage, FotoAenderungen, Inhalt } from '../src/speicher/ablage';
import { pruefeZustand } from '../src/speicher/pruefen';
import { erstelleSicherung, leseSicherung } from '../src/speicher/sicherung';
import { Speicher, type Problem } from '../src/speicher/speicher';
import { leererZustand, type Zustand } from '../src/zustand';
import { person } from './hilfen';

class TestAblage implements Ablage {
  inhalt: Inhalt = { stand: 0, daten: null, fotos: {} };
  voll = false;
  geschrieben = 0;
  aufgehoben: unknown = null;
  async lesen(): Promise<Inhalt> {
    return structuredClone(this.inhalt);
  }
  async schreiben(erwartet: number, daten: unknown, fotos: FotoAenderungen): Promise<'ok' | 'konflikt'> {
    if (this.voll) throw Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
    if (erwartet !== this.inhalt.stand) return 'konflikt';
    this.geschrieben++;
    const neu = { ...this.inhalt.fotos };
    for (const [n, b] of Object.entries(fotos)) {
      if (b === null) delete neu[n];
      else neu[n] = b;
    }
    this.inhalt = { stand: erwartet + 1, daten, fotos: neu };
    return 'ok';
  }
  async ersetzen(daten: unknown, fotos: Record<string, string>): Promise<number> {
    this.inhalt = { stand: this.inhalt.stand + 1, daten, fotos };
    return this.inhalt.stand;
  }
  async aufheben(daten: unknown): Promise<void> {
    this.aufgehoben = daten;
  }
}

const FOTO = 'data:image/jpeg;base64,AAAA';

function beispiel(): Zustand {
  const z = leererZustand();
  z.eingerichtet = true;
  z.u = person({ dia: 't2', med: 'nein', like: ['brokkoli'] });
  const k = erstelleKontext(z.u);
  z.week = makeWeek(k, { heute: new Date(2026, 0, 5), zuHause: [], zweimal: true, personen: 1, zufall: () => 0.3 });
  z.log['2026-01-05'] = { fr: [entry(z.week.days[0]!.fr!)] };
  z.w = [{ d: '2026-01-05', kg: 85 }];
  return z;
}

describe('Speichern', () => {
  it('schreibt gebündelt und lädt alles wieder', async () => {
    const ablage = new TestAblage();
    const z = beispiel();
    const s = new Speicher(ablage, () => z);
    await s.laden();
    s.speichern();
    s.speichern();
    s.foto('Mein Essen', FOTO);
    await s.fertig();
    expect(ablage.geschrieben).toBe(1);
    const neu = await new Speicher(ablage, () => z).laden();
    expect(neu.daten.u).toEqual(z.u);
    expect(neu.daten.week?.days[0]?.fr?.t.n).toBe(z.week?.days[0]?.fr?.t.n);
    expect(neu.daten.log['2026-01-05']?.fr).toHaveLength(1);
    expect(neu.fotos).toEqual({ 'Mein Essen': FOTO });
  });

  it('überschreibt ein zweites Fenster nicht', async () => {
    const ablage = new TestAblage();
    const probleme: (Problem | null)[] = [];
    const a = new Speicher(ablage, leererZustand);
    const b = new Speicher(ablage, beispiel, (p) => probleme.push(p));
    await a.laden();
    await b.laden();
    a.speichern();
    await a.fertig();
    b.speichern();
    await b.fertig();
    expect(probleme).toEqual(['konflikt']);
    expect((ablage.inhalt.daten as Zustand).eingerichtet).toBe(false);
  });

  it('meldet vollen Speicher und holt das Speichern nach', async () => {
    const ablage = new TestAblage();
    const probleme: (Problem | null)[] = [];
    const s = new Speicher(ablage, beispiel, (p) => probleme.push(p));
    await s.laden();
    ablage.voll = true;
    s.speichern();
    await s.fertig();
    ablage.voll = false;
    s.speichern();
    await s.fertig();
    expect(probleme).toEqual(['voll', null]);
    expect(ablage.inhalt.stand).toBe(1);
  });

  it('gibt fehlenden Feldern Standardwerte und hebt Kaputtes auf', async () => {
    const ablage = new TestAblage();
    ablage.inhalt = { stand: 3, daten: { version: 1, u: { goal: 'ab', age: 'viele' }, pers: 99 }, fotos: {} };
    const { daten } = await new Speicher(ablage, leererZustand).laden();
    expect(daten.u.goal).toBe('ab');
    expect(daten.u.age).toBeNull();
    expect(daten.pers).toBe(1);
    expect(daten.cook2).toBe(true);
    expect(ablage.aufgehoben).not.toBeNull();
  });

  it('speichert nicht über Daten einer neueren Fassung', async () => {
    const ablage = new TestAblage();
    ablage.inhalt = { stand: 1, daten: { version: 99 }, fotos: {} };
    const s = new Speicher(ablage, leererZustand);
    await s.laden();
    s.speichern();
    await s.fertig();
    expect(ablage.geschrieben).toBe(0);
  });
});

describe('Sicherung', () => {
  it('kommt unverändert zurück', () => {
    const z = beispiel();
    const r = leseSicherung(erstelleSicherung(z, { Essen: FOTO }, new Date(2026, 0, 5, 12)));
    expect(r.daten).toEqual(pruefeZustand(z, true).daten);
    expect(r.fotos).toEqual({ Essen: FOTO });
    expect(r.daten.u.dia).toBe('t2');
  });

  it('übersteht die längsten erlaubten Eingaben und behält den Magerquark-Zusatz', () => {
    const z = beispiel();
    const n = 'x'.repeat(40);
    const shake = { ...z.week!.days[0]!.fr!, boost: 100 };
    z.eigene.own1 = { n, k: 5000, p: 500, c: 500, f: 500, a: [], col: '#b79ad0', u: 'g', own: 1, s: 'Sonstiges', por: 1 };
    z.mine = [{ ...shake, t: { ...shake.t, n }, id: 'r1' }];
    z.log['2026-01-05']!.mi = [{ id: 'e1', n, k: 5000, p: 500, c: 500, f: 500, z: [['own1', 100]], q: 2 }];
    z.act['2026-01-05'] = [{ id: 's1', n, e: '⭐', min: 600, met: 8, kc: 5000, str: 1 }];
    z.shop = [{ id: 'p1', n, s: 'Sonstiges' }];
    z.steps['2026-01-05'] = 100000;
    z.mixTag = '2026-01-05';
    expect(pruefeZustand(structuredClone(z), false).repariert).toBe(false);
    const r = leseSicherung(erstelleSicherung(z, {}, new Date())).daten;
    expect(r.act).toEqual(z.act);
    expect(r.mine[0]!.boost).toBe(100);
    expect(r.mixTag).toBe('2026-01-05');
  });

  it('lehnt Kaputtes ganz ab', () => {
    const gut = () => JSON.parse(erstelleSicherung(beispiel(), {}, new Date())) as Record<string, any>;
    const kaputt = [
      'kein JSON',
      '{}',
      JSON.stringify({ ...gut(), sicherung: 9 }),
      JSON.stringify({ ...gut(), zustand: null }),
      JSON.stringify({ ...gut(), fotos: { x: 'https://example.com/a.jpg' } }),
      JSON.stringify({ ...gut(), zustand: { ...gut().zustand, u: { ...gut().zustand.u, kg: 5000 } } }),
      JSON.stringify({ ...gut(), zustand: { ...gut().zustand, home: ['gibt-es-nicht'] } }),
      JSON.stringify({ ...gut(), zustand: { ...gut().zustand, farben: '"><img>' } }),
    ];
    for (const text of kaputt) expect(() => leseSicherung(text), text.slice(0, 80)).toThrow(/Nichts wurde geändert/);
  });
});

describe('Vorlagen', () => {
  it('maskieren jeden Wert', () => {
    const boese = '<img src=x onerror=alert(1)>"\'&';
    const out = html`<p title="${boese}">${[boese, html`<b>${boese}</b>`]}</p>`.wert;
    expect(out).not.toContain('<img');
    expect(out.match(/<b>/g)).toHaveLength(1);
  });
});
