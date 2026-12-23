import { test } from "node:test";
import assert from "node:assert/strict";
import { merchandisingOffers, editInput, publicRows } from "../lib/netlify-merchandising.ts";
import { limit } from "../lib/express-offers.ts";
test("owner publication changes display but never enables checkout or exposes exact stock", () => {
  const baseline = merchandisingOffers();
  const data = editInput.parse({id:"salmon", price:"12,34",stock:"17",version:"0"});
  assert.equal(data.p_price_kg_cents,1234);
  const projected = merchandisingOffers([{product_id:"salmon",price_kg_cents:data.p_price_kg_cents,available:data.p_display_stock>0}]);
  assert.equal(projected.length, baseline.length);
  assert.equal(projected.find(p=>p.id==="salmon").status,"in_stock");
  assert.equal(projected.find(p=>p.id==="salmon").unit,1234);
  assert.equal(projected.find(p=>p.id==="salmon").cents,6170);
  assert.equal(projected.find(p=>p.id==="salmon").stock,0);
  assert.ok(projected.every(p=>limit(p)===0));
  assert.equal(projected.filter(p=>p.status==="out_of_stock").length,11);
  assert.throws(()=>publicRows.parse([{product_id:"salmon",price_kg_cents:1234,available:true,display_stock:17}]));
  assert.throws(()=>editInput.parse({id:"salmon",price:"1.234",stock:"17",version:"0"}));
});

test("owner editor preserves gallery, translations, 12 fixtures, public hides stock", async () => {
  const {editorData,ownerEditorOffers,merchandisingOffers}=await import("../lib/netlify-merchandising.ts");
  const editor=editorData.parse({sku:"RB-101",group:1,kg:5,cold:0,temp:"",status:"in_stock",gallery:[{file:"product-0.jpg",x:10,y:-4,scale:122,fit:false}],translations:{ru:{name:"Синтетический товар",description:"Тест"}}});
  const owner=ownerEditorOffers([{product_id:"salmon",price_kg_cents:1234,display_stock:17,version:2,editor}]);
  assert.equal(owner.rows.length,12);
  assert.equal(owner.versions.salmon,2);
  assert.equal(owner.rows.find(p=>p.id==="salmon").stock,17);
  const pub=merchandisingOffers([{product_id:"salmon",price_kg_cents:1234,available:true,editor}]);
  assert.equal(pub.find(p=>p.id==="salmon").stock,0);
  assert.equal(pub.find(p=>p.id==="salmon").gallery[0].scale,122);
  assert.equal(pub.find(p=>p.id==="salmon").translations.ru.name,"Синтетический товар");
  assert.throws(()=>editorData.parse({...editor,gallery:[{...editor.gallery[0],file:"https://bad.example/x"}]}));
  assert.throws(()=>editorData.parse({...editor,gallery:[{...editor.gallery[0],scale:301}]}));
});

test("test availability follows stock across fresh owner and guest projections; expected and hidden override", async () => {
  const {editorData,ownerEditorOffers,merchandisingOffers}=await import("../lib/netlify-merchandising.ts");
  const {displayStockStatus}=await import("../lib/express-offers.ts");
  let editor=editorData.parse({sku:"RB-101",group:1,kg:5,cold:0,temp:"",status:"out_of_stock",gallery:[{file:"product-0.jpg",x:0,y:0,scale:100,fit:false}],translations:{ru:{name:"Синтетический товар",description:"Тест"}}});
  for (const [stock, version, status] of [[0,1,"out_of_stock"],[17,2,"in_stock"],[0,3,"out_of_stock"]]) {
    const owner=ownerEditorOffers([{product_id:"salmon",price_kg_cents:1234,display_stock:stock,version,editor}]).rows.find(p=>p.id==="salmon");
    const guest=merchandisingOffers([{product_id:"salmon",price_kg_cents:1234,available:stock>0,editor}]).find(p=>p.id==="salmon");
    assert.equal(owner.status,status);assert.equal(owner.stock,stock);
    assert.equal(guest.status,status);assert.equal(guest.stock,0);assert.equal(limit(guest),0);
    editor={...editor,status:displayStockStatus(owner.status,stock>0)};
  }
  for(const status of ["expected","withdrawn"]) {
    editor={...editor,status};
    const owner=ownerEditorOffers([{product_id:"salmon",price_kg_cents:1234,display_stock:17,version:4,editor}]).rows.find(p=>p.id==="salmon");
    const guest=merchandisingOffers([{product_id:"salmon",price_kg_cents:1234,available:true,editor}]).find(p=>p.id==="salmon");
    assert.equal(owner.status,status);
    if(status==="withdrawn")assert.equal(guest,undefined);else assert.equal(guest.status,status);
  }
});
