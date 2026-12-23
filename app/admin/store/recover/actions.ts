"use server";
import { recoverStoreAdmin } from "@/lib/server/store-admin-auth";
export async function setOwnerPassword(token:string,password:string,repeat:string) {
  return recoverStoreAdmin(token,password,repeat);
}
