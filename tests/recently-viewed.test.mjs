import { test } from "node:test";
import assert from "node:assert/strict";
import { addViewedItem, readViewedHistory, selectViewed, startViewedHistory, unfinishedCartQuantity, RECENTLY_VIEWED_LIMIT, RECENTLY_VIEWED_TTL } from "../lib/recently-viewed.ts";
const now = 1_800_000_000_000;
const product = id => ({ id, scope: "express" });
test("view history is off without explicit consent; invalid storage fails closed", () => {
  assert.equal(addViewedItem(null, product("fish"), now), null);
  for (const raw of [null, "invalid", "[]", "{}", JSON.stringify({expires:now+1,items: 5}), JSON.stringify({expires:now+RECENTLY_VIEWED_TTL+1,items:[]})]) assert.equal(readViewedHistory(raw,now),null);
});
test("opted-in history is bounded, deduplicated and never extends expiration", () => {
  let h = startViewedHistory(now);
  for(let i=0;i<8;i++) h=addViewedItem(h,product("fish-"+i),now+1);
  h=addViewedItem(h,product("fish-3"),now+2);
  assert.equal(h.items.length,RECENTLY_VIEWED_LIMIT);
  assert.equal(h.items[0].id,"fish-3");
  assert.equal(h.items.filter(x=>x.id==="fish-3").length,1);
  assert.equal(h.expires,now+RECENTLY_VIEWED_TTL);
  assert.equal(readViewedHistory(JSON.stringify(h),h.expires),null);
  assert.equal(addViewedItem(h,product("fish-4"),h.expires),null);
});
test("identifier-only history joins current public products and rejects removed, current or cart products", () => {
  const h=readViewedHistory(JSON.stringify({expires:now+1000,items:[{...product("fresh"),price:5,name:"old"},product("removed"),product("cart"),product("current"),{scope:"catalog",id:"other"},{scope:"express",id:"../bad"},product("fresh")]}),now);
  assert.equal(h.items.length,5);
  assert.deepEqual(h.items[0],product("fresh"));
  const rows=[{id:"fresh",name:"Current approved name",price:10},{id:"cart"},{id:"current"},{id:"other"}];
  assert.deepEqual(selectViewed(h,"express",rows,["cart","current"]),[rows[0]]);
});
test("account reminder counts only valid positive current cart quantities", () => {
  assert.equal(unfinishedCartQuantity({a:2,b:3,c:0,d:-1,e:1001,f:1.5,g:NaN}),5);
  assert.equal(unfinishedCartQuantity({}),0);
});
