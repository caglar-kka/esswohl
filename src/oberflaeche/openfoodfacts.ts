// Der einzige Netzwerkaufruf der App: ein Produkt bei Open Food Facts nachschlagen.
// Die Adresse muss auch in public/_headers (connect-src) erlaubt sein.
import { leseProdukt, type Produkt } from '../kern/barcode';

const ADRESSE = 'https://world.openfoodfacts.org/api/v3.6/product/';

/** null = unbekannte Nummer. Wirft, wenn der Dienst nicht erreichbar ist. */
export async function holeProdukt(nummer: string): Promise<Produkt | null> {
  // app_name, weil ein Browser die eigene Kennung (User-Agent) nicht setzen kann
  const antwort = await fetch(`${ADRESSE}${nummer}.json?fields=product_name,product_name_de,brands,nutrition&app_name=EssWohl`, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(10_000),
  });
  if (antwort.status === 404) return null;
  if (!antwort.ok) throw new Error(`Open Food Facts antwortet mit ${antwort.status}`);
  return leseProdukt(await antwort.json());
}
