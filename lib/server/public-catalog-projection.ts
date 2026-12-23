import { Pool } from "pg";
import { z } from "zod";
import { netlifyShowcase } from "../isolated-storefront";
import type { LiveProduct } from "../live-api";

const translation = z.strictObject({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000),
});
const optionalText = z.string().trim().max(200).nullable().optional();
const cards = z.array(z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/),
  title: translation.shape.title,
  description: translation.shape.description.nullable(),
  category: z.string().trim().min(1).max(80),
  origin: optionalText,
  species: optionalText,
  unitWeight: optionalText,
  packageType: z.string().trim().max(120),
  imageUrl: z.string().max(512).nullable(),
  storageCondition: z.enum(["chilled", "frozen", "unspecified"]).optional(),
  storageTemperature: optionalText,
  cartonsPerPallet: z.number().int().positive().max(400).nullable().optional(),
  translations: z.strictObject({
    fr: translation.optional(), de: translation.optional(), en: translation.optional(),
    ru: translation.optional(), ar: translation.optional(),
  }),
})).max(500);

function imageIsAllowed(path: string | null, mediaHost: string | undefined) {
  if (path === null) return true;
  if (/^\/images\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|avif)$/i.test(path)) return true;
  try {
    const url = new URL(path);
    return url.protocol === "https:" && Boolean(mediaHost) && url.host === mediaHost
      && !url.username && !url.password && !url.search && !url.hash
      && /\.(?:png|jpe?g|webp|avif)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function parseCatalogProjection(row: { cards: unknown; validUntil: unknown }, now: number, mediaHost?: string) {
  const expiry = row.validUntil instanceof Date ? row.validUntil.getTime()
    : typeof row.validUntil === "string" ? Date.parse(row.validUntil) : Number.NaN;
  if (!Number.isFinite(expiry) || expiry <= now) throw new Error("CATALOG_PROJECTION_EXPIRED");
  const parsed = cards.parse(row.cards);
  const seen = new Set<string>();
  return parsed.map((card): LiveProduct & { storageCondition?: "chilled" | "frozen" | "unspecified" } => {
    if (seen.has(card.id) || !imageIsAllowed(card.imageUrl, mediaHost)) throw new Error("CATALOG_PROJECTION_INVALID");
    seen.add(card.id);
    // Display cards can never become offers. Only the authenticated commerce
    // provider knows the current commercial terms and stock.
    return {
      ...card, origin: card.origin ?? null, species: card.species ?? null, unitWeight: card.unitWeight ?? null,
      priceNetto: 0, vatRate: 0, stock: 0, stockStatus: "out_of_stock", active: true, images: [],
    };
  });
}

export type CatalogSource = "legacy" | "projection";
export function publicCatalogSource(value?: string, environment?: string): CatalogSource {
  if (environment === "production") {
    // A missing or misspelled setting must not select the CRM's legacy database.
    if (!value || value === "projection") return "projection";
    throw new Error("CATALOG_PROJECTION_CONFIG");
  }
  if (value === "projection") return value;
  if (!value || value === "legacy") return "legacy";
  throw new Error("CATALOG_PROJECTION_CONFIG");
}

export function catalogProjectionPoolConfig(
  connectionString?: string, projectRef?: string, ca?: string, production = false, netlify = false,
) {
  if (!connectionString || !projectRef || !/^[a-z0-9]{20}$/.test(projectRef)) throw new Error("CATALOG_PROJECTION_CONFIG");
  const url = new URL(connectionString);
  if (netlify && (!production || projectRef !== productionProject)) throw new Error("CATALOG_PROJECTION_CONFIG");
  const role = netlify ? "horeca_catalog_netlify_reader" : production ? "horeca_catalog_prod_reader" : "horeca_catalog_reader";
  const direct = url.hostname === `db.${projectRef}.supabase.co` && url.port === "5432" && url.username === role;
  const pooled = /^[A-Za-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname)
    && url.port === "6543" && url.username === `${role}.${projectRef}`;
  if (!["postgres:", "postgresql:"].includes(url.protocol) || (!direct && !pooled)
      || url.pathname !== "/postgres" || !url.password || url.search || url.hash) {
    throw new Error("CATALOG_PROJECTION_CONFIG");
  }
  return {
    connectionString, ssl: { rejectUnauthorized: true as const, ...(ca ? { ca } : {}) },
    max: 2, connectionTimeoutMillis: netlify ? 5000 : 1800, query_timeout: netlify ? 5000 : 2200, idleTimeoutMillis: 3000,
  };
}

export const catalogProjectionSelect = 'SELECT cards, valid_until AS "validUntil" FROM horeca_showcase.catalog_projection WHERE singleton';
// Official Supabase public CA (prod-ca-2021.crt), scoped to the dedicated HoReCa project.
// Source: https://supabase.com/docs/guides/integrations/build-a-supabase-oauth-integration/database-token-access-for-trusted-partners
const horecaSupabaseCA = `-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----`;

const productionProject = "rvefhqqlchnqjrnxzpnh";

export function netlifyCatalogConnectionString(password?: string) {
  if (!password) throw new Error("CATALOG_PROJECTION_CONFIG");
  return `postgresql://horeca_catalog_netlify_reader.${productionProject}:${encodeURIComponent(password)}@aws-0-eu-central-1.pooler.supabase.com:6543/postgres`;
}
const previewCardPrefix = "rb-horeca-preview-";

export function catalogProjectionRows(
  rows: { cards: unknown; validUntil: unknown }[], now: number,
  mediaHost?: string, production = false,
) {
  // A freshly created production catalog may be intentionally empty.
  if (production && rows.length === 0) return [];
  if (rows.length !== 1) throw new Error("CATALOG_PROJECTION_UNAVAILABLE");
  if (!production) return parseCatalogProjection(rows[0], now, mediaHost);
  const items = cards.parse(rows[0].cards).filter(card => !card.id.toLowerCase().startsWith(previewCardPrefix));
  // Reserved preview cards remain invisible even while their publication is active.
  if (items.length === 0) return [];
  return parseCatalogProjection({ ...rows[0], cards: items }, now, mediaHost);
}

let pool: Pool | undefined;

function catalogPool() {
  const netlify = netlifyShowcase();
  const production = process.env.VERCEL_ENV === "production" || netlify;
  const projectRef = process.env.HORECA_CATALOG_SUPABASE_PROJECT_REF;
  if (production && projectRef !== productionProject) {
    if (netlify) console.warn("Catalog projection configuration failed: project");
    throw new Error("CATALOG_PROJECTION_CONFIG");
  }
  if (!pool) {
    try {
      pool = new Pool(catalogProjectionPoolConfig(
        netlify ? netlifyCatalogConnectionString(process.env.HORECA_CATALOG_NETLIFY_PASSWORD) : process.env.HORECA_CATALOG_DATABASE_URL, projectRef,
        process.env.HORECA_CATALOG_DATABASE_CA ?? (projectRef === productionProject ? horecaSupabaseCA : undefined),
        production, netlify,
      ));
    } catch (error) {
      if (netlify) console.warn("Catalog projection configuration failed: reader URI");
      throw error;
    }
    pool.on("error", () => console.error("Public catalog projection connection failed."));
  }
  return pool;
}
export async function readNetlifyMerchandising() {
  if (!netlifyShowcase()) throw Error("NETLIFY_ONLY");
  return (await catalogPool().query("SELECT product_id, price_kg_cents, available, editor FROM horeca_showcase.netlify_merchandising")).rows as unknown;
}
export async function readPublicCatalogProjection(options: { allowUnpublished?: boolean } = {}) {
  const netlify = netlifyShowcase();
  const production = process.env.VERCEL_ENV === "production" || netlify;
  const { rows } = await catalogPool().query<{ cards: unknown; validUntil: unknown }>(catalogProjectionSelect).catch((error: unknown) => {
    const code = error instanceof Error && "code" in error ? error.code : undefined;
    const failure =
      code === "28P01" || code === "28000" ? "authentication" :
      code === "42501" ? "permission" :
      code === "42P01" ? "missing_relation" :
      code === "SELF_SIGNED_CERT_IN_CHAIN" || code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
      code === "UNABLE_TO_GET_ISSUER_CERT_LOCALLY" || code === "DEPTH_ZERO_SELF_SIGNED_CERT" ||
      code === "ERR_TLS_CERT_ALTNAME_INVALID" || code === "CERT_HAS_EXPIRED" ? "tls_certificate" :
      code === "ENOTFOUND" || code === "EAI_AGAIN" || code === "ETIMEDOUT" ||
      code === "ECONNREFUSED" || code === "ECONNRESET" ? "network" :
      error instanceof Error && /timeout|timed out/i.test(error.message) ? "timeout" : "other";
    if (netlify || process.env.VERCEL_ENV === "preview") console.warn("Catalog projection query failed:", failure);
    throw error;
  });
  if (netlify || process.env.VERCEL_ENV === "preview") console.info("Catalog projection SQL read succeeded.");
  if (options.allowUnpublished && rows.length === 0) return [];
  return catalogProjectionRows(rows, Date.now(), process.env.HORECA_CATALOG_IMAGE_HOST, production);
}

export async function readTestMedia(id:string) {
 if(!netlifyShowcase() || !/^media-[0-9a-f]{32}$/.test(id))return null;
 const result=await catalogPool().query("SELECT body FROM horeca_showcase.netlify_media WHERE id=$1",[id]);
 const body=result.rows[0]?.body;
 return Buffer.isBuffer(body)&&body.length<=100000?body:null;
}
