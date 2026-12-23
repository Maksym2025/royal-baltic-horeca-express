import { cookies } from "next/headers";
import { z } from "zod";
import { netlifyPasswordOnly, recentRecoveryClaim, storeAdminEnabled, storeAdminHome, storeAdminProject } from "@/lib/store-admin-policy";

const origin = `https://${storeAdminProject}.supabase.co/auth/v1`;
const full = "__Secure-rb-horeca-admin";
const testFull = "__Secure-rb-horeca-netlify-test-admin";
const pending = "__Secure-rb-horeca-admin-mfa";
const uuid = z.string().uuid();
const tokenValue = z.string().max(3800).regex(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
const userValue = z.object({
  id: uuid, email: z.string().email(), email_confirmed_at: z.string().min(1),
  factors: z.array(z.object({ id: uuid, factor_type: z.string(), status: z.string() })).optional(),
});
const authSettings = z.object({ key: z.string().regex(/^sb_publishable_[A-Za-z0-9_-]{16,100}$/), id: uuid, email: z.string().email() });
type Settings = z.infer<typeof authSettings>;
const cookieOptions = { httpOnly: true, secure: true, sameSite: "strict", path: storeAdminHome } as const;

export function storeAdminSettings(env: NodeJS.ProcessEnv = process.env) {
  if (!storeAdminEnabled(env)) return null;
  const config = authSettings.safeParse({ key: env.HORECA_STORE_ADMIN_PUBLISHABLE_KEY, id: env.HORECA_STORE_ROOT_ID, email: env.HORECA_STORE_ROOT_EMAIL });
  return config.success ? config.data : null;
}

function readClaim(token: string) {
  try {
    return z.object({
      sub: uuid, iss: z.literal(origin), aud: z.literal("authenticated"),
      aal: z.enum(["aal1", "aal2"]), exp: z.number().int(),
      amr: z.array(z.object({method:z.string(),timestamp:z.number().int()})).optional(),
    }).parse(JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")));
  } catch { return null; }
}

async function authRequest(config: Settings, path: string, options: { access?: string; body?: object; post?: boolean } = {}) {
  const { access, body, post } = options;
  const r = await fetch(origin + path, {
    method: body || post ? "POST" : "GET",
    headers: {
      apikey: config.key, Accept: "application/json",
      ...(access ? { Authorization: `Bearer ${access}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw new Error("AUTH_REJECTED");
  return post ? null : await r.json() as unknown;
}

async function verified(config: Settings, value: unknown, aal: "aal1" | "aal2", passwordOnly = false) {
  const parsed = tokenValue.safeParse(value);
  if (!parsed.success) return null;
  const token = parsed.data;
  const claim = readClaim(token);
  const remaining = claim ? claim.exp - Math.floor(Date.now() / 1000) : 0;
  if (!claim || (!passwordOnly && claim.aal !== aal) || claim.sub !== config.id || remaining < 1) return null;
  try {
    // The local fields are never trusted alone: the exact token must first be accepted by this project's Auth.
    const user = userValue.parse(await authRequest(config, "/user", { access: token }));
    if (user.id !== config.id || user.email.toLowerCase() !== config.email.toLowerCase()) return null;
    const factor = user.factors?.find(f => f.factor_type === "totp" && f.status === "verified");
    if (passwordOnly) {
      const now = Math.floor(Date.now()/1000);
      const password = claim.amr?.find(f => f.method === "password" && f.timestamp <= now && f.timestamp > now - 900);
      if (!password) return null;
      return {token, factor, remaining: Math.min(remaining, password.timestamp + 900 - now)};
    }
    if (!factor) return null;
    return { token, factor, remaining };
  } catch { return null; }
}

export async function beginStoreAdmin(password: unknown) {
  const config = storeAdminSettings();
  if (!config || typeof password !== "string" || password.length < 1 || password.length > 512) return false;
  try {
    const data = z.object({ access_token: tokenValue }).parse(
      await authRequest(config, "/token?grant_type=password", { body: { email: config.email, password } }),
    );
    const test = netlifyPasswordOnly();
    const session = await verified(config, data.access_token, "aal1", test);
    if (!session) return false;
    (await cookies()).set(test ? testFull : pending, session.token, { ...cookieOptions, maxAge: Math.min(test ? 900 : 300, session.remaining) });
    return true;
  } catch { return false; }
}

export async function hasStoreAdminPending() {
  const config = storeAdminSettings();
  return Boolean(!netlifyPasswordOnly() && config && await verified(config, (await cookies()).get(pending)?.value, "aal1"));
}

export async function finishStoreAdmin(code: unknown) {
  const config = storeAdminSettings();
  if (netlifyPasswordOnly() || !config || typeof code !== "string" || !/^\d{6}$/.test(code)) return false;
  const jar = await cookies();
  const first = await verified(config, jar.get(pending)?.value, "aal1");
  if (!first?.factor) return false;
  try {
    const path = `/factors/${first.factor.id}`;
    const challenge = z.object({ id: uuid }).parse(
      await authRequest(config, path + "/challenge", { access: first.token, body: {} }),
    );
    const result = z.object({ access_token: tokenValue }).parse(await authRequest(config, path + "/verify", {
      access: first.token, body: { challenge_id: challenge.id, code },
    }));
    const session = await verified(config, result.access_token, "aal2");
    if (!session) return false;
    jar.set(pending, "", { ...cookieOptions, maxAge: 0 });
    jar.set(full, session.token, { ...cookieOptions, maxAge: Math.min(900, session.remaining) });
    return true;
  } catch { return false; }
}

export async function storeAdminSession() {
  const config = storeAdminSettings();
  const test = netlifyPasswordOnly();
  const session = config && await verified(config, (await cookies()).get(test ? testFull : full)?.value, "aal2", test);
  return config && session ? { key: config.key, token: session.token } : null;
}
export async function hasStoreAdmin() {
  return Boolean(await storeAdminSession());
}

export async function clearStoreAdmin() {
  const jar = await cookies();
  const config = storeAdminSettings();
  const token = tokenValue.safeParse(jar.get(netlifyPasswordOnly() ? testFull : full)?.value);
  jar.set(testFull, "", { ...cookieOptions, maxAge: 0 });
  jar.set(full, "", { ...cookieOptions, maxAge: 0 });
  jar.set(pending, "", { ...cookieOptions, maxAge: 0 });
  if (config && token.success) {
    await authRequest(config, "/logout?scope=local", { access: token.data, post: true }).catch(() => undefined);
  }
}

/** An already authenticated, fresh Supabase recovery session can change only the pinned owner's password. */
export async function recoverStoreAdmin(value: unknown, password: unknown, repeated: unknown) {
  const config = storeAdminSettings();
  const token = tokenValue.safeParse(value);
  if (!netlifyPasswordOnly() || !config || !token.success || typeof password !== "string"
    || password !== repeated || password.length < 14 || password.length > 128) return false;
  const claim = readClaim(token.data);
  const now = Math.floor(Date.now()/1000);
  if (!recentRecoveryClaim(claim,config.id,now)) return false;
  try {
    const user = userValue.parse(await authRequest(config, "/user", {access: token.data}));
    if (user.id !== config.id || user.email.toLowerCase() !== config.email.toLowerCase()) return false;
    const updated = await fetch(origin + "/user", {method:"PUT", headers:{
      apikey: config.key, Authorization:`Bearer ${token.data}`, "Content-Type":"application/json", Accept:"application/json",
    }, body: JSON.stringify({password}), cache:"no-store", redirect:"error", signal:AbortSignal.timeout(6000)});
    if (!updated.ok) return false;
    const result = userValue.parse(await updated.json());
    if (result.id !== config.id || result.email.toLowerCase() !== config.email.toLowerCase()) return false;
    await authRequest(config, "/logout?scope=local", {access:token.data, post:true}).catch(()=>undefined);
    return true;
  } catch {return false;}
}
