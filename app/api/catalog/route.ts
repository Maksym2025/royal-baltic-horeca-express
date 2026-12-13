import { and, eq } from "drizzle-orm";
import { products, categories } from "@/db/schema";
import { isShowcaseProduct } from "@/lib/catalog-visibility";
import { publicProduct } from "@/lib/public-product";
import { publicCatalogSource, readPublicCatalogProjection } from "@/lib/server/public-catalog-projection";

import { storeAdminBranch, storeAdminCatalogSource, storeAdminProject } from "@/lib/store-admin-policy";

export const runtime = "nodejs";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    if (publicCatalogSource(storeAdminCatalogSource(), process.env.VERCEL_ENV) === "projection") {
      if (storeAdminBranch() && process.env.HORECA_CATALOG_SUPABASE_PROJECT_REF !== storeAdminProject) throw new Error("CATALOG_PROJECTION_CONFIG");
      const rows = await readPublicCatalogProjection();
      return Response.json(rows.filter(isShowcaseProduct), { headers });
    }
    const { unifiedEnabled, unifiedPublicCatalog } = await import("@/lib/server/unified");
    const rows = unifiedEnabled() ? await unifiedPublicCatalog() : await readLegacyCatalog();
    return Response.json(rows.filter(isShowcaseProduct), { headers });
  } catch {
    // When the projection was selected, its error must never wake Neon.
    return Response.json({ error: "CATALOG_UNAVAILABLE" }, { status: 503, headers });
  }
}

async function readLegacyCatalog() {
  const { database } = await import("@/lib/server/db");
  const rows = await database().select({ product: products }).from(products)
    .innerJoin(categories, eq(products.category, categories.id))
    .where(and(eq(products.active, true), eq(categories.active, true)));
  return rows.map(({ product }) => publicProduct(product));
}
