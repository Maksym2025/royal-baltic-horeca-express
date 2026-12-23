import test from "node:test";
import assert from "node:assert/strict";
import { recoverStoreAdmin } from "../lib/server/store-admin-auth.ts";
const root="11111111-1111-4111-8111-111111111111", other="22222222-2222-4222-8222-222222222222";
const origin="https://rvefhqqlchnqjrnxzpnh.supabase.co/auth/v1";
const email="owner@example.test", pw="local-synthetic-pass-12345";
const config={HORECA_NETLIFY_SHOWCASE:"1",HORECA_NETLIFY_ADMIN_ENABLED:"1",HORECA_NETLIFY_ADMIN_PASSWORD_ONLY:"1",HORECA_CATALOG_SUPABASE_PROJECT_REF:"rvefhqqlchnqjrnxzpnh",HORECA_STORE_ADMIN_PUBLISHABLE_KEY:"sb_publishable_synthetic0000000000",HORECA_STORE_ROOT_ID:root,HORECA_STORE_ROOT_EMAIL:email};
function token(sub=root, method="otp", age=0){const now=Math.floor(Date.now()/1000);
 return "aaa."+Buffer.from(JSON.stringify({sub,iss:origin,aud:"authenticated",aal:"aal1",exp:now+3600,amr:[{method,timestamp:now-age}]})).toString("base64url")+".bbb";
}
test("owner recovery changes only password after server verification, refuses unverified or other identities",async()=>{
 const originalFetch=global.fetch, saved=Object.fromEntries(Object.keys(config).map(k=>[k,process.env[k]]));Object.assign(process.env,config);
 let calls=[], user={id:root,email,email_confirmed_at:"2026-01-01"};
 global.fetch=async (url, opts={})=>{
  calls.push({url,method:opts.method,body:opts.body});
  assert.ok(String(url).startsWith(origin));
  if(String(url).endsWith("/logout?scope=local"))return new Response(null,{status:204});
  return Response.json(user);
 };
 try{
  for(const t of [token(other),token(root,"password"),token(root,"otp",900),"bad"]){assert.equal(await recoverStoreAdmin(t,pw,pw),false);}
  assert.equal(await recoverStoreAdmin(token(),pw,"mismatch"),false);assert.equal(calls.length,0);
  user={...user,id:other};assert.equal(await recoverStoreAdmin(token(),pw,pw),false);assert.equal(calls.length,1);
  calls=[];user={id:root,email,email_confirmed_at:"2026-01-01"};
  assert.equal(await recoverStoreAdmin(token(),pw,pw),true);
  assert.deepEqual(calls.map(x=>[x.url,x.method]),[[origin+"/user","GET"],[origin+"/user","PUT"],[origin+"/logout?scope=local","POST"]]);
  assert.deepEqual(JSON.parse(calls[1].body),{password:pw});
 }finally{global.fetch=originalFetch;for(const [k,v] of Object.entries(saved)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});
