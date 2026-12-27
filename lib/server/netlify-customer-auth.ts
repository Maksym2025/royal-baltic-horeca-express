import { betterAuth, APIError } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { and, eq } from 'drizzle-orm';
import { createHmac } from 'node:crypto';
import { user, session, account, verification } from '@/db/schema';
import { hostedCustomerConfig, hostedCustomerRoute, hostedCustomerBodyAllowed, candidateAuthRequestAllowed, candidateCustomerCreateAllowed, isCustomerEmail } from '@/lib/customer-access-policy';
import { verificationMessage } from './customer-verification-mail';

type Config = NonNullable<ReturnType<typeof hostedCustomerConfig>>;
const marker = 'horeca_customer_auth_v1';
const schema = {user,session,account,verification};
export const customerAuthScope = marker;

function databaseFor(config: Config) {
  const sql = neon(config.databaseUrl);
  return {sql,db:drizzle(sql,{schema})};
}

async function scope(config: Config) {
  const {sql} = databaseFor(config);
  const rows = await sql`select current_database() = ${config.dbName} and current_user = 'horeca_customer_auth_app' as ok
    from customer_auth.horeca_login_marker where scope = ${marker}`;
  if(rows.length!==1 || rows[0].ok !== true) throw new Error('CUSTOMER_DATABASE_SCOPE');
}
async function allowCounter(config: Config, key: string, seconds: number, max: number) {
  const {sql} = databaseFor(config);
  const bucket = Math.floor(Date.now()/1000/seconds);
  const hashed = createHmac('sha256',config.secret).update(key).digest('hex');
  const rows = await sql`insert into customer_auth.horeca_login_rate (bucket,key,count,expires_at)
    values (${bucket},${hashed},1,now()+(${seconds*2} * interval '1 second'))
    on conflict (bucket,key) do update set count=customer_auth.horeca_login_rate.count+1
    where customer_auth.horeca_login_rate.count < ${max} returning count`;
  return rows.length === 1;
}

// Do not trust a caller-supplied forwarded IP. Shared atomic global and
// per-address limits apply even across Netlify instances. Limit actual sends
// independently of authentication requests; no provider-side blast or retries.
async function reserveMail(config:Config, recipient:string) {
  if(!await allowCounter(config,'mail-recipient:'+recipient.toLowerCase(),3600,3) ||
    !await allowCounter(config,'mail-global',86400,60)) throw new Error('MAIL_LIMIT');
}

export async function deliverHostedVerification(config:Config, recipient:string, url:string, fetcher=fetch, reserve=reserveMail) {
  const message=verificationMessage(config.origin,config.from,recipient,url);
  await reserve(config,recipient);
  try {
    const response=await fetcher('https://api.resend.com/emails',{
      method:'POST', headers:{Authorization:'Bearer '+config.mailKey,'Content-Type':'application/json',
        'Idempotency-Key':createHmac('sha256',config.secret).update(recipient+'\n'+url).digest('hex')},
      body:JSON.stringify({from:message.from,to:[message.to],subject:message.subject,text:message.text}),
      signal:AbortSignal.timeout(8000),redirect:'error',cache:'no-store'
    });
    if(!response.ok) throw new Error('DELIVERY_FAILED');
  } catch { throw new Error('VERIFICATION_DELIVERY_UNAVAILABLE'); }
}

