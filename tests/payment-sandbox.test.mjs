import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { allowedPaymentSandboxRequest, paymentSandboxBranchContext, paymentSandboxEnabled, paymentSandboxPath } from "../lib/payment-sandbox-gate.ts";
import { sandboxConfig } from "../lib/server/payment-sandbox/config.ts";
import { checkoutInput, quote } from "../lib/server/payment-sandbox/model.ts";
import { stripeCheckout, stripeScope, verifyStripeEvent } from "../lib/server/payment-sandbox/provider.ts";
import { applyStripeEvent, applyVerifiedBankObservation, bindCheckout, byAttempt, prepareOrder, sandboxCatalog } from "../lib/server/payment-sandbox/repository.ts";
import { boundedBody, sameOrigin } from "../lib/server/payment-sandbox/handlers.ts";
import { testProFormaPdf } from "../lib/server/payment-sandbox/invoice.ts";
import { euroCents, fetchVerifiedRevolutTransaction, revolutSandboxConfig, revolutWebhookTransactionId, validateRevolutObservation } from "../lib/server/payment-sandbox/revolut.ts";

const env = { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "feature/p5-payment-sandbox", HORECA_PAYMENT_SANDBOX: "1",
  HORECA_P5_STRIPE_SECRET_KEY: "sk_test_EXAMPLE",
  HORECA_P5_STRIPE_WEBHOOK_SECRET: "whsec_EXAMPLE",
  HORECA_P5_SESSION_SECRET: "synthetic123".repeat(4),
  HORECA_P5_NEON_BRANCH_HOST: "ep-fixture.region.aws.neon.tech",
  HORECA_P5_DATABASE_URL: "postgresql://horeca_payment_sandbox_app:fixture@ep-fixture.region.aws.neon.tech/horeca_payment_sandbox",
  HORECA_P5_ORIGIN: "https://royal-baltic-horeca-express-fixture.vercel.app",
};
const owner = "a".repeat(64);
const input = (productId = "p5-herring-last", quantity = 1) => ({
  attemptId: randomUUID(), items: [{ productId, quantity }], deliveryId: "warehouse-fixture",
  buyer: { company: "Demo", contactName: "Test buyer", address: "Sandbox Street", email: "purchase@example.test" },
});
const session = (attempt, sid, extra) => ({ id: sid, payment_intent: "pi_LastA", status: "complete", mode: "payment",
  payment_status: "paid", livemode: false, amount_total: 1500, currency: "eur", client_reference_id: attempt,
  metadata: { scope: stripeScope, attempt_id: attempt }, ...extra });
const event = (id, object, type = "checkout.session.completed") => ({
  id: "evt_" + id, type, livemode: false, data: { object },
});

