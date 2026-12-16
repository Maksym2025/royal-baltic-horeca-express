import { catalogCartonLimit } from "./catalog-purchase";
export type Offer = {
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
export const limit = (p: Offer) =>
  p.status === "in_stock" ? catalogCartonLimit(p.stock, p.cents, p.status) : 0;
export type Line = { id: string; n: number; cents: number };
export type Receipt = {
  reference: string;
  lines: Line[];
  amount: number;
  weight: number;
};
