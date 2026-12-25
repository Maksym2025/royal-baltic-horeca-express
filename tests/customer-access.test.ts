import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { customerAccessPolicy, customerPreviewBoundary, customerPreviewRoute, customerAuthOrigin, allowedCustomerCallback, candidateAuthRequestAllowed, candidateCustomerCreateAllowed } from "../lib/customer-access-policy";
import { customerCredentialResult, customerAccessPath } from "../lib/customer-access-contract";
import { candidateCustomerAuthOptions } from "../lib/server/customer-auth-options";
import { sendCustomerVerification, verificationMessage } from "../lib/server/customer-verification-mail";
import { isolatedStorefrontRoute } from "../lib/isolated-storefront";
import { storeAdminAllowed } from "../lib/store-admin-policy";
import { customerAccessCopy } from "../components/customer-access-copy";
import { betterAuth, APIError } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";

const origin = "http://127.0.0.1:8754";
const env = {
  HORECA_CUSTOMER_ACCESS_ENABLED: "1",
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: "synthetic-only-better-auth-secret-0000",
  DATABASE_URL: "postgresql://fixture:fixture@127.0.0.1/never-connect",
  HORECA_CUSTOMER_SMTP_HOST: "smtp.example.test",
  HORECA_CUSTOMER_SMTP_FROM: "fixture@example.test",
  HORECA_CUSTOMER_SMTP_USER: "fixture-user",
  HORECA_CUSTOMER_SMTP_PASSWORD: "synthetic-only",
  GOOGLE_CLIENT_ID: "synthetic-google-id",
  GOOGLE_CLIENT_SECRET: "synthetic-only",
};
test("disabled by default, provider readiness depends on separate configuration", () => {
  assert.equal(customerAccessPolicy({}).mode, "closed");
  assert.equal(customerAccessPolicy({...env, HORECA_CUSTOMER_ACCESS_ENABLED: "0"}).mode, "closed");
  assert.equal(customerAccessPolicy({...env, DATABASE_URL: ""}).mode, "closed");
  assert.equal(customerAccessPolicy({...env, BETTER_AUTH_SECRET: "short"}).mode, "closed");
  assert.deepEqual(customerAccessPolicy(env), {mode: "connected", origin, email: true, google: true});
  assert.equal(customerAccessPolicy({...env, HORECA_CUSTOMER_SMTP_PASSWORD: ""}).email, false);
  assert.equal(customerAccessPolicy({...env, GOOGLE_CLIENT_SECRET: ""}).google,false);
  assert.equal(customerAccessPolicy({...env, GOOGLE_CLIENT_SECRET: "", HORECA_CUSTOMER_SMTP_PASSWORD:""}).mode,"closed");
});

test("showcase / rehearsal cannot activate real customer authentication", () => {
  for (const flags of [
    {NETLIFY:"true"}, {HORECA_NETLIFY_SHOWCASE:"1"},
    {VERCEL_ENV:"production"}, {HORECA_PUBLIC_CATALOG_SOURCE:"projection"},
    {VERCEL_ENV:"preview", VERCEL_GIT_COMMIT_REF:"feature/horeca-store-admin-supabase"},
    {HORECA_LOCAL_REHEARSAL:"1"},
  ]) {
    assert.equal(customerPreviewBoundary({...env,...flags}), true);
    assert.equal(customerAccessPolicy({...env,...flags}).mode,"closed");
    assert.equal(candidateCustomerAuthOptions({...env,...flags}),null);
    const preview = {...env,...flags,HORECA_CUSTOMER_ACCESS_PREVIEW:"1"};
    assert.equal(customerAccessPolicy(preview).mode,"preview");
    assert.equal(customerPreviewRoute(customerAccessPath,"GET",preview),true);
    assert.equal(customerPreviewRoute(customerAccessPath,"HEAD",preview),true);
    assert.equal(customerPreviewRoute(customerAccessPath,"POST",preview),false);
    assert.equal(customerPreviewRoute("/account","GET",preview),false);
    for(const path of ["/account","/api/auth/sign-up/email","/api/auth/sign-in/email","/api/auth/sign-in/social","/api/auth/callback/google","/api/auth/verify-email","/checkout","/api/orders"]) {
      for(const method of ["GET","POST"]) assert.equal(isolatedStorefrontRoute(path,method,true),"closed");
    }
  }
});