test("strict positive Preview gate, production denial and no implicit test DB fallback", () => {
  assert.equal(paymentSandboxEnabled(env), true);
  assert.equal(paymentSandboxBranchContext({ ...env, HORECA_PAYMENT_SANDBOX: undefined }), true);
  assert.equal(paymentSandboxEnabled({ ...env, HORECA_PAYMENT_SANDBOX: undefined }), false);
  assert.equal(paymentSandboxBranchContext({ ...env, VERCEL_GIT_COMMIT_REF: "main" }), false);
  assert.throws(() => sandboxConfig({ ...env, VERCEL_ENV: "production" }), /DISABLED/);
  assert.throws(() => sandboxConfig({ ...env, VERCEL_GIT_COMMIT_REF: "main" }), /DISABLED/);
  assert.throws(() => sandboxConfig({ ...env, HORECA_P5_STRIPE_SECRET_KEY: "sk_live_EXAMPLE" }), /NOT_CONFIGURED/);
  assert.throws(() => sandboxConfig({ ...env, HORECA_P5_DATABASE_URL: env.HORECA_P5_DATABASE_URL.replace("ep-fixture","ep-other") }), /NOT_CONFIGURED/);
  assert.throws(() => sandboxConfig({ ...env, HORECA_P5_DATABASE_URL: env.HORECA_P5_DATABASE_URL + "?sslmode=disable" }), /NOT_CONFIGURED/);
  assert.equal(paymentSandboxPath("/api/payment-sandbox/refund"), true);
  assert.equal(allowedPaymentSandboxRequest("/api/payment-sandbox/refund", "POST"), false);
  assert.equal(allowedPaymentSandboxRequest("/api/payment-sandbox/webhook", "POST"), true);
  assert.equal(allowedPaymentSandboxRequest("/api/orders", "POST"), false);
});
test("checkout input rejects client totals, buyer real email, duplicate SKU and invalid stock", () => {
  const x = input();
  assert.ok(!checkoutInput.safeParse({ ...x, totalAmount: 1 }).success);
  assert.ok(!checkoutInput.safeParse({ ...x, buyer: { ...x.buyer, email: "foo@real.com" } }).success);
  assert.ok(!checkoutInput.safeParse({ ...x, items: [x.items[0],x.items[0]] }).success);
  const items = [{ id: x.items[0].productId, stock: 5, minBoxes: 2, unitAmount: 500 }];
  const delivery={ id:"fixture", amount: 125 };
  assert.throws(() => quote(x, items, delivery), /MINIMUM_BOXES/);
  assert.throws(() => quote(input(x.items[0].productId, 6), items, delivery), /OUT_OF_STOCK/);
  assert.equal(quote(input(x.items[0].productId, 2), items, delivery).totalAmount, 1125);
});
test("raw body HMAC, timestamp, duplicate versions and live event are validated", () => {
  const now=Date.now(), ts=Math.floor(now/1000);
  const raw = Buffer.from(JSON.stringify(event("Fixture", {})));
  const sign = b => createHmac("sha256", env.HORECA_P5_STRIPE_WEBHOOK_SECRET).update(ts+".").update(b).digest("hex");
  const sig = "t="+ts+",v1="+"a".repeat(64)+",v1="+sign(raw);
  assert.equal(verifyStripeEvent(raw, sig, env.HORECA_P5_STRIPE_WEBHOOK_SECRET, now).id,"evt_Fixture");
  assert.throws(() => verifyStripeEvent(raw, sig, env.HORECA_P5_STRIPE_WEBHOOK_SECRET, now+301000), /INVALID_STRIPE_SIGNATURE/);
  assert.throws(() => verifyStripeEvent(Buffer.concat([raw,Buffer.from(" ")]), sig, env.HORECA_P5_STRIPE_WEBHOOK_SECRET, now), /INVALID_STRIPE_SIGNATURE/);
  const real = Buffer.from(JSON.stringify({ ...event("Live",{}), livemode: true }));
  assert.throws(() => verifyStripeEvent(real, "t="+ts+",v1="+sign(real), env.HORECA_P5_STRIPE_WEBHOOK_SECRET, now), /INVALID_STRIPE_EVENT/);
});
test("Checkout request has server amounts and only synthetic identifiers, response is test-only", async () => {
  const order={ attemptId: randomUUID(),totalAmount:5300, lines:[{title:"Sandbox",quantity:2,unitAmount:2400}],
    delivery:{label:"Sandbox delivery",amount:500}, buyer: input().buyer };
  const expected = session(order.attemptId,"cs_test_Demo", { url:"https://checkout.stripe.com/c/pay/cs_test_Demo#sandbox", amount_total:5300 });
  const result = await stripeCheckout(order,sandboxConfig(env), async (url, opts) => {
    assert.equal(url, "https://api.stripe.com/v1/checkout/sessions");
    assert.equal(opts.headers["Idempotency-Key"], "horeca-p5-" + order.attemptId);
    assert.equal(opts.body.get("line_items[0][price_data][unit_amount]"), "2400");
    assert.equal(opts.body.get("line_items[1][price_data][unit_amount]"), "500");
    assert.equal(opts.body.has("customer_email"), false);
    assert.equal(opts.body.toString().includes("purchase"), false);
    return Response.json(expected);
  });
  assert.equal(result.session,"cs_test_Demo");
  await assert.rejects(() => stripeCheckout(order,sandboxConfig(env), async () => Response.json({
    ...expected, livemode: true,
  })), /STRIPE_CHECKOUT_MISMATCH/);
});
test("request origin and streaming data size fail closed", async () => {
  assert.throws(() => sameOrigin(new Request(env.HORECA_P5_ORIGIN),env.HORECA_P5_ORIGIN), /ORIGIN_DENIED/);
  assert.doesNotThrow(() => sameOrigin(new Request(env.HORECA_P5_ORIGIN,{headers:{origin:env.HORECA_P5_ORIGIN}}),env.HORECA_P5_ORIGIN));
  const req = new Request(env.HORECA_P5_ORIGIN,{method:"POST",body:"x".repeat(1024)});
  await assert.rejects(() => boundedBody(req, 32), /BODY_TOO_LARGE/);
});

