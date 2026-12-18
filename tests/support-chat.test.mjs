import test from "node:test";
import assert from "node:assert/strict";
import { answerFor, classifySupportQuestion, quickTopics, supportCopy, supportLinks } from "../lib/support/faq.ts";

test("FR/DE delivery queries route to public info and commercial contact", () => {
  for (const q of ["Est-ce que vous livrez à Lyon ?", "Quel est le prix de la livraison ?", "Liefern Sie nach Deutschland?"]) {
    assert.equal(classifySupportQuestion(q), "delivery");
  }
  assert.match(answerFor("fr", "delivery").text, /en France/);
  assert.match(answerFor("de", "delivery").text, /in Frankreich/);
  assert.equal(answerFor("de", "delivery").href, supportLinks.contact);
});

test("FR/DE/EN/RU/AR use the same allowlisted FAQ and localized replies", () => {
  for (const [locale, q] of [["fr", "Prix et disponibilité"], ["de", "Preise und Verfügbarkeit"], ["en", "Is it in stock?"], ["ru", "Какие цены?"], ["ar", "الأسعار"]]) {
    const topic = classifySupportQuestion(q);
    assert.equal(topic, "catalog");
    assert.equal(answerFor(locale, topic).href, "/live");
    assert.equal(answerFor(locale, topic).text, supportCopy[locale].answers.catalog);
    assert.ok(quickTopics.every((k) => supportCopy[locale].quick[k]));
  }
});

test("B2B signup, ordering, status and payment give distinct actions", () => {
  for (const [q, topic, href] of [
    ["Créer un compte professionnel", "registration", "/account"],
    ["Comment passer commande ?", "ordering", "/live"],
    ["Où en est la livraison de ma commande ?", "orderStatus", "/account?view=orders"],
    ["Wurde meine Rechnung bezahlt?", "payment", supportLinks.contact],
    ["Как отследить заказ?", "orderStatus", "/account?view=orders"],
  ]) {
    assert.equal(classifySupportQuestion(q), topic);
    assert.equal(answerFor("fr", topic).href, href);
  }
});

test("unknown and ambiguous text never creates or forwards a message", () => {
  for (const q of ["", "What is the lunar phase?", "Prix du compte", "<script>alert(1)</script>", "go to https://untrusted.invalid"]) {
    assert.equal(classifySupportQuestion(q), "unknown");
    const a = answerFor("en", "unknown");
    assert.equal(a.href, "mailto:sale@royal-baltic.com");
    assert.doesNotMatch(a.text, /untrusted|<script>/);
  }
  assert.match(answerFor("fr", "contact").text, /ne transfère pas automatiquement/);
});

test("everyday location, audience, destination and minimum questions reach the public copy", () => {
  for (const [q, topic] of [
    ["Где вы находитесь?", "location"],
    ["Какие страны обслуживаете?", "coverage"],
    ["Вы работаете с ресторанами?", "business"],
    ["Какова минимальная партия?", "minimumOrder"],
    ["Quelle est la zone desservie ?", "coverage"],
    ["Welche Länder bedienen Sie?", "coverage"],
    ["Where are you based?", "location"],
    ["What is the minimum order?", "minimumOrder"],
    ["ما الحد الأدنى للطلب؟", "minimumOrder"],
  ]) {
    assert.equal(classifySupportQuestion(q), topic, q);
  }
  assert.equal(classifySupportQuestion("Можно открыть B2B аккаунт и заказать рыбу?"), "unknown");
});

test("showcase FAQ responds in all languages and never points at closed commerce pages", () => {
  for (const locale of Object.keys(supportCopy)) {
    for (const topic of ["catalog", "business", "coverage", "minimumOrder", "location", "ordering", "registration", "orderStatus", "payment", "unknown", "delivery", "contact"]) {
      const answer = answerFor(locale, topic, true);
      assert.ok(answer.text.length > 10, locale + ":" + topic);
      assert.ok(["/#catalog", supportLinks.contact].includes(answer.href), answer.href);
    }
    assert.equal(answerFor(locale, "unknown", true).href, supportLinks.contact);
    assert.equal(answerFor(locale, "catalog", true).href, supportLinks.contact);
    assert.equal(answerFor(locale, "delivery", true).href, supportLinks.contact);
  }
  assert.doesNotMatch(answerFor("en", "delivery", true).text, /offers|guarantees|within/i);
  assert.match(answerFor("ru", "ordering", true).text, /оформить заказ сейчас нельзя/);
  assert.match(answerFor("ru", "payment", true).text, /не принимается/);
});

test("public product questions route to current quote, stock check or spec sheet without promising any stock", () => {
  for (const [locale, question, honestCopy] of [
    ["fr", "Avez-vous du filet de brochet surgelé sans peau ?", /sans prix ni stock en temps réel/],
    ["fr", "Quel est le prix du filet de brochet ?", /fiche technique/],
    ["de", "Haben Sie tiefgefrorenes Hechtfilet ohne Haut?", /keine aktuellen Preise oder Bestände/],
    ["de", "Ist Zander lieferbar?", /Auskunft zur Verfügbarkeit/],
    ["ru", "Есть ли замороженное филе щуки без кожи?", /нет актуальных цен и остатков/],
    ["ru", "Нужна техническая спецификация на филе щуки.", /техническую спецификацию/],
    ["en", "Is zander in stock?", /not current prices or stock/],
    ["ar", "الأسعار", /دون الأسعار أو المخزون الحالي/],
  ]) {
    const topic = classifySupportQuestion(question, true);
    assert.equal(topic, "catalog", question);
    const answer = answerFor(locale, topic, true);
    assert.match(answer.text, honestCopy);
    assert.equal(answer.href, supportLinks.contact);
  }
  assert.equal(classifySupportQuestion("Liefern Sie Zander nach Lyon?", true), "delivery");
  assert.equal(classifySupportQuestion("Оформить заказ на щуку", true), "ordering");
  assert.equal(classifySupportQuestion("Haben Sie Hechtfilet?", false), "unknown");
});