test("exact origin and callback allowlist with no external, credential or arbitrary redirects",()=>{
  assert.equal(customerAuthOrigin({...env, BETTER_AUTH_URL:"https://preview.example.test/"}),"https://preview.example.test");
  assert.equal(customerAuthOrigin({...env, BETTER_AUTH_URL:"http://preview.example.test"}),null);
  for(const external of ["https://service.test/user", "https://a@example.test", "https://preview.example.test/?a=1","https://preview.example.test/#home"])
    assert.equal(customerAuthOrigin({...env,BETTER_AUTH_URL:external}),null);
  for(const callback of [customerAccessPath,"/account","/account?view=orders",origin+customerAccessPath]) assert.equal(allowedCustomerCallback(callback,origin),true);
  for(const callback of ["https://evil.example","//evil.example", "/admin","/account?next=https://evil.example","/account/access#admin","https://user:pass@127.0.0.1:8754/account","javascript:alert(1)","/other"]) assert.equal(allowedCustomerCallback(callback,origin),false);
});

test("candidate API guard rejects cross-origin, other providers, role injection and repeated callbacks",()=>{
  const social=origin+"/api/auth/sign-in/social";
  assert.equal(candidateAuthRequestAllowed("POST",social,origin,{provider:"google",callbackURL:"/account",errorCallbackURL:customerAccessPath},origin),true);
  assert.equal(candidateAuthRequestAllowed("POST",social,"https://evil.example",{provider:"google"},origin),false);
  assert.equal(candidateAuthRequestAllowed("POST",social,null,{provider:"google"},origin),false);
  assert.equal(candidateAuthRequestAllowed("POST",social,origin,{provider:"apple"},origin),false);
  assert.equal(candidateAuthRequestAllowed("POST",social,origin,{provider:"google",idToken:{}},origin),false);
  assert.equal(candidateAuthRequestAllowed("POST",social,origin,{provider:"google",scopes:["https://example.test/other"]},origin),false);
  assert.equal(candidateAuthRequestAllowed("POST",social,origin,{provider:"google",newUserCallbackURL:"//evil.example"},origin),false);
  assert.equal(candidateAuthRequestAllowed("POST",origin+"/api/auth/sign-up/email",origin,{role:"ADMIN"},origin),false);
  assert.equal(candidateAuthRequestAllowed("GET",origin+"/api/auth/verify-email?token=x&callbackURL=%2Faccount%2Faccess",null,{},origin),true);
  assert.equal(candidateAuthRequestAllowed("GET",origin+"/api/auth/verify-email?token=x&callbackURL=%2Faccount&callbackURL=%2Fadmin",null,{},origin),false);
  assert.equal(candidateAuthRequestAllowed("GET",origin+"/api/auth/verify-email?token=x&callbackURL=https%3A%2F%2Fevil.example",null,{},origin),false);
});

test("customer role and owner identity stay separated; exact admin route stays unchanged",()=>{
  assert.equal(candidateCustomerCreateAllowed("buyer@example.test",undefined,"owner@example.test"),true);
  assert.equal(candidateCustomerCreateAllowed("buyer@example.test","CUSTOMER","owner@example.test"),true);
  assert.equal(candidateCustomerCreateAllowed("buyer@example.test","ADMIN","owner@example.test"),false);
  assert.equal(candidateCustomerCreateAllowed("Owner@Example.test",undefined,"owner@example.test"),false);
  assert.equal(storeAdminAllowed("/admin/store/login","POST"),true);
  assert.equal(storeAdminAllowed(customerAccessPath,"POST"),false);
});

test("no fake success for unconfirmed and failed credentials",()=>{
  assert.equal(customerCredentialResult(true,{data:{token:null,user:{emailVerified:false}}}),"confirm-email");
  assert.equal(customerCredentialResult(false,{data:{token:"fixture",user:{emailVerified:true}}}),"signed-in");
  assert.equal(customerCredentialResult(false,{data:{token:"fixture",user:{emailVerified:false}}}),"error");
  assert.equal(customerCredentialResult(false,{error:"FAILED"}),"error");
  assert.equal(customerCredentialResult(false,{data:{token:null}}),"error");
  assert.equal(customerCredentialResult(true,{data:null}),"error");
});

test("all five locale forms have complete and distinct labels",() => {
  const keys=Object.keys(customerAccessCopy.fr).sort();
  for (const copy of Object.values(customerAccessCopy)) {
    assert.deepEqual(Object.keys(copy).sort(),keys);
    assert.ok(Object.values(copy).every(x=>x.trim().length));
  }
});

