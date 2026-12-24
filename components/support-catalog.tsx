"use client";
import { useState } from 'react';
import Link from 'next/link';
import { useI18n } from './i18n-provider';
import { labels } from './express/copy';
import { assistantCopy } from '@/lib/support/catalog-copy';
import { assessRequest, matchCards, priceBox, minimumGoodsCents, type AssistantCatalog, type AssistantCard, type Quantity } from '@/lib/support/catalog-assistant';
import { supportCopy, supportLinks } from '@/lib/support/faq';
import styles from './support-chat.module.css';

const destinations = ['FR','DE','AT','CH','EE','other'];

export function SupportCatalog({ catalog, close, initialQuery }: { catalog: AssistantCatalog; close: () => void; initialQuery: string }) {
  const { locale } = useI18n();
  const c = assistantCopy(locale);
  const words = labels(locale);
  const groups = [words.all, words.fish, words.shell, words.eggs, words.deli];
  const [query, setQuery] = useState(initialQuery);
  const [group, setGroup] = useState(0);
  const [selected, setSelected] = useState<Quantity[]>([]);
  const [destination, setDestination] = useState('');
  const [copyState, setCopyState] = useState('');
  const matching = matchCards(catalog.cards, locale, query, group);
  const assessment = assessRequest(catalog, selected);
  const money = (n: number) => new Intl.NumberFormat(locale, { style:'currency', currency:'EUR' }).format(n / 100);
  const number = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(n);
  const snapshot = `${c.snapshot}: ${new Intl.DateTimeFormat(locale, {dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(new Date(catalog.asOf))} UTC`;
  const destinationName = (country: string) => country === 'other' ? c.otherCountry : country ? new Intl.DisplayNames(locale, { type:'region' }).of(country) || country : c.noCountry;
  const availability = (card: AssistantCard) => catalog.rehearsal && card.availability === 'available' && card.stock !== null ? `${c.simulatedStock}: ${number(card.stock)}` : c[card.availability === 'out' ? 'unavailable' : card.availability];
  const toggle = (card: AssistantCard) => {
    setCopyState('');
    setSelected(old => old.some(r => r.id === card.id) ? old.filter(r => r.id !== card.id) : old.length === 2 ? old : [...old, {id:card.id, amount:String(card.minimum || 1), units:'boxes'}]);
  };
  const update = (id: string, patch: Partial<Quantity>) => {
    setCopyState('');
    setSelected(old => old.map(r => r.id === id ? {...r,...patch} : r));
  };
  // A local text draft only. No account IDs, contact fields, storage or outbound calls.
  const draft = assessment?.copyAllowed ? [
    c.draft, catalog.rehearsal ? c.testNote : c.liveNote, snapshot,
    ...assessment.lines.map(l => `${l.card.names[locale]}${l.card.sku ? ` (${l.card.sku})` : ''}: ${number(l.boxes!)} ${c.cartons}${l.grossWeight ? ` / ${number(l.grossWeight / 1000)} ${c.kg}` : ''}; ${c.lineTotal}: ${l.estimate === null ? c.unknown : money(l.estimate)}`),
    `${c.estimate}: ${assessment.total === null ? c.unknown : money(assessment.total)}`,
    c.threshold, ...(assessment.minimumMet === false ? [`${c.below} ${money(minimumGoodsCents - assessment.total!)}`] : []),
    `${c.delivery}: ${destinationName(destination)}`, c.deliveryNote, c.requestConfirmation,
  ].join('\n') : '';
  async function copyDraft() {
    try { await navigator.clipboard.writeText(draft); setCopyState(c.copied); }
    catch { setCopyState(c.copyFailed); }
  }
  return <section className={styles.adviserPane} aria-label={c.adviser}>
    <p className={styles.adviserIntro}>{c.intro}</p>
    <p className={styles.adviserNotice}>{catalog.rehearsal ? c.testNote : c.liveNote}<br />{snapshot}</p>
    <label className={styles.adviserLabel}>{c.search}<input type="search" value={query} maxLength={100} onChange={event => setQuery(event.target.value)} autoComplete="off" dir="auto" /></label>
    <label className={styles.adviserLabel}>{c.category}<select value={group} onChange={event => setGroup(Number(event.target.value))}>{groups.map((label, index) => <option value={index} key={index}>{label}</option>)}</select></label>
    <div className={styles.adviserMatches} aria-live="polite">
      {!matching.length && <p>{c.noResults}</p>}
      {matching.map(card => {
        const active = selected.some(r => r.id === card.id);
        const box = priceBox(card);
        return <article className={styles.adviserCard} key={card.id}>
          <h3>{card.names[locale]}</h3>
          <p>{availability(card)}</p>
          <p>{c.carton}: {card.grams ? `${number(card.grams / 1000)} ${c.kg}` : c.unknown} · {c.minimum}: {card.minimum ? number(card.minimum) : c.unknown}</p>
          <p>{c.price}: {card.priceKg ? `${money(card.priceKg)}/${c.kg}` : c.unknown}{box !== null && box > 0 ? ` · ${money(box)}/${c.carton}` : ''}</p>
          <div className={styles.adviserActions}>
            <button type="button" aria-pressed={active} disabled={!active && selected.length >= 2} onClick={() => toggle(card)}>{active ? c.remove : c.select}</button>
            <Link href={`/products/${card.id}`} prefetch={false} onClick={close}>{c.openProduct}</Link>
          </div>
        </article>;
      })}
    </div>
    {!!assessment?.lines.length && <section className={styles.adviserCalculation} aria-label={c.yourNeed}>
      <h3>{c.yourNeed}</h3>
      {assessment.lines.map(line => <fieldset className={styles.adviserQuantity} key={line.card.id}>
        <legend>{line.card.names[locale]}</legend>
        <div className={styles.quantityFields}>
          <label className={styles.adviserLabel}>{c.quantity}<input inputMode="decimal" type="text" maxLength={12} value={line.request.amount} onChange={event => update(line.card.id,{amount:event.target.value})} /></label>
          <label className={styles.adviserLabel}>{c.units}<select value={line.request.units} onChange={event => update(line.card.id,{units:event.target.value === 'kg' ? 'kg' : 'boxes'})}><option value="boxes">{c.cartons}</option><option value="kg">{c.kg}</option></select></label>
        </div>
        <div aria-live="polite">
          {line.boxes !== null && <p>{number(line.boxes)} {c.cartons}{line.grossWeight ? ` · ${number(line.grossWeight / 1000)} ${c.kg}` : ''}</p>}
          {line.estimate !== null && <p>{c.lineTotal}: <strong>{money(line.estimate)}</strong></p>}
          {line.issues.map(issue => <p className={styles.adviserNotice} key={issue}>{c[`issue_${issue}`]}</p>)}
        </div>
      </fieldset>)}
      <div className={styles.adviserTotal} aria-live="polite">
        <p>{c.estimate}: <strong>{assessment.total === null ? c.unknown : money(assessment.total)}</strong></p>
        <p>{c.threshold}</p>
        {assessment.minimumMet !== null && <p>{assessment.minimumMet ? c.thresholdMet : `${c.below} ${money(minimumGoodsCents - assessment.total!)}`}</p>}
      </div>
      <label className={styles.adviserLabel}>{c.delivery}<select value={destination} onChange={event => {setDestination(event.target.value); setCopyState('');}}><option value="">{c.noCountry}</option>{destinations.map(country => <option key={country} value={country}>{destinationName(country)}</option>)}</select></label>
      <p>{c.deliveryNote}</p>
      {draft && <div className={styles.adviserDraft}>
        <label className={styles.adviserLabel}>{c.draft}<textarea readOnly value={draft} rows={5} /></label>
        <button type="button" onClick={copyDraft}>{c.copy}</button>
        <p role="status">{copyState}</p>
      </div>}
    </section>}
    <a className={styles.adviserContact} href={supportLinks.contact}>{supportCopy[locale].links.contact}</a>
  </section>;
}
