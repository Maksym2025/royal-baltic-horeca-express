import { netlifyShowcase } from "../isolated-storefront";
import { storeAdminProject, storeAdminEnabled } from "../store-admin-policy";
import { storeAdminSession } from "./store-admin-auth";
import { editInput, ownerRows } from "../netlify-merchandising";

async function callOwnerRpc(name: "horeca_netlify_read_merchandising" | "horeca_netlify_publish_merchandising", body: object) {
  if (!netlifyShowcase() || !storeAdminEnabled()) throw Error("UNAVAILABLE");
  const session = await storeAdminSession();
  if (!session) throw Error("UNAUTHORIZED");
  const result = await fetch(`https://${storeAdminProject}.supabase.co/rest/v1/rpc/${name}`, {
    method: "POST", headers: { apikey: session.key, Authorization: `Bearer ${session.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(6000),
  });
  if (!result.ok) throw Error("RPC_REJECTED");
  return await result.json() as unknown;
}
export async function readOwnerMerchandising() {
  return ownerRows.parse(await callOwnerRpc("horeca_netlify_read_merchandising", {}));
}
export async function writeOwnerMerchandising(form: FormData) {
  const parsed = editInput.parse({ id: form.get("id"), price: form.get("price"), stock: form.get("stock"), version: form.get("version") });
  if (await callOwnerRpc("horeca_netlify_publish_merchandising", parsed) !== true) throw Error("STALE");
}
