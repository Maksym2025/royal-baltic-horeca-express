"use server";
import { cookies } from "next/headers";
import { put } from "@vercel/blob";
import { rehearsal } from "@/lib/rehearsal";
import { hasStoreAdmin } from "@/lib/server/store-admin-auth";
import {
  schema,
  key,
  pack,
  locationKey,
  sharedToken,
} from "@/lib/server/preview-offers";

export async function applyOffers(
  data: unknown,
  mode: "draft" | "reset" | "shared",
  etag: string,
) {
  if (!rehearsal()) return "closed";
  const jar = await cookies();
  if (mode === "reset") {
    jar.delete(key);
    return "reset";
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) return "invalid";
  if (mode === "shared") {
    if (
      parsed.data.some((p) =>
        p.gallery?.some((s) => s.file.startsWith("local-")),
      )
    )
      return "invalid";
    const token = sharedToken();
    if (!token || !(await hasStoreAdmin())) return "closed";
    try {
      await put(locationKey, JSON.stringify(parsed.data), {
        token,
        access: "private",
        addRandomSuffix: false,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
        contentType: "application/json",
      });
    } catch {
      return "conflict";
    }
    jar.delete(key);
    return "shared";
  }
  if (mode !== "draft") return "closed";
  const value = pack(parsed.data);
  if (
    value.length > 3700 ||
    Buffer.byteLength(JSON.stringify(parsed.data)) > 90000
  )
    return "large";
  jar.set(key, value, {
    httpOnly: true,
    secure: !!process.env.VERCEL,
    path: "/",
    sameSite: "lax",
    maxAge: 604800,
  });
  return "draft";
}
