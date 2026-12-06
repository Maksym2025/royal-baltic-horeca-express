import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LegalDocument } from "@/components/legal/legal-document";
import { getLegalMetadata } from "@/lib/i18n/legal";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await cookies()).get("rb_locale")?.value;
  return getLegalMetadata("privacy", locale);
}

export default function Page() {
  return <LegalDocument kind="privacy" />;
}