const moduleUrl = process.env.HORECA_P5_PGLITE_MODULE;
test("isolated PostgreSQL: idempotency, exact amounts, final item and refund accounting", { skip: !moduleUrl }, async () => {
  const { PGlite } = await import(moduleUrl);
  const directory = await mkdtemp(join(tmpdir(),"horeca-p5-pg."));
  let db;
  try {
    const bootstrap = new PGlite(directory);
    await bootstrap.exec("create database horeca_payment_sandbox");
    await bootstrap.close();
    db = new PGlite({ dataDir: directory, database: "horeca_payment_sandbox" });
    await db.exec("create role horeca_payment_sandbox_app login");
    await db.exec(await readFile(new URL("../sandbox-migrations/0001_horeca_payment_sandbox.sql",import.meta.url),"utf8"));
    await db.exec(await readFile(new URL("../sandbox-migrations/0002_horeca_sepa_sandbox.sql",import.meta.url),"utf8"));
    await db.exec("set role horeca_payment_sandbox_app");
    const a=input(), b=input(), c=input("p5-zander", 2);
    const orderA = await db.transaction(tx=>prepareOrder(tx,a,owner));
    const orderB = await db.transaction(tx=>prepareOrder(tx,b,owner));
    const orderC = await db.transaction(tx=>prepareOrder(tx,c,owner));
    await db.transaction(async tx => {
      await bindCheckout(tx,orderA,{session:"cs_test_A",url:"https://checkout.stripe.com/c/pay/cs_test_A"});
      await bindCheckout(tx,orderB,{session:"cs_test_B",url:"https://checkout.stripe.com/c/pay/cs_test_B"});
      await bindCheckout(tx,orderC,{session:"cs_test_C",url:"https://checkout.stripe.com/c/pay/cs_test_C"});
      assert.equal((await byAttempt(tx,a.attemptId,owner)).status,"pending");
      assert.equal(await byAttempt(tx,a.attemptId,"b".repeat(64)),undefined);
    });
    await assert.rejects(() => db.transaction(tx=>prepareOrder(tx,{...a,items:[{...a.items[0],quantity:2}]},owner)),/ATTEMPT_CONFLICT/);
    await assert.rejects(() => db.transaction(tx=>applyStripeEvent(tx,event("BadAmount",session(a.attemptId,"cs_test_A",{amount_total:1})))), /STRIPE_SESSION_MISMATCH/);
    await db.transaction(tx=>applyStripeEvent(tx,event("Decline",{...session(c.attemptId,"cs_test_C"),id:"pi_DeclineC",amount:4800},"payment_intent.payment_failed")));
    assert.equal((await byAttempt(db,c.attemptId,owner)).status,"pending");
    await db.transaction(tx=>applyStripeEvent(tx,event("Expired",session(c.attemptId,"cs_test_C",{ status:"expired",payment_status:"unpaid",amount_total:4800 }),"checkout.session.expired")));
    assert.equal((await byAttempt(db,c.attemptId,owner)).status,"expired");
    const observeRefund=(id, refundId, pay, amount, status, created)=>({
      ...event(id, {id:refundId, object:"refund", payment_intent:pay, amount, currency:"eur", status}, "refund.updated"),
      created,
    });
    const partialHistory=observeRefund("PartialHistory","re_Partial","pi_LastA",400,"succeeded",1750000002);
    // Refund history can precede the payment in signed, unordered Stripe delivery.
    await db.transaction(tx=>applyStripeEvent(tx,partialHistory));
    assert.equal((await byAttempt(db,a.attemptId,owner)).refundedAmount,0);
    const paidA=event("PaidA",session(a.attemptId,"cs_test_A"));
    const paidB=event("PaidB",session(b.attemptId,"cs_test_B",{payment_intent:"pi_LastB"}));
    await Promise.all([db.transaction(tx=>applyStripeEvent(tx,paidA)), db.transaction(tx=>applyStripeEvent(tx,paidB))]);
    await db.transaction(tx=>applyStripeEvent(tx,paidA));
    await db.transaction(tx=>applyStripeEvent(tx,event("PaidAgain",paidA.data.object)));
    const [ra,rb]=await Promise.all([byAttempt(db,a.attemptId,owner),byAttempt(db,b.attemptId,owner)]);
    assert.deepEqual([ra.status,rb.status].sort(),["paid","stock_unavailable"]);
    assert.equal([ra,rb].filter(o=>o.reserved).length,1);
    assert.equal((await sandboxCatalog(db)).products.find(x=>x.id==="p5-herring-last").stock,0);
    const winner=ra.reserved?ra:rb;
    const refund = (amount,id)=>event(id,{ id:"ch_Refund", amount:1500, amount_refunded:amount,currency:"eur",
      livemode:false,payment_intent:winner.stripePayment,metadata:{scope:stripeScope,attempt_id:winner.attemptId}},"charge.refunded");
    await db.transaction(tx=>applyStripeEvent(tx,refund(400,"Partial")));
    assert.equal((await byAttempt(db,winner.attemptId,owner)).status,"partially_refunded");
    assert.equal((await sandboxCatalog(db)).products.find(x=>x.id==="p5-herring-last").stock,0);
    await db.transaction(tx=>applyStripeEvent(tx,refund(1500,"Full")));
    await db.transaction(tx=>applyStripeEvent(tx,refund(300,"Earlier")));
    await db.transaction(tx=>applyStripeEvent(tx,refund(1500,"Full")));
    const final=await byAttempt(db,winner.attemptId,owner);
    assert.deepEqual([final.status,final.refundedAmount,final.reserved],["refunded",1500,false]);
    assert.equal((await sandboxCatalog(db)).products.find(x=>x.id==="p5-herring-last").stock,1);
    await db.transaction(tx=>applyStripeEvent(tx,observeRefund("Pending","re_Partial","pi_LastA",400,"pending",1750000001)));
    await db.transaction(tx=>applyStripeEvent(tx,partialHistory));
    await db.transaction(tx=>applyStripeEvent(tx,observeRefund("FullHistory","re_Remaining","pi_LastA",1100,"succeeded",1750000003)));
    const refundHistory=await db.query("select distinct on(provider_refund_id) provider_refund_id,r.status from horeca_payment_sandbox.refund_events r join horeca_payment_sandbox.orders o using(stripe_payment) where o.attempt_id=$1 order by provider_refund_id,stripe_event_at desc",[a.attemptId]);
    assert.deepEqual(refundHistory.rows,[{provider_refund_id:"re_Partial",status:"succeeded"},{provider_refund_id:"re_Remaining",status:"succeeded"}]);
    assert.equal((await db.query("select count(*)::int count from horeca_payment_sandbox.refund_events")).rows[0].count,3);
    const finance=await db.query("select kind,count(*)::int count,sum(amount)::int sum from horeca_payment_sandbox.financial_entries group by kind order by kind");
    assert.deepEqual(finance.rows,[{kind:"payment",count:2,sum:3000},{kind:"refund",count:2,sum:1500}]);

    // A cumulative refund carries the actual accounting transition. It can
    // arrive before the matching completion binds the Stripe payment ID.
    const reordered = input("p5-zander", 2);
    const reorderedOrder = await db.transaction(tx=>prepareOrder(tx,reordered,owner));
    await db.transaction(tx=>bindCheckout(tx,reorderedOrder,{session:"cs_test_Reordered",url:"https://checkout.stripe.com/c/pay/cs_test_Reordered"}));
    const reorderedPayment = "pi_Reordered";
    const reorderedRefund = event("RefundBeforePayment",{
      id:"ch_Reordered", amount:4800, amount_refunded:4800, currency:"eur",
      livemode:false, payment_intent:reorderedPayment, metadata:{scope:stripeScope,attempt_id:reordered.attemptId},
    },"charge.refunded");
    const reorderedCompletion = event("CompleteAfterRefund",session(reordered.attemptId,"cs_test_Reordered",{
      amount_total:4800, payment_intent:reorderedPayment,
    }));
    const reorderedSnapshot = async () => {
      const o = await byAttempt(db,reordered.attemptId,owner);
      const stock = (await sandboxCatalog(db)).products.find(x=>x.id==="p5-zander").stock;
      const ledger = await db.query("select kind, amount from horeca_payment_sandbox.financial_entries where attempt_id=$1 order by kind",[reordered.attemptId]);
      return [o.status, o.refundedAmount, o.reserved, stock, ledger.rows];
    };
    await assert.rejects(() => db.transaction(tx=>applyStripeEvent(tx,reorderedRefund)),{status:503,code:"STRIPE_PAYMENT_NOT_READY"});
    assert.deepEqual(await reorderedSnapshot(),["pending",0,false,4,[]]);
    await db.transaction(tx=>applyStripeEvent(tx,reorderedCompletion));
    assert.deepEqual(await reorderedSnapshot(),["paid",0,true,2,[{kind:"payment",amount:4800}]]);
    for (let delivery=0;delivery<2;delivery++) {
      await db.transaction(tx=>applyStripeEvent(tx,reorderedRefund));
      assert.deepEqual(await reorderedSnapshot(),["refunded",4800,false,4,[
        {kind:"payment",amount:4800},{kind:"refund",amount:4800},
      ]]);
    }

    const bank = {...input("p5-zander",2), paymentMethod:"sepa_invoice"};
    const bankOrder = await db.transaction(tx=>prepareOrder(tx,bank,owner));
    const retry = await db.transaction(tx=>prepareOrder(tx,bank,owner));
    await assert.rejects(() => db.transaction(tx=>prepareOrder(tx,{...bank,paymentMethod:"stripe_card"},owner)),/ATTEMPT_CONFLICT/);
    assert.deepEqual([bankOrder.status, bankOrder.totalAmount, bankOrder.reserved],["awaiting_bank_transfer",4800,false]);
    assert.match(bankOrder.invoiceReference,/^RB-P5-[A-F0-9]{32}$/);
    assert.equal(retry.invoiceReference,bankOrder.invoiceReference);
    assert.equal((await sandboxCatalog(db)).products.find(x=>x.id==="p5-zander").stock,4);
    const pdf = Buffer.from(testProFormaPdf(bankOrder)).toString("ascii");
    assert.ok(pdf.startsWith("%PDF-1.4"));
    assert.ok(pdf.includes("TEST - PRO FORMA - NE PAS PAYER"));
    assert.ok(pdf.includes(bankOrder.invoiceReference));
    assert.ok(pdf.includes("48.00 EUR"));
    assert.ok(!pdf.includes(bank.buyer.email));
    const xref = Number(/startxref\n(\d+)/.exec(pdf)[1]);
    assert.equal(pdf.slice(xref,xref+4),"xref");
    const accountId=randomUUID();
    const credit=(amount, reference=bankOrder.invoiceReference)=>({
      state:"credited", transactionId:randomUUID(), legId:randomUUID(), accountId, reference, amount,
    });
    const realize = observation=>db.transaction(tx=>applyVerifiedBankObservation(tx,observation));
    const part=credit(2000), rest=credit(2800), extra=credit(100);
    await realize(credit(500,"RB-P5-"+"A".repeat(32)));
    await realize(part);
    await realize(part);
    assert.deepEqual([(await byAttempt(db,bank.attemptId,owner)).status,(await byAttempt(db,bank.attemptId,owner)).receivedAmount],["partially_paid",2000]);
    assert.equal((await sandboxCatalog(db)).products.find(x=>x.id==="p5-zander").stock,4);
    await realize(rest);
    const paidBank=await byAttempt(db,bank.attemptId,owner);
    assert.deepEqual([paidBank.status,paidBank.receivedAmount,paidBank.reserved],["paid",4800,true]);
    assert.equal((await sandboxCatalog(db)).products.find(x=>x.id==="p5-zander").stock,2);
    assert.equal(Buffer.from(testProFormaPdf(paidBank)).toString("ascii"),pdf);
    await realize(extra);
    const over=await byAttempt(db,bank.attemptId,owner);
    assert.deepEqual([over.status,over.receivedAmount,over.reserved],["bank_reconciliation",4900,true]);
    await realize({state:"reverted",transactionId:rest.transactionId});
    await realize(rest); // Late completion cannot re-credit a reverted transaction.
    const reversed=await byAttempt(db,bank.attemptId,owner);
    assert.deepEqual([reversed.status,reversed.receivedAmount,reversed.reserved],["bank_reconciliation",2100,true]);

    const b2={...input("p5-zander",2),paymentMethod:"sepa_invoice"};
    const bo2=await db.transaction(tx=>prepareOrder(tx,b2,owner));
    const reversedFirst=credit(4800,bo2.invoiceReference);
    await realize({state:"reverted",transactionId:reversedFirst.transactionId});
    await realize(reversedFirst);
    assert.equal((await byAttempt(db,b2.attemptId,owner)).receivedAmount,0);
    await realize(credit(4900,bo2.invoiceReference));
    const overFirst=await byAttempt(db,b2.attemptId,owner);
    assert.deepEqual([overFirst.status,overFirst.receivedAmount,overFirst.reserved],["bank_reconciliation",4900,false]);
    assert.equal((await sandboxCatalog(db)).products.find(x=>x.id==="p5-zander").stock,2);
    assert.equal((await db.query("select count(*)::int count from horeca_payment_sandbox.bank_credits")).rows[0].count,4);
  } finally { if (db) await db.close(); await rm(directory,{ recursive:true, force:true }); }
});

