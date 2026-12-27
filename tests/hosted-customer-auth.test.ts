import test from "node:test";
import assert from "node:assert/strict";
import {hostedCustomerConfig,hostedCustomerRoute,hostedCustomerOrigin,hostedCustomerBodyAllowed,customerAccessPolicy} from "../lib/customer-access-policy";
import {deliverHostedVerification} from "../lib/server/netlify-customer-auth";
const fake={
  HORECA_CUSTOMER_AUTH_BUILD:"1",HORECA_CUSTOMER_AUTH_NETLIFY_ENABLED:"1",URL:hostedCustomerOrigin,SITE_NAME:"royal-baltic-horeca-netlify-test",SITE_ID:"fake",HORECA_CUSTOMER_SITE_ID:"fake",
  HORECA_CUSTOMER_AUTH_ORIGIN:hostedCustomerOrigin,HORECA_CUSTOMER_DATABASE_URL:"postgresql://horeca_customer_auth_app:fixture@ep-fixture.neon.tech/test?sslmode=require",HORECA_CUSTOMER_DB_HOST:"ep-fixture.neon.tech",HORECA_CUSTOMER_DB_NAME:"test",
  HORECA_CUSTOMER_AUTH_SECRET:"this-is-a-synthetic-only-fake-secret-123456789012345",HORECA_STORE_ROOT_EMAIL:"owner@example.test",HORECA_CUSTOMER_FROM:"accounts@royal-baltic.com",HORECA_CUSTOMER_RESEND_KEY:"re_fixture_only",HORECA_CUSTOMER_GOOGLE_CLIENT_ID:"1234567-fixture.apps.googleusercontent.com",HORECA_CUSTOMER_GOOGLE_CLIENT_SECRET:"fixture-not-real-secret"
};
test("isolated Netlify customer configuration requires exact pins and both providers",()=>{
  assert.equal(customerAccessPolicy(fake).mode,"connected");assert.ok(hostedCustomerConfig(fake));
  for (const extra of [{HORECA_CUSTOMER_AUTH_BUILD:"0"},{SITE_ID:"other"},{URL:"https://preview.netlify.app"},{HORECA_CUSTOMER_DB_HOST:"other.neon.tech"},{HORECA_CUSTOMER_RESEND_KEY:""},{HORECA_CUSTOMER_GOOGLE_CLIENT_SECRET:""},{HORECA_CUSTOMER_AUTH_SECRET:"short"},{HORECA_CUSTOMER_DATABASE_URL:"postgres://admin:pw@ep-fixture.neon.tech/test?sslmode=require"}])
    assert.equal(hostedCustomerConfig({...fake,...extra}),null);
});
test("allow only exact hosted paths; commerce and legacy auth fail closed",()=>{
  for(const path of ["/account/access","/account","/api/auth/get-session","/api/auth/callback/google","/api/auth/verify-email"])assert.ok(hostedCustomerRoute(path,"GET",hostedCustomerOrigin,true));
  for(const path of ["/api/auth/sign-up/email","/api/auth/sign-in/email","/api/auth/sign-in/social","/api/auth/sign-out","/api/auth/send-verification-email"])assert.ok(hostedCustomerRoute(path,"POST",hostedCustomerOrigin,true));
  for(const path of ["/checkout","/api/orders","/api/admin/users","/admin/store","/api/auth/update-user","/api/auth/link-social","/api/auth/delete-user","/api/auth/callback/apple"])for(const method of ["GET","POST"])assert.equal(hostedCustomerRoute(path,method,hostedCustomerOrigin,true),false);
  assert.equal(hostedCustomerRoute("/account","GET","https://preview.netlify.app",true),false);
  assert.equal(hostedCustomerRoute("/account","GET",hostedCustomerOrigin,false),false);
});
test("strict request body disallows identity claims and extra scopes",()=>{
  assert.ok(hostedCustomerBodyAllowed("/api/auth/sign-up/email",{email:"buyer@example.test",password:"synthetic",name:"Test Buyer"}));
  assert.equal(hostedCustomerBodyAllowed("/api/auth/sign-up/email",{email:"buyer@example.test",password:"synthetic",name:"Test Buyer",role:"ADMIN"}),false);
  assert.equal(hostedCustomerBodyAllowed("/api/auth/sign-in/social",{provider:"google",scopes:["drive"]}),false);
  assert.equal(hostedCustomerBodyAllowed("/api/auth/sign-in/social",{provider:"google",callbackURL:"/account"}),true);
  assert.equal(hostedCustomerBodyAllowed("/api/auth/sign-out",{}),true);
});
test("Resend verification uses exact fixed endpoint and injected no-network fetch only",async()=>{
 const config=hostedCustomerConfig(fake)!;
 const link=hostedCustomerOrigin+"/api/auth/verify-email?token=fixture&callbackURL=%2Faccount%2Faccess";
 const calls:unknown[]=[];
 await deliverHostedVerification(config,"buyer@example.test",link,async(url,init)=>{calls.push({url,init});return new Response("{}",{status:200});},async()=>{});
 assert.equal(calls.length,1);
 const first=calls[0] as {url:string,init:RequestInit};
 assert.equal(first.url,"https://api.resend.com/emails");assert.ok(String(first.init.body).includes("buyer@example.test"));
 await assert.rejects(deliverHostedVerification(config,"buyer@example.test",link,async()=>{throw new Error("never");},async()=>{throw new Error("limit");}),{message:"limit"});
 assert.equal(calls.length,1);
});
