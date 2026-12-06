import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";
export const maxDuration = 20;
const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex = /^[a-f0-9]{64}$/;
const reply = (data: object, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff" } });
const cookieName = "__Host-rb-consultation";

async function requestPayload(req: Request) {
  if (!req.body || req.headers.get("content-type")?.split(";")[0] !== "application/json") return null;
  const reader = req.body.getReader();
  let length = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const feed = await reader.read();
      if (feed.done) break;
      length += feed.value.length;
      if (length > 5000) return null;
      chunks.push(feed.value);
    }
    const value = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch { return null; }
  finally { void reader.cancel().catch(() => undefined); reader.releaseLock(); }
}

function endpoint() {
  const phase = process.env.VERCEL_ENV;
  const host = process.env.RB_CONSULT_CRM_URL;
  const site = process.env.RB_CONSULT_STOREFRONT_ORIGIN;
  const secret = process.env.RB_CONSULT_VISITOR_SECRET;
  if (process.env.HORECA_CONSULT_ENABLED !== "1" || !host || !site || !secret || !hex.test(secret)) return;
  const url = new URL(host), origin = new URL(site);
  if (url.protocol !== "https:" || url.origin !== host || origin.protocol !== "https:" || origin.origin !== site ||
      !(phase === "production" && url.hostname === "royalbaltic.trade" ||
        phase === "preview" && url.hostname.startsWith("rb-") && url.hostname.endsWith("-maksym2025s-projects.vercel.app"))) return;
  return { url: url.origin + "/api/internal/horeca-consultation/visitor", site, secret };
}

export async function POST(req: Request) {
  try {
    const target = endpoint();
    if (!target || req.headers.get("origin") !== target.site) return reply({ error:"unavailable" },404);
    const input = await requestPayload(req);
    if (!input) return reply({ error:"invalid" },400);
    const { op, text, requestId, restart } = input;
    if (!(
      op === "read" && Object.keys(input).length === 1 ||
      op === "start" && (Object.keys(input).length===1 || Object.keys(input).length===2 && restart === true) ||
      op === "send" && Object.keys(input).length === 3 && typeof requestId === "string" && id.test(requestId) &&
      typeof text === "string" && text.trim().length > 0 && text.length <= 1200 && Buffer.byteLength(text) <= 4800
    )) return reply({ error:"invalid" },400);

    const saved = (await cookies()).get(cookieName)?.value?.split(".");
    let session = saved?.length===2 && id.test(saved[0]) && hex.test(saved[1]) ? saved : undefined;
    if (!session && op !== "start") return reply({ error:"not_found" },404);
    const invoke = async (label: string, values: string[]) => {
      const upstream = await fetch(target.url, {
        method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(13500),
        headers:{Authorization:"Bearer "+target.secret,"Content-Type":"application/json"},
        body: JSON.stringify({ op:label, callId:values[0], visitorDigest:createHash("sha256").update(values[1]).digest("hex"),
          ...(label==="send" ? { requestId, text } : {}) }),
      });
      const length = upstream.headers.get("content-length");
      if (length && Number(length)>1_100_000) throw Error();
      const payload = await upstream.json();
      return { payload, status:upstream.status };
    };
    let seal = false;
    if (session && op==="start" && restart) {
      const check = await invoke("read",session);
      if (check.status===200 && ["closed","expired"].includes(check.payload?.state)) session = undefined;
    }
    if (!session) { session = [randomUUID(),randomBytes(32).toString("hex")]; seal = true; }
    let result;
    try { result=await invoke(op,session); } catch { result={payload:{error:"unavailable"},status:503}; }
    const response = reply(result.payload,result.status);
    if (seal) response.cookies.set(cookieName,session.join("."),{secure:true,httpOnly:true,sameSite:"strict",path:"/",maxAge:7200});
    return response;
  } catch { return reply({error:"unavailable"},503); }
}
