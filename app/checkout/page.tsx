import { rehearsal, shoppingPreview } from "@/lib/rehearsal";
import { offers, displayOffers } from "@/lib/server/preview-offers";
import { ExpressShop } from "@/components/express/shop";
import { LiveCommerce } from "@/components/live-commerce";
export default async function Checkout() {
  if (shoppingPreview()) return <ExpressShop offers={await displayOffers()} view="checkout" />;
  if (rehearsal()) return <ExpressShop offers={await offers()} view="checkout" />;
  return (
    <LiveCommerce
      googleEnabled={Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      )}
      authCallback="/checkout"
    />
  );
}
