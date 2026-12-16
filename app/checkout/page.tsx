import { rehearsal } from "@/lib/rehearsal";
import { sample } from "@/lib/server/rehearsal-catalog";
import { ExpressShop } from "@/components/express/shop";
import { LiveCommerce } from "@/components/live-commerce";
export default function Checkout() {
  if (rehearsal()) return <ExpressShop offers={sample} view="checkout" />;
  return (
    <LiveCommerce
      googleEnabled={Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      )}
      authCallback="/checkout"
    />
  );
}
