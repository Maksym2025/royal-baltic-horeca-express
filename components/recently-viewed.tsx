"use client";
import { useEffect, useRef, useState, useSyncExternalStore, useId, type ReactNode } from "react";
import Link from "next/link";
import { Clock3, ArrowRight } from "lucide-react";
import { useI18n } from "./i18n-provider";
import { retentionCopy } from "./customer-retention-copy";
import { addViewedItem, readViewedHistory, RECENTLY_VIEWED_KEY, selectViewed, startViewedHistory, type ViewedHistory, type ViewedScope } from "@/lib/recently-viewed";
import { labels } from "./express/copy";
import { Frame } from "./express/photos";
import type { Offer } from "@/lib/express-offers";
import type { LiveProduct } from "@/lib/live-api";
import { CatalogPhoto } from "./catalog-card-facts";
import styles from "./recently-viewed.module.css";

const EVENT = "rb-recently-viewed-change";
const server = () => null;
function readStorage() {
  try { return window.localStorage.getItem(RECENTLY_VIEWED_KEY); }
  catch { return null; }
}
function snapshot() {
  const raw = readStorage();
  return readViewedHistory(raw) ? raw : null;
}
function subscribe(notify: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === null || event.key === RECENTLY_VIEWED_KEY) notify();
  }
  window.addEventListener("storage", storage);
  window.addEventListener(EVENT, notify);
  window.addEventListener("focus", notify);
  document.addEventListener("visibilitychange", notify);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(EVENT, notify);
    window.removeEventListener("focus", notify);
    document.removeEventListener("visibilitychange", notify);
  };
}
function write(history: ViewedHistory | null) {
  try {
    const value = history ? JSON.stringify(history) : null;
    if (value !== readStorage()) {
      if (value === null) window.localStorage.removeItem(RECENTLY_VIEWED_KEY);
      else window.localStorage.setItem(RECENTLY_VIEWED_KEY, value);
      window.dispatchEvent(new Event(EVENT));
    }
    return true;
  } catch { return false; }
}
function useHistory() {
  const raw = useSyncExternalStore(subscribe, snapshot, server);
  const history = readViewedHistory(raw);
  useEffect(() => {
    // Remove expired or malformed history, without creating any default consent.
    const stored = readStorage();
    if (stored && !readViewedHistory(stored)) write(null);
  }, [raw]);
  return history;
}

/** Only record a successfully rendered, visible product detail, never a prefetch. */
export function ViewedProduct({ scope, id }: { scope: ViewedScope; id: string }) {
  const history = useHistory();
  const expires = history?.expires;
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!expires) { last.current = null; return; }
    const key = `${scope}:${id}:${expires}`;
    const remember = () => {
      if (document.visibilityState !== "visible" || last.current === key) return;
      const current = readViewedHistory(snapshot());
      if (current?.expires !== expires) return;
      last.current = key;
      write(addViewedItem(current, { scope, id }));
    };
    remember();
    document.addEventListener("visibilitychange", remember);
    return () => document.removeEventListener("visibilitychange", remember);
  }, [scope, id, expires]);
  return null;
}

export function HistoryPreference({ enabled, onEnable, onDisable, showExplanation = false }: { enabled?: boolean; onEnable?: () => boolean; onDisable?: () => boolean; showExplanation?: boolean }) {
  const { locale } = useI18n(), c = retentionCopy[locale];
  const history = useHistory();
  const active = enabled ?? Boolean(history);
  const [failed, setFailed] = useState(false);
  return <div className={styles.preference}>
    {(!active || showExplanation) && <p>{c.explanation}</p>}
    <button className={active ? styles.textButton : styles.button} type="button" onClick={() => setFailed(!(active ? (onDisable || (() => write(null)))() : (onEnable || (() => write(startViewedHistory())))()))}>{active ? c.disable : c.enable}</button>
    {failed && <p role="status">{c.settingsError}</p>}
  </div>;
}

