const UPCITEMDB_TRIAL_URL = 'https://api.upcitemdb.com/prod/trial/lookup';

export type BarcodeLookupResult = {
  upc: string;
  title: string;
  brand: string | null;
} | null;

type UpcItemDbResponse = {
  code: string;
  total: number;
  items: Array<{ title: string; brand?: string }>;
};

export async function lookupBarcode(upc: string): Promise<BarcodeLookupResult> {
  const url = `${UPCITEMDB_TRIAL_URL}?upc=${encodeURIComponent(upc)}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Barcode lookup failed (${response.status})`);
  }

  const data: UpcItemDbResponse = await response.json();

  if (data.code !== 'OK' || data.total === 0 || data.items.length === 0) {
    return null;
  }

  const item = data.items[0];
  return {
    upc,
    title: item.title,
    brand: item.brand ?? null,
  };
}
