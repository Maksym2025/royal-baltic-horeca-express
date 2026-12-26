import test from 'node:test';
import assert from 'node:assert/strict';
import { assessRequest, evaluateLine, quantityInBoxes, priceBox, matchCards } from '../lib/support/catalog-assistant.ts';
import { assistantCopy } from '../lib/support/catalog-copy.ts';
const card = {id:'synthetic-fish',names:{fr:'Poisson fictif',en:'Fictional fish',de:'Fiktiver Fisch',ru:'Тестовая рыба',ar:'سمك افتراضي'},sku:'TEST',group:1,grams:5000,minimum:2,priceKg:1490,availability:'available',stock:12};
const r = (amount, units='boxes', id=card.id) => ({id, amount, units});
const catalog = (rehearsal, cards=[card]) => ({cards, asOf:'2026-12-25T00:00:00.000Z', rehearsal});
test('whole carton and exact kilograms: never silently round', () => {
  assert.equal(quantityInBoxes('15','kg',5000),3);
  assert.equal(quantityInBoxes('1,5','kg',750),2);
  for(const amount of ['2.5','2e1','-1','0','Infinity','1001','<script>']) assert.equal(quantityInBoxes(amount,'boxes',5000),null);
  assert.equal(quantityInBoxes('14.9','kg',5000),null);
  assert.equal(quantityInBoxes('10','kg',null),null);
});
test('integer EUR cents and target threshold', () => {
  assert.equal(priceBox(card),7450);
  const two=assessRequest(catalog(true),[r('2')]);
  assert.equal(two.total,14900);assert.equal(two.minimumMet,false);
  const three=assessRequest(catalog(true),[r('15','kg')]);
  assert.equal(three.total,22350);assert.equal(three.minimumMet,true);
  assert.equal(three.lines[0].grossWeight,15000);
});
test('multi-product comparison sums exact cents; duplicate/unknown rejected', () => {
  const second={...card,id:'synthetic-2',priceKg:1000,minimum:1};
  const cat=catalog(true,[card,second]);
  assert.equal(assessRequest(cat,[r('2'),r('1','boxes',second.id)]).total,19900);
  assert.equal(assessRequest(cat,[r('2'),r('2')]),null);
  assert.equal(assessRequest(cat,[r('2','boxes','unknown')]),null);
});
test('under-minimum, zero, expected and excessive stock forbid even a calculable draft', () => {
  assert.ok(evaluateLine(card,r('1'),true).issues.includes('minimum'));
  assert.ok(evaluateLine(card,r('13'),true).issues.includes('stock'));
  for(const [p,issue] of [[card,'minimum'],[{...card,availability:'out',stock:0},'out'],[{...card,availability:'expected',stock:0},'expected']]){
    const result=assessRequest(catalog(true,[p]),[r('1')]);
    assert.ok(result.lines[0].issues.includes(issue));assert.equal(result.copyAllowed,false);
  }
  assert.equal(assessRequest(catalog(true),[r('13')]).copyAllowed,false);
});
test('public stock never confirmed even if boolean available or stale positive number', () => {
  const available=evaluateLine({...card,stock:999},r('13'),false);
  assert.ok(available.issues.includes('confirmStock'));
  assert.ok(!available.issues.includes('stock'));
  assert.ok(evaluateLine({...card,availability:'unknown',stock:null},r('3'),false).issues.includes('confirmStock'));
  assert.equal(assessRequest(catalog(false,[{...card,availability:'out'}]),[r('3')]).copyAllowed,false);
});
test('unknown pack or price does not fabricate commercial amounts', () => {
  const p={...card,grams:null,minimum:null,priceKg:null,stock:null};const x=assessRequest(catalog(false,[p]),[r('3')]);
  assert.equal(x.total,null); assert.equal(x.copyAllowed,false);
  assert.ok(x.lines[0].issues.includes('pack')); assert.ok(x.lines[0].issues.includes('price'));
  const y=assessRequest(catalog(false,[{...card,priceKg:null}]),[r('3')]);
  assert.equal(y.total,null); assert.equal(y.minimumMet,null); assert.equal(y.copyAllowed,true);
});
test('localized search, known SKU and category; no invented matches', () => {
  for(const locale of ['fr','en','de','ru','ar']) {
    assert.equal(matchCards([card],locale,card.names[locale],1)[0].id,card.id);
    const c=assistantCopy(locale);assert.ok(Object.values(c).every(s=>s && s.trim())); assert.equal(Object.keys(c).length,Object.keys(assistantCopy('en')).length);
  }
  assert.equal(matchCards([card],'ru','not-a-product',0).length,0);
  assert.equal(matchCards([card],'ru','test',2).length,0);
  assert.equal(matchCards([card],'ru','test',0).length,1);
});
