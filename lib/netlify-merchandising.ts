import { z } from "zod";
import { carton } from "./express-offers";
import { initial } from "./server/rehearsal-catalog";
export const fixtureIds = initial.map(p => p.id);
const productId = z.string().refine(id => fixtureIds.includes(id));
const priceCents = z.number().int().min(0).max(1000000);
export const publicRows = z.array(z.strictObject({ product_id: productId, price_kg_cents: priceCents, available: z.boolean() })).max(12);
export const ownerRows = z.array(z.strictObject({ product_id: productId, price_kg_cents: priceCents, display_stock: z.number().int().min(0).max(10000), version: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) })).max(12);
export const editInput = z.strictObject({ id: productId, price: z.string().regex(/^\d{1,5}(?:[.,]\d{1,2})?$/), stock: z.string().regex(/^\d{1,5}$/), version: z.string().regex(/^\d{1,16}$/) }).transform(v => ({ p_id: v.id, p_price_kg_cents: Math.round(Number(v.price.replace(",", ".")) * 100), p_display_stock: Number(v.stock), p_expected_version: Number(v.version) })).refine(v => v.p_price_kg_cents <= 1000000 && v.p_display_stock <= 10000 && Number.isSafeInteger(v.p_expected_version));
export function merchandisingOffers(data: unknown = []) {
  const rows = publicRows.parse(data);
  return initial.filter(p => p.status !== "withdrawn").map(p => {
    const row = rows.find(r => r.product_id === p.id);
    const unit = row?.price_kg_cents || undefined;
    // Never expose exact quantity or enable a purchase in this test storefront.
    return { ...p, stock: 0, status: row?.available ? "in_stock" as const : "out_of_stock" as const, cents: unit ? carton(unit, p.kg) : 0, unit, previous: undefined };
  });
}
