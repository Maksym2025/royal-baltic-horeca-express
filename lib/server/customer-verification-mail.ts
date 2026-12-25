import nodemailer from "nodemailer";
import { allowedCustomerCallback, isCustomerEmail } from "@/lib/customer-access-policy";

type MailSettings = { host: string; from: string; user: string; password: string };
type MailDelivery = (message: { from: string; to: string; subject: string; text: string }) => Promise<unknown>;

/** Validate a Better Auth generated link before it is ever passed to the optional SMTP transport. */
export function verificationMessage(origin: string, from: string, recipient: string, url: string) {
  const parsed = new URL(url);
  const tokens = parsed.searchParams.getAll("token");
  const callbacks = parsed.searchParams.getAll("callbackURL");
  if (parsed.origin !== origin || parsed.username || parsed.password || parsed.hash
      || parsed.pathname !== "/api/auth/verify-email"
      || tokens.length !== 1 || !tokens[0] || callbacks.length !== 1
      || !allowedCustomerCallback(callbacks[0],origin)
      || !isCustomerEmail(recipient)
      || !isCustomerEmail(from)) throw new Error("INVALID_VERIFICATION_MESSAGE");
  return {
    from, to: recipient,
    subject: "HoReCa Express — Confirm your email / Confirmer votre e-mail",
    text: `Confirmez votre e-mail pour HoReCa Express. Ce lien expire dans une heure.\nConfirm your email for HoReCa Express. This link expires in one hour.\nBestätigen Sie Ihre E-Mail für HoReCa Express. Der Link gilt eine Stunde.\nПодтвердите электронную почту для HoReCa Express. Ссылка действует один час.\nأكِّد بريدك الإلكتروني لدى HoReCa Express. تنتهي صلاحية الرابط خلال ساعة.\n\n${parsed.href}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message. / If you did not request this, ignore this message.\nWenn Sie dies nicht angefordert haben, ignorieren Sie die Nachricht.\nЕсли вы не запрашивали регистрацию, проигнорируйте письмо.\nإذا لم تطلب ذلك فتجاهل هذه الرسالة.`,
  };
}

export async function sendCustomerVerification(origin: string, settings: MailSettings, recipient: string, url: string, deliver?: MailDelivery) {
  const message = verificationMessage(origin, settings.from, recipient, url);
  try {
    if (deliver) { await deliver(message); return; }
    const smtp = nodemailer.createTransport({
      host: settings.host, port: 465, secure: true,
      auth: { user: settings.user, pass: settings.password },
      tls: { rejectUnauthorized: true, minVersion: "TLSv1.2" },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
      disableFileAccess: true, disableUrlAccess: true,
      logger: false, debug: false,
    });
    try { await smtp.sendMail(message); } finally { smtp.close(); }
  } catch {
    // Don't pass transport error details, identity, token or credentials to the caller/logger.
    throw new Error("VERIFICATION_DELIVERY_UNAVAILABLE");
  }
}
