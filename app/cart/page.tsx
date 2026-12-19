import {rehearsal} from "@/lib/rehearsal";
import {offers} from "@/lib/server/preview-offers";
import {ExpressShop} from "@/components/express/shop";
import { Storefront } from "@/components/storefront";
export default async function CartPage() {
  if(rehearsal()) return <ExpressShop offers={await offers()} view="cart" />;
  return (
    <main className="rb-main rb-store-page">
      <Storefront basket />
    </main>
  );
}
