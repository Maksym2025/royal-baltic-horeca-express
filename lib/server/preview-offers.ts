import { cache } from "react";
import { readNetlifyMerchandising } from "./public-catalog-projection";
import { merchandisingOffers, publicRows } from "../netlify-merchandising";
import { storeAdminEnabled } from "../store-admin-policy";
import { carton } from "../express-offers";
import { cookies } from "next/headers";
import { createHmac } from "node:crypto";
import { inflateRawSync, deflateRawSync } from "node:zlib";
import { z } from "zod";
import { get } from "@vercel/blob";
import { rehearsal, shoppingPreview } from "../rehearsal";
import { netlifyShowcase } from "../isolated-storefront";
import { initial } from "./rehearsal-catalog";
import type { Offer } from "../express-offers";
export const key = "rb-ex-draft-v2";
export const locationKey = "horeca/recovery/preview-v2.json";
export const sharedToken = () =>
  rehearsal() ? process.env.HORECA_PREVIEW_BLOB_TOKEN : undefined;
export const schema = z
  .array(
    z.object({
      id: z.string().regex(/^[a-z][a-z0-9-]{0,48}$/),
      sku: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9_-]{1,36}$/),
      photo: z.string().refine((v) => initial.some((p) => p.photo === v)),
      unit: z.number().int().min(0).max(10000000).optional(),
      minimum: z.number().int().min(1).max(1000).optional(),
      position: z.number().int().min(1).max(9999).optional(),
      categoryOnly: z.boolean().optional(),
      until: z.string().date().optional(),
      gallery: z
        .array(
          z.object({
            file: z
              .string()
              .refine(
                (f) =>
                  initial.some((p) => p.photo === f) ||
                  /^local-[a-f0-9-]{36}$/.test(f),
              ),
            x: z.number().min(-50).max(50),
            y: z.number().min(-50).max(50),
            scale: z.number().min(50).max(300),
            fit: z.boolean(),
          }),
        )
        .min(1)
        .max(5)
        .optional(),
      translations: z
        .record(
          z.enum(["fr", "en", "ru", "de", "ar"]),
          z.object({
            name: z.string().max(120),
            description: z.string().max(900),
          }),
        )
        .optional(),
      species: z.string().max(100).optional(),
      origin: z.string().max(120).optional(),
      size: z.string().max(80).optional(),
      method: z.enum(["wild", "farm"]).optional(),
      expiry: z.number().int().min(1).max(3650).optional(),
      allergens: z.string().max(150).optional(),
      group: z.number().int().min(1).max(4),
      cold: z.union([z.literal(0), z.literal(1)]),
      temp: z.string().trim().max(35),
      stock: z.number().int().min(0).max(10000),
      kg: z.number().positive().max(500).multipleOf(0.001),
      cents: z.number().int().min(0).max(10000000),
      status: z.enum(["in_stock", "out_of_stock", "expected", "withdrawn"]),
      process: z.enum(["salt", "coldSmoke", "hotSmoke", "plain"]).optional(),
      name: z.string().trim().min(1).max(120).optional(),
      description: z.string().trim().max(900).optional(),
      weekly: z.boolean(),
      chef: z.boolean(),
      previous: z.number().int().positive().max(10000000).optional(),
    }),
  )
  .max(100)
  .refine(
    (rows) =>
      new Set(rows.map((p) => p.id)).size === rows.length &&
      new Set(rows.map((p) => p.sku.toUpperCase())).size === rows.length &&
      rows.filter((p) => p.previous).length <= 1 &&
      rows.every(
        (p) =>
          (p.unit === undefined || carton(p.unit, p.kg) === p.cents) &&
          (!p.previous || (p.previous > p.cents && p.cents > 0)) &&
          (p.name || initial.some((i) => i.id === p.id)),
      ),
  );
export function pack(rows: Offer[]) {
  const body = deflateRawSync(JSON.stringify(rows)).toString("base64url");
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw Error("No signing key");
  return (
    body +
    "." +
    createHmac("sha256", secret)
      .update("preview-only:" + body)
      .digest("base64url")
  );
}
export async function published() {
  const token = sharedToken();
  if (token) {
    const data = await get(locationKey, {
      token,
      access: "private",
      useCache: false,
    });
    if (data?.stream)
      return {
        rows: schema.parse(await new Response(data.stream).json()),
        etag: data.blob.etag,
      };
  }
  return { rows: initial as Offer[], etag: "" };
}
export async function offers(all = false): Promise<Offer[]> {
  if (!rehearsal()) throw Error("Preview only");
  const raw = (await cookies()).get(key)?.value;
  let rows: Offer[] | undefined;
  if (raw)
    try {
      const [body] = raw.split(".");
      const draft = schema.parse(
        JSON.parse(
          inflateRawSync(Buffer.from(body, "base64url"), {
            maxOutputLength: 90000,
          }).toString(),
        ),
      );
      if (pack(draft) === raw) rows = draft;
    } catch {}
  rows ??= (await published()).rows;
  return all ? rows : rows.filter((p) => p.status !== "withdrawn");
}

// Shared request-local projection. Null means unavailable, never a live offer.
export const netlifyPublicMerchandising = cache(async () => {
  if (!netlifyShowcase() || !storeAdminEnabled()) return null;
  try { return publicRows.parse(await readNetlifyMerchandising()); }
  catch { return null; }
});

// Display-only metadata; all commerce and physical stock remain closed.
export const displayOffers = cache(async (): Promise<Offer[]> => {
  if (shoppingPreview()) return initial;
  if (!netlifyShowcase()) return offers();
  return merchandisingOffers((await netlifyPublicMerchandising()) ?? []);
});
