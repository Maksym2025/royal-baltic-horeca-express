import { privacyRequestHandler } from "@/lib/server/privacy-request-http";
import { privacyRequestEnabled, savePrivacyRequest } from "@/lib/server/privacy-request-store";

export const runtime = "nodejs";
export const POST = privacyRequestHandler({ enabled: privacyRequestEnabled, save: savePrivacyRequest });
