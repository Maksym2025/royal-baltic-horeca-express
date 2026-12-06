"use client";

import { useI18n } from "@/components/i18n-provider";
import { privacyCopy } from "@/lib/privacy/copy";
import { usePrivacy } from "./privacy-provider";

export function CookieSettingsButton({
  children,
  className = "",
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  const { locale } = useI18n();
  const { openSettings } = usePrivacy();
  return (
    <button
      type="button"
      className={`rb-cookie-settings-trigger ${className}`}
      aria-haspopup="dialog"
      onClick={event => openSettings(event.currentTarget)}
    >
      {children ?? privacyCopy(locale).settings}
    </button>
  );
}
