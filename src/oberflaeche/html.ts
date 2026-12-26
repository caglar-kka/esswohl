// Vorlagen mit automatischem Maskieren. Jeder eingesetzte Wert wird als Text ausgegeben.

export class Html {
  constructor(readonly wert: string) {}
  toString(): string {
    return this.wert;
  }
}

export type Wert = Html | string | number | false | null | undefined | readonly Wert[];

export const maskiere = (text: string): string => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function setzeEin(w: Wert): string {
  if (w instanceof Html) return w.wert;
  if (Array.isArray(w)) return (w as readonly Wert[]).map(setzeEin).join('');
  if (w === false || w === null || w === undefined) return '';
  return maskiere(String(w));
}

export function html(teile: TemplateStringsArray, ...werte: Wert[]): Html {
  return new Html(teile.reduce((a, teil, i) => a + setzeEin(werte[i - 1]) + teil));
}

/** Ungeprüftes HTML. Nur für feste Texte und Zeichnungen aus der App selbst. */
export const roh = (text: string): Html => new Html(text);
