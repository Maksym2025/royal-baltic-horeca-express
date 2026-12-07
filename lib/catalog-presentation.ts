import type { LiveProduct } from "./live-api";

export function catalogAvailability(product: Pick<LiveProduct, "stockStatus" | "stock">) {
  switch (product.stockStatus) {
    case "out_of_stock": return "out";
    case "low": return "low";
    case "in_stock": return product.stock > 0 && product.stock < 6 ? "low" : "stock";
    default: return product.stock <= 0 ? "out" : product.stock < 6 ? "low" : "stock";
  }
}

export function catalogAvailable(product: Pick<LiveProduct, "stockStatus" | "stock">) {
  return catalogAvailability(product) !== "out";
}

export async function fetchCatalogDetail(
  id: string,
  signedIn: boolean,
  signal: AbortSignal,
  request: typeof fetch = fetch,
): Promise<LiveProduct | null> {
  const options = { cache: "no-store", signal } as const;
  if (signedIn) {
    const response = await request("/api/products", options);
    if (response.ok) {
      const products: LiveProduct[] = await response.json();
      const offer = products.find((p) => p.id === id);
      if (offer) return offer;
    } else if (response.status !== 401 && response.status !== 403) {
      throw new Error("Products unavailable");
    }
  }

  const response = await request("/api/catalog", options);
  if (!response.ok) throw new Error("Catalog unavailable");
  const products: LiveProduct[] = await response.json();
  const card = products.find((p) => p.id === id);
  // A public card is not a private purchase offer. Preserve its physical
  // availability status while making this fallback display-only.
  return card && signedIn ? { ...card, stock: 0 } : card ?? null;
}