function ViewedSection<T extends { id: string }>({ scope, currentId, products, inCart = [], render }: { scope: ViewedScope; currentId?: string; products: readonly T[]; inCart?: readonly string[]; render: (p: T) => ReactNode }) {
  const { locale } = useI18n(), c = retentionCopy[locale];
  const history = useHistory();
  const heading = useId();
  const visible = selectViewed(history, scope, products, [...inCart, ...(currentId ? [currentId] : [])]);
  return <section className={styles.section} aria-labelledby={heading}>
    {currentId && <ViewedProduct scope={scope} id={currentId} />}
    <div className={styles.header}>
      <h2 id={heading}><Clock3 aria-hidden="true" size={21}/>{c.viewed}</h2>
      {history && <HistoryPreference enabled />}
    </div>
    {!history ? <HistoryPreference enabled={false} onEnable={() => {
      const started = startViewedHistory();
      return write(currentId ? addViewedItem(started, { scope, id: currentId }) : started);
    }} /> : visible.length > 0 ? <ul className={styles.grid}>{visible.map(product => <li key={product.id}>{render(product)}</li>)}</ul> : <p className={styles.empty}>{c.empty}</p>}
  </section>;
}

const getExpressCart = () => {
  try { return window.localStorage.getItem("express:test:basket"); } catch { return null; }
};
function expressCartSubscribe(notify: () => void) {
  window.addEventListener("express", notify); window.addEventListener("storage", notify);
  return () => { window.removeEventListener("express", notify); window.removeEventListener("storage", notify); };
}
function expressCartIds(raw: string | null): string[] {
  try {
    const rows: unknown = JSON.parse(raw || "[]");
    return Array.isArray(rows) ? rows.flatMap(row => row && typeof row.id === "string" && Number.isSafeInteger(row.n) && row.n > 0 ? [row.id] : []) : [];
  } catch { return []; }
}
export function ExpressRecentlyViewed({ offers, currentId, readOnly = false }: { offers: readonly Offer[]; currentId?: string; readOnly?: boolean }) {
  const { locale } = useI18n(), words = labels(locale);
  const cart = useSyncExternalStore(expressCartSubscribe, getExpressCart, server);
  const rows = offers.filter(p => p.status !== "withdrawn");
  const current = rows.some(p => p.id === currentId) ? currentId : undefined;
  if (currentId && !current) return null;
  return <ViewedSection scope="express" currentId={current} products={rows} inCart={readOnly ? [] : expressCartIds(cart)} render={p => {
    const title = p.translations?.[locale]?.name || p.name || words[p.id] || p.id;
    return <Link prefetch={false} href={`/products/${encodeURIComponent(p.id)}`} className={styles.card}>
      <div className={styles.photo}><Frame s={p.gallery?.[0] || { file: p.photo, x: 0, y: 0, scale: 100, fit: true }} title="" /></div>
      <span>{title}</span><ArrowRight aria-hidden="true" size={17}/>
    </Link>;
  }} />;
}
export function CatalogRecentlyViewed({ products, inCart, currentId }: { products: readonly LiveProduct[]; inCart?: readonly string[]; currentId?: string }) {
  const { locale } = useI18n();
  return <ViewedSection scope="catalog" products={products.filter(p => p.active)} currentId={currentId} inCart={inCart} render={p => {
    const title = p.translations?.[locale]?.title || p.title;
    return <Link prefetch={false} href={`/products/${encodeURIComponent(p.id)}`} className={styles.card}>
      <div className={styles.photo}><CatalogPhoto src={p.images?.[0]?.url || p.imageUrl} title={title} size="thumb" /></div><span>{title}</span><ArrowRight aria-hidden="true" size={17}/>
    </Link>;
  }} />;
}

/** Public product detail tracks only after successful render and explicit choice.
 * Signed-in private offers are not passed here. The catalog supplies current public cards.
 */
export function CatalogDetailHistory({ id }: { id: string }) {
  const history = useHistory();
  const { locale } = useI18n();
  return <><ViewedProduct scope="catalog" id={id}/>{!history && <section className={styles.section} aria-label={retentionCopy[locale].viewed}><HistoryPreference onEnable={() => write(addViewedItem(startViewedHistory(), { scope: "catalog", id }))}/></section>}</>;
}
