import { afterEach, describe, expect, it, vi } from 'vitest';
import { GERICHTE, LEBENSMITTEL, SHAKES } from '../src/inhalte/daten';
import { portionen } from '../src/inhalte/portionen';
import { addShop, weekShop } from '../src/kern/einkauf';
import { erstelleKontext } from '../src/kern/kontext';
import { entry } from '../src/kern/mengen';
import { passend } from '../src/kern/vorschlaege';
import { EIER_JE_WOCHE, eier, makeWeek, TOFU_JE_WOCHE, tofu } from '../src/kern/woche';
import { IdbAblage, type Ablage } from '../src/speicher/ablage';
import { Speicher, type Problem } from '../src/speicher/speicher';
import { pruefeZustand } from '../src/speicher/pruefen';
import { erstelleSicherung, leseSicherung } from '../src/speicher/sicherung';
import type { Vorschlag, Woche } from '../src/typen';
import { leererZustand } from '../src/zustand';
import { person } from './hilfen';

describe('Speichern aller Rezepte', () => {
  it('behält jedes Gericht und jeden Shake als Eintrag, eigenes Rezept, Favorit und im Wochenplan', () => {
    const k = erstelleKontext(person());
    const alle: Vorschlag[] = [
      ...GERICHTE.map((t) => passend(k, t, false, 600)),
      ...SHAKES.map((t) => passend(k, t, true, 300)),
    ];
    for (let start = 0; start < alle.length; start += 28) {
      const teil = alle.slice(start, start + 28);
      const z = leererZustand();
      z.eingerichtet = true;
      z.u = person();
      z.fav = teil.map((b) => b.t.n);
      z.mine = teil.map((b, i) => ({ ...b, id: `m${i}` }));
      z.log['2026-01-05'] = { fr: teil.map((b) => entry(b)) };
      const days: Woche['days'] = Array.from({ length: 7 }, (_, i) => {
        const [fr, mi, sn, ab] = [0, 1, 2, 3].map((j) => teil[(i * 4 + j) % teil.length]!);
        return { fr: fr!, mi: mi!, sn: sn!, ab: ab! };
      });
      z.week = { start: '2026-01-05', days, k: 1800, got: {} };

      // Nicht streng = eigener Speicher, streng = Sicherung
      const gespeichert = pruefeZustand(structuredClone(z), false);
      expect(gespeichert.repariert).toBe(false);
      const gesichert = leseSicherung(erstelleSicherung(z, {}, new Date()));
      for (const d of [gespeichert.daten, gesichert.daten]) {
        expect(d.log['2026-01-05']!.fr).toHaveLength(teil.length);
        expect(d.mine.map((m) => m.t.n)).toEqual(teil.map((b) => b.t.n));
        expect(d.fav).toEqual(z.fav);
        expect(d.week!.days.map((t) => Object.keys(t).length)).toEqual(Array(7).fill(4));
      }
    }
  });
});

describe('Voller Speicher', () => {
  it('speichert die Texte, auch wenn ein Foto nicht mehr passt', async () => {
    const geschrieben: unknown[] = [];
    const ablage: Ablage = {
      lesen: async () => ({ stand: 0, daten: null, fotos: {} }),
      schreiben: async (_erwartet, _daten, fotos) => {
        if (Object.values(fotos).some(Boolean)) throw Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
        geschrieben.push(fotos);
        return 'ok';
      },
      ersetzen: async () => 1,
      aufheben: async () => {},
    };
    const probleme: (Problem | null)[] = [];
    const s = new Speicher(ablage, leererZustand, (p) => probleme.push(p));
    await s.laden();
    s.foto('Essen', 'data:image/jpeg;base64,AAAA');
    await s.fertig();
    expect(geschrieben).toEqual([{}]);
    expect(probleme).toEqual(['voll']);
    expect(s.wartet).toBe(true);
  });
});

describe('Verbindung zur Datenbank', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('öffnet nach einem Abriss neu', async () => {
    let geoeffnet = 0;
    vi.stubGlobal('indexedDB', {
      open: () => {
        const nummer = ++geoeffnet;
        const db = {
          transaction: () => {
            // Die erste Verbindung ist tot
            if (nummer === 1) throw Object.assign(new Error('zu'), { name: 'InvalidStateError' });
            const t = { objectStore: () => ({ put: () => {} }), oncomplete: () => {} };
            setTimeout(() => t.oncomplete());
            return t;
          },
        };
        const anfrage = { result: db, onsuccess: () => {} };
        setTimeout(() => anfrage.onsuccess());
        return anfrage;
      },
    });
    await new IdbAblage().aufheben({});
    expect(geoeffnet).toBe(2);
  });
});

describe('Grenzen im Wochenplan', () => {
  const profile = [person(), person({ diet: 'vegetarisch' }), person({ diet: 'vegan' }), person({ care: ['s'] })];

  it('hält Eier, Tofu und Leinsamen in Grenzen', () => {
    for (const u of profile) {
      const k = erstelleKontext(u);
      let s = 1;
      const zufall = () => (s = (s * 48271) % 2147483647) / 2147483647;
      for (let i = 0; i < 25; i++) {
        const w = makeWeek(k, { heute: new Date(2026, 0, 5), zuHause: [], zweimal: i % 3 !== 0, personen: 1, zufall });
        const alle = w.days.flatMap((d) => Object.values(d));
        expect(alle).toHaveLength(28);
        expect(alle.reduce((a, b) => a + eier(b), 0)).toBeLessThanOrEqual(EIER_JE_WOCHE + 0.01);
        expect(alle.reduce((a, b) => a + tofu(b), 0)).toBeLessThanOrEqual(TOFU_JE_WOCHE);
        for (const d of w.days) {
          const tag = Object.values(d);
          expect(tag.filter((b) => eier(b) >= 0.9).length).toBeLessThanOrEqual(1);
          expect(tag.filter((b) => tofu(b) >= 60).length).toBeLessThanOrEqual(1);
          expect(tag.filter((b) => b.z.some((z) => z[0] === 'leinsamen-geschrotet')).length).toBeLessThanOrEqual(1);
        }
      }
    }
  }, 60_000);
});

describe('Einkauf und Portionen', () => {
  it('führt rohe und gekochte Kartoffeln zusammen', () => {
    const r = addShop(LEBENSMITTEL, [], [['kartoffeln', 200], ['kartoffeln-gekocht', 300]], []);
    expect(r.liste.map((x) => [x.essen, x.g])).toEqual([['kartoffeln', 500]]);
    const alt = [
      { id: 'a', essen: 'kartoffeln', n: 'Kartoffeln', s: 'Obst & Gemüse', g: 100, man: 1 },
      { id: 'b', essen: 'kartoffeln-gekocht', n: 'Kartoffeln', s: 'Obst & Gemüse', g: 50, man: 1 },
    ];
    const woche: Woche = { start: '2026-01-05', days: Array.from({ length: 7 }, () => ({})), k: 1800, got: {} };
    const w = weekShop(LEBENSMITTEL, alt, woche, { zuHause: [], personen: 1, heute: new Date(2026, 0, 5) });
    expect(w.liste.map((x) => x.g)).toEqual([150]);
  });

  it('bietet für Reis keine Eiskugel an', () => {
    expect(portionen('reis')).toBeNull();
    expect(portionen('vanilleeis')?.[0]?.[1]).toBe('1 Kugel');
    expect(portionen('doener')?.[0]?.[0]).toBe(350);
  });
});
