import { z } from "zod";
import { createHash } from "node:crypto";
import { rehearsal } from "@/lib/rehearsal";
import { limit } from "@/lib/express-offers";
import { offers } from "@/lib/server/preview-offers";
const order = z
  .object({
    key: z.string().uuid(),
    lines: z
      .array(
        z
          .object({
            id: z.string().max(80),
            n: z.number().int().positive(),
            cents: z.number().int().positive(),
          })
          .strict(),
      )
      .min(1)
      .max(50),
    company: z.string().trim().min(2).max(100),
    email: z.string().email().max(160),
    address: z.string().trim().min(6).max(240),
    country: z.enum(["FR", "DE", "AT", "CH"]),
    method: z.enum(["invoice", "decline"]),
  })
  .strict();
function result(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: Request) {
  if (!rehearsal()) return new Response(null, { status: 404 });
  const origin = req.headers.get("origin");
  if (
    !origin ||
    (new URL(req.url).protocol === "https:" &&
      !origin.startsWith("https://")) ||
    origin.split("://")[1] !== req.headers.get("host") ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 12000
  )
    return result(null, 403);
  const body = order.safeParse(await req.json().catch(() => null));
  if (!body.success) return result(null, 400);
  const { lines, key, method } = body.data;
  let amount = 0,
    weight = 0;
  const seen = new Set<string>();
  const catalog = await offers();
  for (const line of lines) {
    const p = catalog.find((p) => p.id === line.id);
    if (
      !p ||
      seen.has(p.id) ||
      line.n < (p.minimum || 1) ||
      limit(p) < line.n ||
      p.cents !== line.cents
    )
      return result(null, 409);
    seen.add(p.id);
    amount += p.cents * line.n;
    weight += p.kg * line.n;
  }
  if (method === "decline") return result(null, 402);
  // Idempotent simulation, no customer details in the receipt, no external side effects.
  const reference =
    "TEST-" +
    createHash("sha256")
      .update(key + JSON.stringify(lines))
      .digest("hex")
      .slice(0, 12)
      .toUpperCase();
  return result({ reference, lines, amount, weight, paid: false });
}
