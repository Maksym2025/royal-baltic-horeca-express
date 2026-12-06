import { createHash, randomUUID } from "node:crypto";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { PrivacySubmission } from "./privacy-request-http";

export function privacyRequestEnabled() {
  return process.env.HORECA_PRIVACY_REQUEST_ENABLED === "1" && Boolean(process.env.DATABASE_URL);
}

export async function savePrivacyRequest(submission: PrivacySubmission) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing database configuration");
  const sql = neon(url);
  return storePrivacyRequest(sql, submission);
}

type Sql = NeonQueryFunction<false, false>;

export async function storePrivacyRequest(sql: Sql, submission: PrivacySubmission) {
  const { submissionId, requestType, email, name, company, details, language } = submission;
  const digest = createHash("sha256").update(JSON.stringify([requestType, email, name, company, details, language])).digest("hex");
  const reference = `RB-DSR-${randomUUID().toUpperCase()}`;
  // A separate statement at READ COMMITTED gives this safety-capped queue a fresh locked
  // snapshot. Concurrent Vercel functions share the same limit and replay decision.
  const [, rows] = await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(735126, 628004)`,
    sql`WITH existing AS (
      SELECT request_reference, payload_digest, submitted_at
      FROM public.horeca_privacy_requests WHERE submission_id = ${submissionId}::uuid
    ), inserted AS (
      INSERT INTO public.horeca_privacy_requests (
        submission_id, payload_digest, request_reference, request_type,
        requester_email, requester_name, company_name, details, language
      )
      SELECT ${submissionId}::uuid, ${digest}, ${reference}, ${requestType},
             ${email}, NULLIF(${name}, ''), NULLIF(${company}, ''), ${details}, ${language}
      WHERE NOT EXISTS (SELECT 1 FROM existing)
        AND (SELECT count(*) FROM public.horeca_privacy_requests
             WHERE submitted_at > statement_timestamp() - interval '1 hour') < 60
      RETURNING request_reference
    )
    SELECT 'stored' AS state, request_reference FROM inserted
    UNION ALL
    SELECT CASE WHEN payload_digest = ${digest}
                      AND submitted_at > statement_timestamp() - interval '24 hours'
                THEN 'replayed' ELSE 'conflict' END,
           CASE WHEN payload_digest = ${digest}
                      AND submitted_at > statement_timestamp() - interval '24 hours'
                THEN request_reference ELSE NULL END
    FROM existing`,
  ], { isolationLevel: "ReadCommitted" });
  const result = rows[0];
  if (!result) return { state: "limited" as const };
  if ((result.state === "stored" || result.state === "replayed") && typeof result.request_reference === "string")
    return { state: result.state as "stored" | "replayed", reference: result.request_reference };
  if (result.state === "conflict") return { state: "conflict" as const };
  throw new Error("Unexpected queue result");
}
