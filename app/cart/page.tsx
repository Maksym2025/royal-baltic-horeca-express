import {rehearsal} from "@/lib/rehearsal";
import {sample} from "@/lib/server/rehearsal-catalog";
import {ExpressShop} from "@/components/express/shop";
import { Storefront } from "@/components/storefront";
export default function CartPage() {
  if(rehearsal()) return <ExpressShop offers={sample} view="cart" />;
  return (
    <main className="rb-main rb-store-page">
      <Storefront basket />
    </main>
  );
}
