import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { isLocale } from "@/lib/i18n/dictionaries";
import { legalCopy } from "@/lib/i18n/legal";

export async function generateMetadata(): Promise<Metadata> {
  const value = (await cookies()).get("rb_locale")?.value;
  const locale = isLocale(value) ? (value === "ar" ? "en" : value) : "fr";
  return { title: legalCopy[locale].links.request, robots: { index: false, follow: true } };
}

export default function PrivacyRequestLayout({ children }: { children: ReactNode }) {
  return children;
}
