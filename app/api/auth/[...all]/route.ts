import { hostedAuthResponse } from '@/lib/server/netlify-customer-auth';
import { netlifyShowcase } from '@/lib/isolated-storefront';
import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/lib/auth';
import { apiError } from '@/lib/server/db';
import { candidateAuthRequestAllowed, customerAccessPolicy } from '@/lib/customer-access-policy';

function reject(status: number) {
  return Response.json({ error: status === 503 ? "CUSTOMER_ACCESS_NOT_OPEN" : "CUSTOMER_AUTH_REQUEST_REJECTED" }, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

async function candidateGuard(request: Request) {
  if (process.env.HORECA_CUSTOMER_ACCESS_ENABLED !== "1" && process.env.HORECA_CUSTOMER_ACCESS_PREVIEW !== "1") return null;
  const policy = customerAccessPolicy();
  if (policy.mode !== "connected" || !policy.origin) return reject(503);
  let body: unknown = {};
  if (request.method === "POST") {
    if (request.headers.get("origin") !== policy.origin) return reject(403);
    if (request.body) {
      // Read only a bounded cloned body; Better Auth still receives the untouched request.
      const contentType = request.headers.get("content-type");
      if (!contentType?.toLowerCase().startsWith("application/json")) return reject(403);
      const reader = request.clone().body?.getReader();
      try {
        const decoder = new TextDecoder();
        let size = 0, raw = "";
        if (reader) {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 32_000) {
              // Don't wait for the other tee branch; the request is rejected here.
              void reader.cancel().catch(() => {});
              return reject(413);
            }
            raw += decoder.decode(value, {stream:true});
          }
        }
        raw += decoder.decode();
        body = raw ? JSON.parse(raw) : {};
      } catch { return reject(403); }
      finally { reader?.releaseLock(); }
    }
  }
  if (!candidateAuthRequestAllowed(request.method, request.url, request.headers.get("origin"), body, policy.origin)) return reject(403);
  return null;
}

export async function GET(request: Request) {
  if (netlifyShowcase()) return hostedAuthResponse(request);
  const guard = await candidateGuard(request);
  if (guard) return guard;
  try { return await toNextJsHandler(getAuth()).GET(request); }
  catch (error) { return apiError(error); }
}
export async function POST(request: Request) {
  if (netlifyShowcase()) return hostedAuthResponse(request);
  const guard = await candidateGuard(request);
  if (guard) return guard;
  try { return await toNextJsHandler(getAuth()).POST(request); }
  catch (error) { return apiError(error); }
}
