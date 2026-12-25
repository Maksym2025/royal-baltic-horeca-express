import test from 'node:test';
import assert from 'node:assert/strict';
import { isFictionalEmail, validDemoText, socialChannels } from '../lib/contact-footer.ts';
import { footerCopy } from '../lib/i18n/contact-footer.ts';

test('demo forms accept reserved fictional domains only', () => {
  for (const x of ['demo@example.com','test@example.org','test@fake.example','test@demo.invalid','HELLO@EXAMPLE.NET']) assert.equal(isFictionalEmail(x),true,x);
  for (const x of ['','test@real-company.com','test@example.com.real.test','test-example.com','test@notexample.com','test@localhost','test@example.com\r\nBcc: other@domain.com']) assert.equal(isFictionalEmail(x),false,x);
});
test('bounded nonblank local contact inputs', () => {
  assert.equal(validDemoText('Demo User','Fictional test message'),true);
  for (const [name,message] of [['  ','hello'],['A','test message'],['x'.repeat(101),'hello'],['Demo','  '],['Demo','x'.repeat(1201)]]) assert.equal(validDemoText(name,message),false);
});
test('exact public social URLs from existing official storefront, with no arbitrary destinations', () => {
  assert.deepEqual(socialChannels.map(x=>x.href),['https://www.instagram.com/royalbaltic.eu','https://t.me/royalbalticfish','https://www.facebook.com/royalbaltic.eu','https://youtube.com/@Royal-Baltic','https://wa.me/37255570029']);
});
test('all newly visible fields, statuses and actions translated to five locales', () => {
  const keys=Object.keys(footerCopy('fr')).sort();
  for (const locale of ['fr','en','de','ru','ar']) {
    const c=footerCopy(locale);assert.deepEqual(Object.keys(c).sort(),keys);assert.ok(Object.values(c).every(x=>x?.trim()));
  }
  assert.match(footerCopy('ru').contactOk,/не отправлено/);assert.match(footerCopy('en').subscribeOk,/No subscription created/);
});