test("authoritative Revolut Sandbox read rejects external account, stale signature, wrong reference or currency", async () => {
  const accountId = randomUUID(), txId = randomUUID(), legId = randomUUID();
  const config = revolutSandboxConfig({...env,HORECA_P5_REVOLUT_SANDBOX:"1",
    HORECA_P5_REVOLUT_SANDBOX_TOKEN:"sk_rev_sandbox_"+"x".repeat(32),
    HORECA_P5_REVOLUT_SIGNING_SECRET:"synthetic-signing-secret",HORECA_P5_REVOLUT_RECEIVING_ACCOUNT:accountId});
  assert.throws(()=>revolutSandboxConfig(env),/DISABLED/);
  const ts=String(Date.now()), event=Buffer.from(JSON.stringify({event:"TransactionStateChanged",data:{
    id:txId,new_state:"completed",reference:"untrusted and ignored",amount:80000,
  }}));
  const signature="v1="+createHmac("sha256",config.secret).update("v1."+ts+".").update(event).digest("hex");
  assert.equal(revolutWebhookTransactionId(event,ts,signature,config.secret),txId);
  assert.throws(()=>revolutWebhookTransactionId(event,ts,signature,config.secret,Number(ts)+301000),/SIGNATURE/);
  assert.throws(()=>revolutWebhookTransactionId(Buffer.concat([event, Buffer.from(" ")]),ts,signature,config.secret),/SIGNATURE/);
  const valid={id:txId,type:"transfer",state:"completed",completed_at:"2026-12-11T00:00:00Z",
    reference:"RB-P5-"+"A".repeat(32),legs:[{leg_id:legId,account_id:accountId,currency:"EUR",amount:"12.30",fee:0}]};
  const verified=await fetchVerifiedRevolutTransaction(txId,config,async (url, opts)=>{
    assert.equal(url,"https://sandbox-b2b.revolut.com/api/1.0/transaction/"+txId);
    assert.equal(opts.method,"GET");
    assert.equal(opts.redirect,"error");
    return Response.json(valid);
  });
  assert.deepEqual(verified,{state:"credited",transactionId:txId,legId,accountId,reference:valid.reference,amount:1230});
  assert.equal(validateRevolutObservation({...valid,state:"pending"},txId,accountId),null);
  assert.equal(validateRevolutObservation({...valid,reference:valid.reference.toLowerCase()},txId,accountId),null);
  assert.equal(validateRevolutObservation({...valid,legs:[{...valid.legs[0],currency:"USD"}]},txId,accountId),null);
  assert.equal(validateRevolutObservation({...valid,legs:[{...valid.legs[0],account_id:randomUUID()}]},txId,accountId),null);
  assert.equal(validateRevolutObservation({...valid,legs:[{...valid.legs[0],amount:-12.3}]},txId,accountId),null);
  assert.equal(validateRevolutObservation({...valid,legs:[{...valid.legs[0],fee:0.01}]},txId,accountId),null);
  assert.deepEqual(validateRevolutObservation({...valid,state:"reverted"},txId,accountId),{state:"reverted",transactionId:txId});
  assert.equal(euroCents("12.301"),null);
  assert.equal(euroCents("0.30"),30);
  assert.equal(euroCents(2.5),250);
  const sepa={...input(),paymentMethod:"sepa_invoice",buyer:{...input().buyer,country:"DE",vatNumber:"TEST-DE-12345"}};
  assert.ok(checkoutInput.safeParse(sepa).success);
  assert.ok(!checkoutInput.safeParse({...sepa,buyer:{...sepa.buyer,vatNumber:"FR123456789"}}).success);
});
