import { catalogCartonLimit } from "./catalog-purchase";
export type Offer = {
  gallery?: Shot[];
  translations?: Record<string, Translation>;
  position?: number;
  categoryOnly?: boolean;
  until?: string;
  minimum?: number;
  unit?: number;
  species?: string;
  origin?: string;
  size?: string;
  expiry?: number;
  allergens?: string;
  method?: string;
  sku?: string;
  name?: string;
  description?: string;
  weekly?: boolean;
  chef?: boolean;
  previous?: number;
  process?: "salt" | "coldSmoke" | "hotSmoke" | "plain";
  id: string;
  photo: string;
  group: number;
  kg: number;
  cents: number;
  stock: number;
  cold: number;
  status: "in_stock" | "out_of_stock" | "expected" | "withdrawn";
  temp: string;
};
// Test-store availability follows displayed stock unless the owner explicitly
// marks the card as expected or hidden. Guest projections pass a boolean only.
export const displayStockStatus = (status: Offer["status"] | undefined, available: boolean): Offer["status"] =>
  status === "expected" || status === "withdrawn" ? status : available ? "in_stock" : "out_of_stock";
export const limit = (p: Offer) =>
  p.status === "in_stock" && p.stock >= (p.minimum || 1)
    ? catalogCartonLimit(p.stock, p.cents, p.status)
    : 0;
export type Line = { id: string; n: number; cents: number };
export type Receipt = {
  reference: string;
  lines: Line[];
  amount: number;
  weight: number;
};
export type Shot = {
  file: string;
  x: number;
  y: number;
  scale: number;
  fit: boolean;
};
export type Translation = { name: string; description: string };
export function shot(file: string): Shot {
  return { file, x: 0, y: 0, scale: 100, fit: true };
}
export function carton(unit: number, kg: number) {
  return Math.round((unit * Math.round(kg * 1000)) / 1000);
}
export function ranked(rows: Offer[], group: number, day: string, displayOnly = false) {
  const available = rows.filter((p) => displayOnly ? p.status==="in_stock" : limit(p)),
    waiting = rows.filter((p) => displayOnly ? p.status!=="in_stock" : !limit(p));
  const rank = (p: Offer) =>
    p.position &&
    (!p.until || p.until >= day) &&
    (!p.categoryOnly || p.group === group)
      ? p.position
      : 0;
  const pins = available.filter(rank).sort((a, b) => rank(a) - rank(b));
  const output = available.filter((p) => !rank(p));
  for (const p of pins) output.splice(rank(p) - 1, 0, p);
  return [...output, ...waiting];
}
