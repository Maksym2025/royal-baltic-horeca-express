import { netlifyShowcase } from "@/lib/isolated-storefront";
import { rehearsal, shoppingPreview } from "@/lib/rehearsal";
import { displayOffers } from "@/lib/server/preview-offers";
import { ExpressShop } from "@/components/express/shop";
import { ProductDetail } from "@/components/product-detail";
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (rehearsal() || netlifyShowcase() || shoppingPreview())
    return <ExpressShop offers={await displayOffers()} readOnlyDemo={netlifyShowcase()} view="detail" id={(await params).id} />;
  return <ProductDetail id={(await params).id} />;
}
