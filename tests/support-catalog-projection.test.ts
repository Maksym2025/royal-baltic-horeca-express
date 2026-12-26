import test from 'node:test';
import assert from 'node:assert/strict';
import { projectAssistantCards } from '../lib/support/catalog-projection';
import { merchandisingOffers } from '../lib/netlify-merchandising';
import { initial } from '../lib/server/rehearsal-catalog';

test('public fallback catalog has no inherited synthetic pack, MOQ, stock or price; the public SKU is searchable', () => {
  const cards=projectAssistantCards(merchandisingOffers(),null,false);
  assert.ok(cards.length>0);
  for(const c of cards){assert.equal(c.stock,null);assert.equal(c.availability,'unknown');assert.equal(c.priceKg,null);assert.equal(c.grams,null);assert.equal(c.minimum,null);assert.equal(c.sku,merchandisingOffers().find(p=>p.id===c.id)?.sku ?? null);}
});
const row={product_id:'salmon',price_kg_cents:1490,available:true};
test('public row exposes only existing boolean and price; package still unconfirmed',()=>{
  const rows=[row];const c=projectAssistantCards(merchandisingOffers(rows),rows,false).find(c=>c.id==='salmon')!;
  assert.equal(c.availability,'available');assert.equal(c.priceKg,1490);assert.equal(c.stock,null);assert.equal(c.grams,null);assert.equal(c.minimum,null);
});
test('confirmed public editor fields only; stock and hidden card never exposed',()=>{
  const p={...row,available:false,editor:{gallery:[{file:'product-0.jpg',x:0,y:0,scale:100,fit:true}],translations:{ru:{name:'Тест',description:'Не показывать необязательные детали'}},sku:'TEST',group:1,kg:5,cold:0,temp:'0…2 °C',status:'out_of_stock',minimum:2}};
  const c=projectAssistantCards(merchandisingOffers([p]),[p],false).find(c=>c.id==='salmon')!;
  assert.equal(c.names.ru,'Тест');assert.equal(c.grams,5000);assert.equal(c.minimum,2);assert.equal(c.availability,'out');assert.equal(c.stock,null);assert.equal(c.priceKg,1490);
  assert.ok(!('gallery' in c) && !('description' in c));
  const hidden={...p,editor:{...p.editor,status:'withdrawn'}};
  assert.ok(!projectAssistantCards(merchandisingOffers([hidden]),[hidden],false).some(c=>c.id==='salmon'));
  assert.throws(()=>projectAssistantCards(merchandisingOffers(),[{...row,display_stock:123}],false));
});
test('only explicit rehearsal can carry fictional count and pack',()=>{
  const c=projectAssistantCards(initial,null,true).find(c=>c.id==='salmon')!;
  assert.equal(c.stock,12);assert.equal(c.grams,5000);
});
