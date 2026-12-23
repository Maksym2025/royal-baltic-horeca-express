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