export function createHostedAuth(config:Config, db=databaseFor(config).db, send=deliverHostedVerification) {
  return betterAuth({
    database:drizzleAdapter(db,{provider:'pg',schema}),
    secret:config.secret,
    baseURL:config.origin,
    trustedOrigins:[config.origin],
    advanced:{cookiePrefix:'rb-horeca-customer',useSecureCookies:true},
    account:{accountLinking:{enabled:false},encryptOAuthTokens:true},
    emailAndPassword:{enabled:true,requireEmailVerification:true,minPasswordLength:8,maxPasswordLength:128},
    emailVerification:{sendOnSignUp:true,sendOnSignIn:false,autoSignInAfterVerification:false,expiresIn:3600,
      sendVerificationEmail:async ({user,url})=>{
        // A missed first mail must not expose whether this address has an account.
        // Retrying is available via the identically worded, rate-limited resend path.
        try { await send(config,user.email,url); } catch { console.warn("CUSTOMER_VERIFICATION_DELIVERY_UNAVAILABLE"); }
      }},
    socialProviders:{google:{clientId:config.googleId,clientSecret:config.googleSecret,requireEmailVerification:true}},
    rateLimit:{enabled:true,window:60,max:30,customRules:{'/sign-up/email':{window:60,max:3},'/sign-in/email':{window:60,max:10},'/send-verification-email':{window:60,max:3},'/sign-in/social':{window:60,max:8}}},
    telemetry:{enabled:false},
    logger:{disabled:true},
    databaseHooks:{
      user:{create:{before:async(data)=>{
        if(!candidateCustomerCreateAllowed(data.email,(data as {role?:unknown}).role,config.rootEmail)) throw new APIError('FORBIDDEN',{message:'Identity unavailable.'});
        return {data};
      }}},
      session:{create:{before:async(data)=>{
        const [customer]=await db.select({id:user.id,email:user.email}).from(user)
          .where(and(eq(user.id,data.userId),eq(user.role,'CUSTOMER'),eq(user.emailVerified,true))).limit(1);
        if(!customer || !candidateCustomerCreateAllowed(customer.email,'CUSTOMER',config.rootEmail))
          throw new APIError('FORBIDDEN',{message:'Identity unavailable.'});
        return {data};
      }}},
    },
  });
}
let auth: ReturnType<typeof createHostedAuth> | undefined;
function authFor(config:Config) { return auth ??= createHostedAuth(config); }
function hasCustomerSession(headers:Headers) { return /(?:^|;\s*)__Secure-rb-horeca-customer\.session_token=/.test(headers.get('cookie') ?? ''); }
function denied(status=503){return Response.json({error:status===429?'TRY_LATER':'CUSTOMER_AUTH_UNAVAILABLE'},{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});}
async function boundedJSON(request:Request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw new Error('INVALID_BODY');
  const reader=request.clone().body?.getReader();
  if(!reader) throw new Error('INVALID_BODY');
  const d=new TextDecoder();let size=0,raw='';
  try { for(;;){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>32000){void reader.cancel().catch(()=>{});throw new Error('INVALID_BODY');}raw+=d.decode(x.value,{stream:true});} }
  finally {reader.releaseLock();}
  return JSON.parse(raw+d.decode());
}
export async function hostedAuthResponse(request:Request) {
  const config=hostedCustomerConfig();
  const url=new URL(request.url);
  if(!config || !hostedCustomerRoute(url.pathname,request.method,url.origin) || !url.pathname.startsWith('/api/auth/')) return denied();
  let body: Record<string,unknown>={};
  if(request.method==='POST') { try{body=request.body?await boundedJSON(request):{};}catch{return denied(403);} if(!hostedCustomerBodyAllowed(url.pathname,body))return denied(403); }
  if(!candidateAuthRequestAllowed(request.method,request.url,request.headers.get('origin'),body,config.origin)) return denied(403);
  if(url.pathname==='/api/auth/get-session' && !hasCustomerSession(request.headers)) return Response.json(null,{headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
  try {
    await scope(config);
    if(request.method==='POST'){
      const email=typeof body.email==='string' && isCustomerEmail(body.email)?body.email.toLowerCase():null;
      if(email && !candidateCustomerCreateAllowed(email,'CUSTOMER',config.rootEmail)) return denied(403);
      if(!await allowCounter(config,'endpoint:'+url.pathname,60,30) ||
        (email && !await allowCounter(config,'endpoint:'+url.pathname+':'+email,300,10))) return denied(429);
    }
    const result=await authFor(config).handler(request);
    const headers=new Headers(result.headers);
    headers.set('Cache-Control','private, no-store'); headers.set('Referrer-Policy','no-referrer');
    return new Response(result.body,{status:result.status,headers});
  } catch {return denied();}
}

export async function currentHostedCustomer(headers:Headers) {
  const config=hostedCustomerConfig(); if(!config || !hasCustomerSession(headers))return null;
  try {
    await scope(config); const active=await authFor(config).api.getSession({headers});
    if(!active?.user.id)return null;
    const {db}=databaseFor(config);
    const [buyer]=await db.select({name:user.name,email:user.email}).from(user)
      .where(and(eq(user.id,active.user.id),eq(user.role,'CUSTOMER'),eq(user.emailVerified,true))).limit(1);
    return buyer && candidateCustomerCreateAllowed(buyer.email,'CUSTOMER',config.rootEmail)?buyer:null;
  } catch {return null;}
}
