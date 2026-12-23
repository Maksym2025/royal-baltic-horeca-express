"use server";

import { notFound, redirect } from "next/navigation";
import { beginStoreAdmin, clearStoreAdmin, finishStoreAdmin } from "@/lib/server/store-admin-auth";
import { netlifyPasswordOnly, storeAdminEnabled, storeAdminHome, storeAdminLogin } from "@/lib/store-admin-policy";

function guard() {
  if (!storeAdminEnabled()) notFound();
}
export async function login(form: FormData) {
  guard();
  const ok = await beginStoreAdmin(form.get("password"));
  redirect(ok ? (netlifyPasswordOnly() ? storeAdminHome : storeAdminLogin + "?step=mfa") : storeAdminLogin + "?error=1");
}
export async function verify(form: FormData) {
  guard();
  const ok = await finishStoreAdmin(form.get("code"));
  redirect(ok ? storeAdminHome : storeAdminLogin + "?step=mfa&error=1");
}
export async function logout() {
  guard();
  await clearStoreAdmin();
  redirect(storeAdminLogin);
}

export async function publishMerchandising(form: FormData) {
  guard();
  let failed = false;
  try {
    const { writeOwnerMerchandising } = await import("@/lib/server/netlify-admin");
    await writeOwnerMerchandising(form);
  } catch { failed = true; }
  redirect(storeAdminHome + (failed ? "?publication=error" : "?publication=saved") + "#store-products");
}

export async function publishOwnerEditor(input: unknown, metadata:unknown) {
 guard();
 try { const {writeOwnerEditor}=await import("@/lib/server/netlify-admin"); await writeOwnerEditor(input,metadata); return true; } catch { return false; }
}

export async function prepareOwnerPhoto(form:FormData) {
  guard();
  const {storeAdminSession}=await import("@/lib/server/store-admin-auth");
  const {netlifyShowcase}=await import("@/lib/isolated-storefront");
  if(!netlifyShowcase() || !await storeAdminSession()) return null;
  try {
    const file=form.get("photo");if(!(file instanceof File)||file.size<1||file.size>700000||!["image/jpeg","image/png","image/webp"].includes(file.type))return null;
    const sharp=(await import("sharp")).default;
    const source=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:4000000,failOn:"error"});
    const info=await source.metadata();
    if(!info.format||!["jpeg","png","webp"].includes(info.format)||!info.width||!info.height||info.width*info.height>4000000||(info.pages??1)>1)return null;
    for(const q of [78,62,46,32]){
      const data=await source.clone().rotate().resize({width:1000,height:1000,fit:"inside",withoutEnlargement:true}).webp({quality:q}).toBuffer();
      if(data.length<=100000)return "data:image/webp;base64,"+data.toString("base64");
    }
  } catch {}
  return null;
}
