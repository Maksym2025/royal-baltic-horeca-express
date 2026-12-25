export const customerAccessPath = "/account/access";
/** A sign-up response without a verified signed-in session is not a successful login. */
export function customerCredentialResult(signup: boolean, result: { error?: unknown; data?: unknown }) {
  if (result.error) return "error" as const;
  if (!result.data || typeof result.data !== "object") return "error" as const;
  const data = result.data as { token?: unknown; user?: { emailVerified?: unknown } };
  if (typeof data.token === "string" && data.token && data.user?.emailVerified === true) return "signed-in" as const;
  if (signup && data.token === null) return "confirm-email" as const;
  return "error" as const;
}
