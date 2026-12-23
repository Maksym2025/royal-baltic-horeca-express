import { notFound } from "next/navigation";
import { storeAdminRecoveryAllowed, storeAdminRecovery } from "@/lib/store-admin-policy";
import type { Metadata } from "next";
import RecoveryForm from "./recovery-form";
export const metadata: Metadata = { title:"Новый пароль владельца", robots:{index:false,follow:false} };
export const dynamic = "force-dynamic";
export default function RecoveryPage(){
  if(!storeAdminRecoveryAllowed(storeAdminRecovery,"GET")) notFound();
  return <RecoveryForm/>;
}
