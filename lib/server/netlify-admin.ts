import { netlifyShowcase } from "../isolated-storefront";
import { storeAdminProject, storeAdminEnabled } from "../store-admin-policy";
import { storeAdminSession } from "./store-admin-auth";
import { displayStockStatus } from "../express-offers";
import { editInput, ownerRows, editorData } from "../netlify-merchandising";

async function callOwnerRpc(name: "horeca_netlify_read_editor" | "horeca_netlify_publish_editor" | "horeca_netlify_publish_merchandising", body: object) {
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
  return ownerRows.parse(await callOwnerRpc("horeca_netlify_read_editor", {}));
}
export async function writeOwnerMerchandising(form: FormData) {
  const parsed = editInput.parse({ id: form.get("id"), price: form.get("price"), stock: form.get("stock"), version: form.get("version") });
  if (await callOwnerRpc("horeca_netlify_publish_merchandising", parsed) !== true) throw Error("STALE");
}

export async function writeOwnerEditor(input: unknown, metadata:unknown) {
 const parsed=editInput.parse(input);
 const editor=editorData.parse(metadata);
 editor.status=displayStockStatus(editor.status,parsed.p_display_stock>0);
 for(const photo of editor.gallery) {
   if(!photo.file.startsWith("data:"))continue;
   const bytes=Buffer.from(photo.file.slice("data:image/webp;base64,".length),"base64");
   if(bytes.length>100000 || bytes.length<20)throw Error("IMAGE_SIZE");
   const sharp=(await import("sharp")).default;
   const image=sharp(bytes,{limitInputPixels:1000000,failOn:"error"});
   const info=await image.metadata();
   if(info.format!=="webp" || !info.width || !info.height || info.width>1000 || info.height>1000 || (info.pages??1)>1 || info.exif || info.icc || info.xmp)throw Error("IMAGE_FORMAT");
   await image.stats();
 }
 if(await callOwnerRpc("horeca_netlify_publish_editor",{...parsed,p_editor:editor})!==true) throw Error("STALE");
}
