import { privacyRequestEnabled } from "@/lib/server/privacy-request-store";
import { PrivacyRequestForm } from "./request-form";

export default function PrivacyRequestPage() {
  return <PrivacyRequestForm enabled={privacyRequestEnabled()} />;
}