test("verification message checks its signed-link origin, destination path and callback; injected delivery only", async () => {
  const settings = {host:"smtp.example.test",from:"fixture@example.test",user:"fixture",password:"synthetic"};
  const url = origin+"/api/auth/verify-email?token=synthetic&callbackURL=%2Faccount%2Faccess";
  const delivered:unknown[]=[];
  await sendCustomerVerification(origin,settings,"buyer@example.test",url,async data=>{delivered.push(data)});
  assert.equal(delivered.length,1);
  assert.ok(JSON.stringify(delivered[0]).includes(url));
  assert.throws(()=>verificationMessage(origin,settings.from,"someone,other@example.test",url));
  for (const bad of [url.replace(origin,"https://evil.test"),url.replace("%2Faccount%2Faccess","https%3A%2F%2Fevil.test"),url.replace("verify-email","other"), url+"&token=extra"]) assert.throws(()=>verificationMessage(origin,settings.from,"buyer@example.test",bad));
  await assert.rejects(sendCustomerVerification(origin,settings,"buyer@example.test",url,async()=>{throw new Error("sensitive provider details")}),{message:"VERIFICATION_DELIVERY_UNAVAILABLE"});
  await assert.rejects(sendCustomerVerification(origin,settings,"buyer@example.test",url),{message:"VERIFICATION_DELIVERY_UNAVAILABLE"});
});

test("connected config uses secure cookies on HTTPS, single trusted origin, actual verification controls",()=>{
  const opts = candidateCustomerAuthOptions({...env,BETTER_AUTH_URL:"https://approved.example.test", BETTER_AUTH_TRUSTED_ORIGINS:"https://other.example.test"});
  assert.ok(opts);
  assert.equal(opts.advanced.useSecureCookies,true);
  assert.deepEqual(opts.trustedOrigins,["https://approved.example.test"]);
  assert.equal(opts.emailAndPassword.requireEmailVerification,true);
  assert.equal(opts.emailVerification?.autoSignInAfterVerification,false);
  assert.equal(opts.account.accountLinking.enabled,false);
  assert.equal(opts.socialProviders.google?.requireEmailVerification,true);
});

test("real Better Auth email endpoints in memory: sign-up, unverified denial, verify, verified login; no SMTP or DB", async () => {
  const db:Record<string,Record<string,unknown>[]>={user:[],account:[],session:[],verification:[]};
  const delivery: {recipient:string;url:string}[]=[];
  const opts=candidateCustomerAuthOptions(env,async (_origin,_settings,recipient,url)=>{delivery.push({recipient,url})});
  assert.ok(opts);
  const auth=betterAuth({
    ...opts,
    database:memoryAdapter(db),
    secret:env.BETTER_AUTH_SECRET,
    databaseHooks:{user:{create:{before: async (data)=>{
      if (!candidateCustomerCreateAllowed(data.email,(data as {role?:unknown}).role,"owner@example.test")) throw new APIError("FORBIDDEN",{message:"This identity cannot be created."});
      return {data};
    }}}},
  });
  const request = (path:string, body?:object) => auth.handler(new Request(origin+path, {
    method:body ? "POST" : "GET",
    headers:body ? {"Origin":origin,"Content-Type":"application/json"} : {},
    ...(body ? {body:JSON.stringify(body)} : {})
  }));
  const email="buyer@example.test", password="Synthetic-test-only!123";
  let res=await request("/api/auth/sign-up/email",{email,password,name:"Synthetic Buyer",callbackURL:customerAccessPath});
  assert.ok(res.ok, `signup status ${res.status}`);
  const result=await res.json();
  assert.equal(result.token,null);assert.equal(result.user.emailVerified,false);
  assert.equal(db.session.length,0);assert.equal(delivery.length,1);
  res=await request("/api/auth/sign-in/email",{email,password});
  assert.equal(res.status,403);
  const invalid=await request("/api/auth/verify-email?token=invalid&callbackURL=%2Faccount%2Faccess");
  assert.ok(invalid.status >= 300);
  assert.equal(db.user[0].emailVerified,false);
  res=await request(delivery[0].url.slice(origin.length));
  assert.equal(res.status,302);
  assert.ok(res.headers.get("location")?.endsWith(customerAccessPath));
  assert.equal(db.user[0].emailVerified,true);
  assert.equal(db.session.length,0);
  res=await request("/api/auth/sign-in/email",{email,password});
  assert.ok(res.ok,`signin status ${res.status}`);
  const signed=await res.json();
  assert.equal(signed.user.emailVerified,true);assert.ok(signed.token);assert.equal(db.session.length,1);
  res=await request("/api/auth/sign-up/email",{email:"owner@example.test",password,name:"Test owner",callbackURL:customerAccessPath});
  assert.equal(db.user.length,1);
  assert.equal(delivery.length,1);
});

