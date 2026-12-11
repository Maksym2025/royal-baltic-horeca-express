import { paymentSandboxEnabled } from "../../payment-sandbox-gate";
import { SandboxError } from "./model";

export function sandboxConfig(env = process.env, allowWithoutStripe = false) {
  if (!paymentSandboxEnabled(env)) throw new SandboxError(404, "SANDBOX_DISABLED");
  const secret = env.HORECA_P5_STRIPE_SECRET_KEY;
  const webhook = env.HORECA_P5_STRIPE_WEBHOOK_SECRET;
  const sessionSecret = env.HORECA_P5_SESSION_SECRET;
  const host = env.HORECA_P5_NEON_BRANCH_HOST;
  const connectionString = env.HORECA_P5_DATABASE_URL;
  let db: URL;
  let origin: URL;
  try {
    db = new URL(connectionString ?? "");
    origin = new URL(env.HORECA_P5_ORIGIN ?? "");
  } catch {
    throw new SandboxError(503, "SANDBOX_NOT_CONFIGURED");
  }
  if ((!allowWithoutStripe || secret) && !/^(?:sk|rk)_test_[A-Za-z0-9]+$/.test(secret ?? "") ||
      (!allowWithoutStripe || webhook) && !/^whsec_[A-Za-z0-9]+$/.test(webhook ?? "") ||
      !sessionSecret || !/^[A-Za-z0-9_-]{43,120}$/.test(sessionSecret) ||
      !host || !/^ep-[a-z0-9-]+\.(?:[a-z0-9-]+\.)+neon\.tech$/.test(host) ||
      !["postgres:", "postgresql:"].includes(db.protocol) || db.hostname !== host ||
      (db.port !== "" && db.port !== "5432") || db.pathname !== "/horeca_payment_sandbox" ||
      db.username !== "horeca_payment_sandbox_app" || !db.password || db.search || db.hash ||
      origin.protocol !== "https:" || !/^royal-baltic-horeca-express-[a-z0-9-]+\.vercel\.app$/.test(origin.hostname) ||
      origin.port || origin.pathname !== "/" || origin.search || origin.hash || origin.username || origin.password) {
    throw new SandboxError(503, "SANDBOX_NOT_CONFIGURED");
  }
  return { secret: secret ?? "", webhook: webhook ?? "", sessionSecret, connectionString: connectionString as string, origin: origin.origin };
}