import { rehearsal } from "@/lib/rehearsal";
import { offers } from "@/lib/server/preview-offers";
import { ExpressShop } from "@/components/express/shop";
import { ProductDetail } from "@/components/product-detail";
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (rehearsal())
    return <ExpressShop offers={await offers()} view="detail" id={(await params).id} />;
  return <ProductDetail id={(await params).id} />;
}
