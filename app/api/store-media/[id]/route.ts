import {readTestMedia} from "@/lib/server/public-catalog-projection";
export const dynamic = "force-dynamic";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
 try {
  const {id}=await params;
  const bytes=await readTestMedia(id);
  if(!bytes)return new Response(null,{status:404});
  return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"image/webp","X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
 }catch { return new Response(null,{status:404}); }
}
