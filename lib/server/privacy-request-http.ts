import { z } from "zod";

export const requestTypes = [
  "access", "rectification", "erasure", "restriction", "portability",
  "objection", "withdraw_consent", "other",
] as const;

function validText(value: string, multiline = false) {
  return [...value].every((char) => {
    const code = char.codePointAt(0)!;
    return (code >= 32 && code !== 127 && !(code >= 0xd800 && code <= 0xdfff))
      || (multiline && (code === 9 || code === 10 || code === 13));
  });
}
const oneLine = (max: number) => z.string().trim().max(max).refine((value) => validText(value));
const formSchema = z.object({
  requestType: z.enum(requestTypes),
  email: z.string().trim().email().max(254),
  name: oneLine(120).optional().default(""),
  company: oneLine(180).optional().default(""),
  details: z.string().trim().min(10).max(4000).refine((value) => validText(value, true)),
  language: z.enum(["fr", "de", "en", "ru"]),
  submissionId: z.string().uuid(),
  website: z.string().max(1024).optional().default(""),
}).strict();

export type PrivacySubmission = Omit<z.infer<typeof formSchema>, "website">;
type Outcome = { state: "stored" | "replayed"; reference: string } | { state: "limited" | "conflict" };
const MAX_BYTES = 32 * 1024;

function json(value: unknown, status: number, extra?: Record<string, string>) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store", ...extra },
  });
}

async function parseBody(request: Request) {
  const size = request.headers.get("content-length");
  if (size && (!/^\d+$/.test(size) || Number(size) > MAX_BYTES)) return { status: 413 } as const;
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 } as const;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > MAX_BYTES) {
        void reader.cancel().catch(() => undefined);
        return { status: 413 } as const;
      }
      text += decoder.decode(part.value, { stream: true });
    }
    text += decoder.decode();
    return { data: JSON.parse(text) as unknown };
  } catch {
    void reader.cancel().catch(() => undefined);
    return { status: 400 } as const;
  } finally {
    reader.releaseLock();
  }
}

export function privacyRequestHandler(config: {
  enabled: () => boolean;
  save: (submission: PrivacySubmission) => Promise<Outcome>;
}) {
  return async function post(request: Request) {
    if (!config.enabled()) return json({ error: "unavailable" }, 503);
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return json({ error: "invalid_origin" }, 403);
    if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json")
      return json({ error: "invalid_content_type" }, 415);

    const body = await parseBody(request);
    if (!("data" in body)) return json({ error: "invalid_body" }, body.status ?? 400);
    const parsed = formSchema.safeParse(body.data);
    if (!parsed.success) return json({ error: "invalid_request" }, 400);
    const { website, ...submission } = parsed.data;
    // Do not write honeypot-filled submissions or imply they were recorded.
    if (website) return json({ error: "invalid_request" }, 400);

    try {
      const outcome = await config.save(submission);
      if (outcome.state === "limited")
        return json({ error: "rate_limited" }, 429, { "Retry-After": "3600" });
      if (outcome.state === "conflict") return json({ error: "submission_conflict" }, 409);
      if ("reference" in outcome) return json({ reference: outcome.reference }, outcome.state === "stored" ? 201 : 200);
      return json({ error: "unavailable" }, 503);
    } catch {
      // Neither provider errors (which may contain SQL values) nor form data enter logs.
      console.error("HoReCa privacy request storage unavailable");
      return json({ error: "unavailable" }, 503);
    }
  };
}
