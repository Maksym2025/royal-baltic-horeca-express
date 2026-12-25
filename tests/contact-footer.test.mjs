import test from 'node:test';
import assert from 'node:assert/strict';
import { isContactEmail, validContactText, salesMailDraft, salesEmail, socialChannels } from '../lib/contact-footer.ts';
import { footerCopy } from '../lib/i18n/contact-footer.ts';
const BANNED=/\b(?:test(?:ing|shop|daten|bestellung)?|demo(?:nstration|formular)?|preview|fictional|fictif|fictives?|fiktiv\w*|vorschau)\b|тест\w*|демонстрац\w*|вымышл\w*|предпросмотр\w*|اختبار|تجريب|معاينة|افتراضي/u;

test('valid contact email syntax, including ordinary domains, rejects malformed or header injection', () => {
  for(const x of ['sales@company.example','name@example.com','test+sales@example.org','HELLO@EXAMPLE.NET']) assert.equal(isContactEmail(x),true,x);
  for(const x of ['','test-example.com','test@localhost','test@example.com\r\nBcc: other@domain.com','user@']) assert.equal(isContactEmail(x),false,x);
});
test('bounded nonblank contact inputs and fixed, encoded mail draft', () => {
  assert.equal(validContactText('Customer Name','Please send details'),true);
  for(const [name,message] of [['  ','hello'],['A','test message'],['x'.repeat(101),'hello'],['Demo\r\nBcc: hi','hello'],['Name','  '],['Name','x'.repeat(1201)]]) assert.equal(validContactText(name,message),false);
  const href=salesMailDraft('HoReCa — Contact',['Name: Name','Email: user@example.org','Hello &bcc=attacker@example.org\r\n?subject=wrong']);const url=new URL(href);
  assert.equal(url.pathname,salesEmail);assert.deepEqual([...url.searchParams.keys()],['subject','body']);assert.equal(url.searchParams.get('subject'),'HoReCa — Contact');assert.match(url.searchParams.get('body'),/Hello &bcc=attacker@example.org/);assert.equal(url.searchParams.has('bcc'),false);
  assert.equal(salesMailDraft('x',['🦀'.repeat(1200)]),null);
});
test('exact public social URLs from official storefront', () => {
  assert.deepEqual(socialChannels.map(x=>x.href),['https://www.instagram.com/royalbaltic.eu','https://t.me/royalbalticfish','https://www.facebook.com/royalbaltic.eu','https://youtube.com/@Royal-Baltic','https://wa.me/37255570029']);
});
test('all visible fields, statuses and actions translated to five locales without technical labels or fake success', () => {
  const keys=Object.keys(footerCopy('fr')).sort();
  for(const locale of ['fr','en','de','ru','ar']){const c=footerCopy(locale);assert.deepEqual(Object.keys(c).sort(),keys);assert.ok(Object.values(c).every(x=>x?.trim()));assert.ok(Object.values(c).every(x=>!BANNED.test(x.toLowerCase())),locale);}
  assert.match(footerCopy('ru').subscribeOk,/Подписка пока не оформлена/);assert.match(footerCopy('en').contactOk,/send it yourself/);
});
