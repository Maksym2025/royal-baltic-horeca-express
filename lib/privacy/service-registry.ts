import type { ComponentType } from "react";
import type { Locale } from "@/lib/i18n/dictionaries";

export interface OptionalPrivacyService {
  /** Change the ID when the vendor, data or purpose changes, so old grants expire. */
  id: string;
  copy: Record<Locale, { label: string; description: string }>;
  /** Mount is the only allowed load point. No work at import time; clean up on unmount. */
  Loader: ComponentType;
}

// Current checkout has no optional analytics, advertising, or external embeds.
// Register only a verified service, with localized disclosure and teardown for
// its listeners, vendor globals and client storage. Never load it outside this gate.
export const optionalPrivacyServices: readonly OptionalPrivacyService[] = [];
