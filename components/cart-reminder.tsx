"use client";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Clock3 } from "lucide-react";
import { retentionCopy } from "./customer-retention-copy";
import { useI18n } from "./i18n-provider";
import { unfinishedCartQuantity } from "@/lib/recently-viewed";
import styles from "./cart-reminder.module.css";

/** Existing account cart only. An ambiguous order attempt never invites a new order. */
export function CartReminder({ cart, pending = false }: { cart: Record<string, number>; pending?: boolean }) {
  const { locale } = useI18n(), c = retentionCopy[locale];
  const count = unfinishedCartQuantity(cart);
  if (!pending && !count) return null;
  const Icon = pending ? Clock3 : ShoppingBag;
  return <aside className={styles.reminder} aria-label={pending ? c.pendingTitle : c.cartTitle}>
    <span className={styles.icon}><Icon size={24} aria-hidden="true" /></span>
    <div><h2>{pending ? c.pendingTitle : c.cartTitle}</h2><p>{pending ? c.pendingText : c.cartText}</p></div>
    <Link href={pending ? "/checkout" : "/cart"} prefetch={false}>{pending ? c.pendingAction : c.openCart}<ArrowRight size={17} aria-hidden="true" /></Link>
  </aside>;
}
