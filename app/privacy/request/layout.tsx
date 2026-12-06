import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Demande relative aux données personnelles | Royal Baltic",
  robots: { index: false, follow: true },
};

export default function PrivacyRequestLayout({ children }: { children: ReactNode }) {
  return children;
}
