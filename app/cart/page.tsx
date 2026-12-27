import { netlifyShowcase } from "@/lib/isolated-storefront";
import { rehearsal, shoppingPreview } from "@/lib/rehearsal";
import {displayOffers} from "@/lib/server/preview-offers";
import {ExpressShop} from "@/components/express/shop";
import { Storefront } from "@/components/storefront";
export default async function CartPage() {
  if(rehearsal() || netlifyShowcase() || shoppingPreview()) return <ExpressShop offers={await displayOffers()} readOnlyDemo={netlifyShowcase()} view="cart" />;
  return (
    <main className="rb-main rb-store-page">
      <Storefront basket />
    </main>
  );
}
