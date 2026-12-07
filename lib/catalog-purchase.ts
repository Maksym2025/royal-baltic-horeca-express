/** A positive physical stock status is not a purchase authorization. */
export function catalogCartonLimit(stock: number, priceNetto: number, stockStatus: string) {
  return Number.isFinite(stock) && Number.isSafeInteger(priceNetto) && priceNetto > 0 && stockStatus !== "out_of_stock"
    ? Math.max(0, Math.min(1000, Math.floor(stock)))
    : 0;
}

/** Whole cartons only. The buyer's quantity never goes above the current cap. */
export function clampCartons(value: number, min: number, max: number) {
  if (max < min) return 0;
  return Math.max(min, Math.min(max, Number.isFinite(value) ? Math.trunc(value) : min));
}

export function countryOfOrigin(value: string | null | undefined, locale: string) {
  const name = value?.trim();
  if (!name) return null;
  if (!/^[A-Z]{2}$/.test(name)) return name;
  return new Intl.DisplayNames([locale], { type: "region", fallback: "none" }).of(name) ?? name;
}

/** No default temperature inferred from 'chilled', species or origin. */
export function catalogTemperature(label: string | null | undefined) {
  const value = label?.normalize("NFKC").trim();
  return value && /^[+−-]?\d{1,2}(?:[.,]\d)?\s*(?:(?:…|–|—|\.\.)\s*[+−-]?\d{1,2}(?:[.,]\d)?\s*)?°\s*C$/iu.test(value)
    ? value.replace(/\s*°\s*C$/iu, " °C")
    : null;
}

export function palletCartons(value: number | null | undefined) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}
