import type { BetterAuthOptions } from "better-auth";
import { customerAccessPolicy, customerMailSettings, type CustomerAccessEnvironment } from "@/lib/customer-access-policy";
import { sendCustomerVerification } from "./customer-verification-mail";

/** Keep existing Better Auth configuration unchanged unless this separate feature is explicitly enabled. */
export function candidateCustomerAuthOptions(env: CustomerAccessEnvironment, delivery = sendCustomerVerification) {
  const policy = customerAccessPolicy(env);
  if (policy.mode !== "connected" || !policy.origin) return null;
  const origin = policy.origin;
  const smtp = customerMailSettings(env);
  return {
    baseURL: origin,
    trustedOrigins: [origin],
    advanced: { cookiePrefix: "rb-customer", useSecureCookies: origin.startsWith("https:") },
    account: { accountLinking: { enabled: false } },
    // The existing schema owns the password hashes and sessions. No separate identity store.
    emailAndPassword: {
      enabled: policy.email,
      disableSignUp: !policy.email,
      requireEmailVerification: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    ...(smtp && policy.email ? { emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      expiresIn: 3600,
      sendVerificationEmail: async ({user, url}: {user: {email: string}; url: string}) => {
        await delivery(origin, smtp, user.email, url);
      },
    } } : {}),
    socialProviders: policy.google ? { google: {
      clientId: env.GOOGLE_CLIENT_ID!,
      clientSecret: env.GOOGLE_CLIENT_SECRET!,
      requireEmailVerification: true,
    } } : {},
    rateLimit: { enabled: true, window: 60, max: 30, customRules: {
      "/sign-up/email": { window: 60, max: 3 },
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-in/social": { window: 60, max: 8 },
      "/send-verification-email": { window: 60, max: 3 },
    } },
  } satisfies Partial<BetterAuthOptions>;
}