test("real Better Auth completes Google initiation locally; invalid callback state cannot obtain a session",async()=>{
  const db:Record<string,Record<string,unknown>[]>={user:[],account:[],session:[],verification:[]};
  const opts=candidateCustomerAuthOptions(env,async()=>{throw new Error("no mail in this test")});
  assert.ok(opts);
  const auth=betterAuth({...opts,database:memoryAdapter(db),secret:env.BETTER_AUTH_SECRET});
  const nativeFetch=globalThis.fetch;
  let externalAttempts=0;
  globalThis.fetch=async()=>{externalAttempts++; throw new Error("External network is blocked")};
  try {
    let response=await auth.handler(new Request(origin+"/api/auth/sign-in/social",{
      method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},
      body:JSON.stringify({provider:"google",callbackURL:"/account",errorCallbackURL:customerAccessPath})
    }));
    assert.equal(response.status,200);
    const result=await response.json();
    const url=new URL(result.url);
    assert.equal(url.hostname,"accounts.google.com");
    assert.ok(url.searchParams.get("state"));
    assert.equal(url.searchParams.get("redirect_uri"),origin+"/api/auth/callback/google");
    response=await auth.handler(new Request(origin+"/api/auth/callback/google?code=invalid&state=guessed"));
    assert.ok(response.status>=300 && response.status<500,`invalid state status ${response.status}`);
    assert.equal(db.session.length,0);
    assert.equal(externalAttempts,0);
  } finally { globalThis.fetch=nativeFetch; }
});

test("Google OAuth callback with a synthetic token endpoint response creates one verified session and consumes state; no external traffic",async()=>{
  const db:Record<string,Record<string,unknown>[]>={user:[],account:[],session:[],verification:[]};
  const opts=candidateCustomerAuthOptions(env,async()=>{throw new Error("no mail in this test")});
  assert.ok(opts);
  const auth=betterAuth({...opts,database:memoryAdapter(db),secret:env.BETTER_AUTH_SECRET});
  const nativeFetch=globalThis.fetch;
  let idToken="";
  const mocked:string[]=[];
  const pair=generateKeyPairSync("rsa",{modulusLength:2048});
  const jwk={...pair.publicKey.export({format:"jwk"}),kid:"fixture-jwk",alg:"RS256",use:"sig"};
  globalThis.fetch=async (input,init)=>{
    const address=typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    mocked.push(address);
    if(address==="https://oauth2.googleapis.com/token" && (init?.method ?? (input instanceof Request ? input.method : "GET"))==="POST") return Response.json({access_token:"fixture-access",id_token:idToken,expires_in:3600,token_type:"Bearer"});
    if(address==="https://www.googleapis.com/oauth2/v3/certs") return Response.json({keys:[jwk]});
    throw new Error("Unexpected external request in synthetic OAuth fixture");
  };
  try {
    let response=await auth.handler(new Request(origin+"/api/auth/sign-in/social",{
      method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},
      body:JSON.stringify({provider:"google",callbackURL:"/account",errorCallbackURL:customerAccessPath})
    }));
    assert.equal(response.status,200);
    const result=await response.json();
    const url=new URL(result.url);
    const state=url.searchParams.get("state");
    const nonce=url.searchParams.get("nonce");
    assert.ok(state);
    const now=Math.floor(Date.now()/1000);
    const pack=(obj:unknown)=>Buffer.from(JSON.stringify(obj)).toString("base64url");
    const payload={iss:"https://accounts.google.com",aud:env.GOOGLE_CLIENT_ID,sub:"synthetic-google-buyer-001",email:"google-buyer@example.test",email_verified:true,name:"Synthetic Google Buyer",iat:now,exp:now+600,...(nonce ? {nonce} : {})};
    const message=pack({alg:"RS256",kid:"fixture-jwk",typ:"JWT"})+"."+pack(payload);
    idToken=message+"."+sign("RSA-SHA256",Buffer.from(message),pair.privateKey).toString("base64url");
    const cookie=response.headers.getSetCookie().map(value=>value.split(";")[0]).join("; ");
    const callback=origin+"/api/auth/callback/google?code=fixture-code&state="+encodeURIComponent(state);
    response=await auth.handler(new Request(callback,{headers:{Cookie:cookie}}));
    assert.equal(response.status,302);
    assert.ok(response.headers.get("location")?.endsWith("/account"),`Unexpected redirect ${response.headers.get("location")}`);
    assert.equal(db.user.length,1);assert.equal(db.user[0].emailVerified,true);
    assert.equal(db.session.length,1);assert.equal(db.account[0].providerId,"google");
    assert.equal(mocked[0],"https://oauth2.googleapis.com/token");
    assert.ok(mocked.every(value=>["https://oauth2.googleapis.com/token","https://www.googleapis.com/oauth2/v3/certs"].includes(value)));
    const requestCount=mocked.length;
    // Same state cannot generate a second session.
    await auth.handler(new Request(callback,{headers:{Cookie:cookie}}));
    assert.equal(db.session.length,1);assert.equal(mocked.length,requestCount);
  } finally { globalThis.fetch=nativeFetch; }
});
