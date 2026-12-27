"use client";
import { TiltedCard } from "../tilted-card";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Gallery, Frame } from "./photos";
import { ranked } from "@/lib/express-offers";
import Image from "next/image";
import {
  useState,
  useEffect,
  useRef,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  ArrowLeft,
  ShoppingCart,
  ShoppingBasket,
  Search,
  UserRound,
  Package,
  Truck,
  Snowflake,
  CalendarDays,
  LayoutGrid,
  ChevronDown,
  ShieldCheck,
  ScanBarcode,
  List,
  CheckCircle2,
  X,
  Minus,
  Plus,
  Trash2,
  Languages,
  Thermometer,
} from "lucide-react";
import { useI18n } from "../i18n-provider";
import { locales, isLocale } from "@/lib/i18n/dictionaries";
import {
  limit,
  type Offer,
  type Line,
  type Receipt,
} from "@/lib/express-offers";
import { labels } from "./copy";
import { heroCopy } from "../hero-copy";
import { CartReminder } from "../cart-reminder";
import { ExpressRecentlyViewed } from "../recently-viewed";
import customerAccessStyles from "../customer-access.module.css";
import "../home-showcase.css";
import "./shop.css";
import "./market.css";

const cartKey = "express:test:basket",
  historyKey = "express:test:receipts";
function listen(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener("express", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("express", fn);
  };
}
function read(key: string) {
  try {
    return localStorage.getItem(key) || "[]";
  } catch {
    return "[]";
  }
}
function records<T>(raw: string): T[] {
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data)
      ? data.filter((v) => v && typeof v === "object")
      : [];
  } catch {
    return [];
  }
}
function useRecords<T>(key: string) {
  return records<T>(
    useSyncExternalStore(
      listen,
      () => read(key),
      () => "[]",
    ),
  );
}
function save(key: string, data: unknown) {
  localStorage.setItem(key, JSON.stringify(data));
  window.dispatchEvent(new Event("express"));
}
function useWords() {
  const { locale, setLocale, t } = useI18n();
  const c = labels(locale);
  const money = (n: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(n / 100);
  return {
    locale,
    setLocale,
    t,
    c,
    money,
    groups: [c.all, c.fish, c.shell, c.eggs, c.deli],
  };
}
export function ExpressHeader({ offers, readOnlyDemo = false, customerAccessHref }: { offers: Offer[]; readOnlyDemo?: boolean; customerAccessHref?: string }) {
  const { locale, setLocale, c, t, money, groups } = useWords();
  const storedItems = useRecords<Line>(cartKey);
  const items = readOnlyDemo ? [] : storedItems;
  const query = useSearchParams().get("q") || "";
  const totals = items.reduce(
    (a, l) => {
      const p = offers.find((p) => p.id === l.id);
      return p
        ? {
            boxes: a.boxes + l.n,
            weight: a.weight + p.kg * l.n,
            value: a.value + p.cents * l.n,
          }
        : a;
    },
    { boxes: 0, weight: 0, value: 0 },
  );
  return (
    <header className="rb-header rb-reference-header hx-nav">
      <Link prefetch={false} href="/" className="rb-reference-brand">
        <Image
          unoptimized
          src="/images/brand-whale.jpg"
          alt=""
          width={40}
          height={40}
        />
        <span>
          <strong>HoReCa Express</strong>
          <small>Royal Baltic Trade</small>
        </span>
      </Link>
      <details className="rb-header-categories">
        <summary aria-label={c.cats}>
          <LayoutGrid size={17} />
          <span>{c.cats}</span>
          <ChevronDown size={15} />
        </summary>
        <nav aria-label={c.cats}>
          {groups.map((label, i) => (
            <a key={i} href={"/?category=" + i + "#catalog"}>
              {label}
            </a>
          ))}
          {["chilled", "frozen", "salt", "smoke", "coldSmoke", "hotSmoke"].map(
            (v) => (
              <a key={v} href={"/?filter=" + v + "#catalog"}>
                {c[v]}
              </a>
            ),
          )}
        </nav>
      </details>
      <form
        action="/#catalog"
        method="get"
        className="rb-header-search"
        role="search"
      >
        <button type="submit" aria-label={t("search")}>
          <Search size={18} />
        </button>
        <input
          type="search"
          name="q"
          key={query}
          defaultValue={query}
          aria-label={t("search")}
          placeholder={c.search}
        />
      </form>
      <div className="rb-header-locale">
        <Languages size={17} />
        <label>
          <select
            aria-label={t("language")}
            value={locale}
            onChange={(e) => {
              if (isLocale(e.target.value)) setLocale(e.target.value);
            }}
          >
            {locales.map((l) => (
              <option key={l} value={l}>
                {l.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <span>· € EUR</span>
      </div>
      {customerAccessHref && <Link prefetch={false} href={customerAccessHref} className={`rb-header-account ${customerAccessStyles.headerLink}`} aria-label={t("signIn")} title={t("signIn")}><UserRound size={21} aria-hidden="true"/><span>{t("signIn")}</span></Link>}
      {readOnlyDemo && <a className="hx-admin" href="/admin/store/login"><ShieldCheck size={19} /><span>Admin</span></a>}
      {!readOnlyDemo && <>
      {!customerAccessHref && <Link href="/account" className="rb-header-account" aria-label={c.cab}>
        <UserRound size={21} />
        <span>{c.cab}</span>
      </Link>}
      <Link
        href="/admin/store/preview"
        prefetch={false}
        className="hx-admin"
        aria-label={"Admin · " + c.admin}
        title={c.admin}
      >
        <ShieldCheck size={19} />
        <span>Admin</span>
      </Link>
      </>}
      <Link
        href="/cart"
        prefetch={false}
        title={c.cartTitle}
        aria-label={`${c.cartTitle} · ${totals.boxes} ${c.box} · ${money(totals.value)}`}
        className="rb-header-cart hx-cart-link"
      >
        <span className="hx-cart-symbol" aria-hidden="true">
          <ShoppingBasket size={24} strokeWidth={1.7} />
          {totals.boxes > 0 && <span className="hx-cart-count">{totals.boxes > 99 ? "99+" : totals.boxes}</span>}
        </span>
        <span className="hx-cart-caption" aria-live="polite">
          <small>{c.cartTitle}</small>
          <strong>{money(totals.value)}</strong>
        </span>
      </Link>
    </header>
  );
}
function Captain() {
  const { locale } = useWords();
  const hero = heroCopy[locale === "ar" ? "en" : locale];
  return (
    <div className="rb-landing rb-home-showcase hx-banner">
      <section className="rb-ocean-hero rb-captain-hero">
        <Image
          unoptimized
          priority
          src="/images/captain-clean.jpg"
          className="rb-ocean-image"
          alt=""
          fill
        />
        <div className="rb-ocean-action">
          <p className="rb-eyebrow">{hero.badge}</p>
          <h1 className="rb-home-hero-title">{hero.title}</h1>
          <p className="rb-captain-subtitle">{hero.subtitle}</p>
          <div className="rb-captain-ctas">
            <a className="rb-captain-secondary rb-catalog-glow" href="#catalog">
              {hero.secondary}
              <ArrowRight size={20} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="rb-captain-trust">
          {hero.trust.map((label, i) => {
            const Icon = [Truck, Snowflake, ScanBarcode, CalendarDays][i];
            return (
              <div key={label}>
                <Icon size={22} />
                {locale === "fr" && i === 0 ? <a href="#livraison-strasbourg">Livraison à Strasbourg sur devis</a> : <span>{label}</span>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
function Collection({
  rows,
  chef = false,
  draw,
}: {
  rows: Offer[];
  chef?: boolean;
  draw: (p: Offer) => React.ReactNode;
}) {
  const { c } = useWords();
  const rail = useRef<HTMLDivElement>(null);
  if (!rows.length) return null;
  function slide(direction: number) {
    const el = rail.current;
    if (!el) return;
    const distance = (el.firstElementChild?.clientWidth || 0) + 18;
    el.scrollTo({
      left:
        direction === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
          ? 0
          : direction === -1 && el.scrollLeft < 2
            ? el.scrollWidth
            : el.scrollLeft + distance * direction,
      behavior: "smooth",
    });
  }
  return (
    <section className={chef ? "hx-section hx-chefs" : "hx-section"}>
      <div className="ex-wrap">
        <div className="hx-title">
          <div>
            <small>{chef ? "CHEF’S SELECTION" : "WEEKLY CATCH"}</small>
            <h2>{chef ? c.chef : c.weekly}</h2>
            {!chef && <p>{c.weeklySub}</p>}
          </div>
          {rows.length > 1 && (
            <div className="hx-arrows">
              <button aria-label={c.prevSlide} onClick={() => slide(-1)}>
                <ArrowLeft size={17} />
              </button>
              <button aria-label={c.nextSlide} onClick={() => slide(1)}>
                <ArrowRight size={17} />
              </button>
            </div>
          )}
        </div>
        <div ref={rail} className="hx-rail">
          {rows.map((p) => draw(p))}
        </div>
      </div>
    </section>
  );
}
function Step({
  min = 1,
  value,
  max,
  on,
  title,
}: {
  min?: number;
  value: number;
  max: number;
  on: (n: number) => void;
  title: string;
}) {
  return (
    <div className="ex-step">
      <button
        type="button"
        disabled={value <= min}
        aria-label={"− " + title}
        onClick={() => on(value - 1)}
      >
        <Minus size={16} />
      </button>
      <b>{value}</b>
      <button
        type="button"
        disabled={value >= max}
        aria-label={"+ " + title}
        onClick={() => on(value + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
function Card({
  p,
  current,
  add,
  detail = false,
  promo = false,
  quick = false,
  readOnlyDemo = false,
}: {
  p: Offer;
  current: number;
  add: (n: number) => void;
  detail?: boolean;
  promo?: boolean;
  quick?: boolean;
  readOnlyDemo?: boolean;
}) {
  const { c, money, groups, locale } = useWords();
  const min = current ? 1 : p.minimum || 1;
  const [quantity, set] = useState(1);
  const max = readOnlyDemo ? 0 : limit(p) - current,
    n = Math.max(min, Math.min(quantity, max));
  const title = p.name || c[p.id],
    url = "/products/" + p.id;
  const state =
    p.status === "expected" ? c.soon : (readOnlyDemo ? p.status === "in_stock" : limit(p)) ? c.available : c.out;
  return (
    <TiltedCard row={detail || quick}
      className={
        promo ? "ex-card hx-promotion" : detail ? "ex-detail" : "ex-card"
      }
    >
      <div className="ex-photo">
        <Gallery p={p} title={title} detail={detail} />
        <span>
          {p.cold ? <Snowflake size={15} /> : <Thermometer size={15} />}
          {p.cold ? c.frozen : c.chilled} {p.temp}
        </span>
        {p.previous && (
          <b className="hx-sale">
            −{Math.round(100 * (1 - p.cents / p.previous))}%
          </b>
        )}
      </div>
      <div className="ex-facts">
        <div className="ex-between">
          <small>
            {p.sku} · {groups[p.group]}
          </small>
          <small className={(readOnlyDemo ? p.status === "in_stock" : limit(p)) ? "ex-green" : "ex-gray"}>● {state}</small>
        </div>
        {promo && <h2>{p.previous && (readOnlyDemo ? p.status==="in_stock" : limit(p)) ? c.deal : c.featuredProduct}</h2>}
        {detail ? (
          <>
            <h1>{title}</h1>
          </>
        ) : (
          <h3>
            <a href={url}>{title}</a>
          </h3>
        )}
        <p className="hx-description">{p.description ?? c[p.id + "Desc"]}</p>
        <p>
          <Package size={16} /> 1 {c.box} · {p.kg}{" "}
          {locale === "ru" ? "кг" : "kg"}{" "}
          {p.process && p.process !== "plain" && " · " + c[p.process]}
        </p>
        <div className="ex-between ex-price">
          <strong>
            {p.previous && <del>{money(p.previous / p.kg)}</del>}
            {p.cents ? money(p.unit ?? p.cents / p.kg) : c.ask}
            {!!p.cents && <small> / {locale === "ru" ? "кг" : "kg"}</small>}
          </strong>
          {!!p.cents && (
            <small>
              {money(p.cents)} / {c.box}
            </small>
          )}
        </div>
        <p className="pf-min">
          {c.minimum} {p.minimum || 1} {c.box} ·{" "}
          {Number(((p.minimum || 1) * p.kg).toFixed(3))} kg ·{" "}
          {p.cents ? money((p.minimum || 1) * p.cents) : c.ask}
        </p>
        {detail && (
          <>
            {[
              p.species,
              p.origin,
              p.size,
              p.method ? c[p.method] : "",
              p.expiry ? p.expiry + " " + c.days : "",
              p.allergens ? c.allergens + " · " + p.allergens : "",
            ]
              .filter(Boolean)
              .map((v, i) => (
                <p key={i}>{v}</p>
              ))}
          </>
        )}
        {detail &&
          (p.gallery?.some((s) => s.file === "coming-smoked-herring.webp") ??
            p.photo === "coming-smoked-herring.webp") && (
            <small>
              © Christopher Bertram ·{" "}
              <a href="https://commons.wikimedia.org/wiki/File:Buckling.jpg">
                Buckling · CC BY-SA 3.0
              </a>
            </small>
          )}
        {detail && max > 0 && (
          <b>
            {n * p.kg} kg · {money(n * p.cents)}
          </b>
        )}
        <div className="ex-row">
          {max > 0 && (
            <Step min={min} title={title} value={n} max={max} on={set} />
          )}
          <button className="ex-btn" disabled={max <= 0} onClick={() => add(n)}>
            {readOnlyDemo ? c.test : max > 0 ? (
              <>
                <ShoppingCart size={17} />
                {c.add}
              </>
            ) : current ? (
              current + " / " + limit(p)
            ) : (
              state
            )}
          </button>
        </div>
      </div>
    </TiltedCard>
  );
}
export function ExpressShop({
  offers: source,
  view,
  id,
  readOnlyDemo = false,
}: {
  offers: Offer[];
  view: "home" | "detail" | "cart" | "checkout" | "account";
  id?: string;
  readOnlyDemo?: boolean;
}) {
  const { c, t, money, groups, locale } = useWords();
  const storedCart = useRecords<Line>(cartKey),
    history = useRecords<Receipt>(historyKey);
  const cart = readOnlyDemo ? [] : storedCart;
  const drawer = useRef<HTMLDialogElement>(null);
  const params = useSearchParams();
  const q = params.get("q") || "";
  const preset = params.get("filter") || "";
  const [cold, freeze] = useState(
    ["chilled", "frozen"].includes(preset) ? preset : "",
  );
  const [method, processFilter] = useState(
    ["salt", "smoke", "coldSmoke", "hotSmoke"].includes(preset) ? preset : "",
  );
  const [quick, toggle] = useState(false);
  const offers: Offer[] = source.map((p) => {
    const tr = p.translations?.[locale];
    return {
      ...p,
      name: tr?.name || p.name || c[p.id],
      description: tr?.description ?? (p.description || c[p.id + "Desc"]),
    };
  });
  const featured = offers.find((p) => p.previous && (readOnlyDemo ? p.status==="in_stock" : limit(p))) ??
    (readOnlyDemo ? offers.find((p) => p.id === "prawns" && p.status !== "withdrawn") : undefined);

  const [group, filter] = useState(Number(params.get("category")) || 0),
    [sort, order] = useState("stock"),
    [error, showError] = useState(""),
    [pending, lock] = useState(false),
    [receipt, confirm] = useState<Receipt>();
  useEffect(() => {
    const open = () => drawer.current?.showModal();
    window.addEventListener("drawer", open);
    return () => window.removeEventListener("drawer", open);
  }, []);
  const matching = (id: string) => offers.find((p) => p.id === id && p.status !== "withdrawn");
  const lines = cart.flatMap((line) => {
    const p = matching(line.id);
    return p && Number.isSafeInteger(line.n) && line.n > 0
      ? [{ p, n: line.n }]
      : [];
  });
  const mismatch =
    lines.length !== cart.length ||
    lines.some(
      ({ p, n }) =>
        n < (p.minimum || 1) || n > limit(p) || p.cents !== cart.find((l) => l.id === p.id)?.cents,
    );
  const weight = lines.reduce((a, { p, n }) => a + p.kg * n, 0),
    amount = lines.reduce((a, { p, n }) => a + p.cents * n, 0);
  function update(data: Line[]) {
    save(cartKey, data);
    sessionStorage.removeItem(cartKey);
    showError("");
  }
  function change(p: Offer, n: number) {
    if (readOnlyDemo) return;
    const next = { id: p.id, n, cents: p.cents };
    if (n < (p.minimum || 1) || n > limit(p)) {
      update(cart.filter((l) => l.id !== p.id));
    } else if (cart.some((l) => l.id === p.id)) {
      update(cart.map((l) => l.id === p.id ? next : l));
    } else {
      update([...cart, next]);
    }
  }
  const draw = (p: Offer, detail = false, promo = false) => {
    const count = cart.find((l) => l.id === p.id)?.n || 0;
    return (
      <Card
        key={p.id}
        p={p}
        current={count}
        detail={detail}
        promo={promo}
        quick={quick && !promo}
        readOnlyDemo={readOnlyDemo}
        add={(n) => {
          change(p, count + n);
          drawer.current?.showModal();
        }}
      />
    );
  };
  const filtered = !!(q || cold || method || group);
  const normalize = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const results = ranked(
    offers.filter(
      (p) =>
        p.status !== "withdrawn" &&
        (!group ||
          group === p.group ||
          (group === 1 && p.group === 4 && p.id === "smoked")) &&
        (!cold || cold === (p.cold ? "frozen" : "chilled")) &&
        (!method ||
          method === p.process ||
          (method === "smoke" &&
            (p.process === "hotSmoke" || p.process === "coldSmoke"))) &&
        normalize(
          [
            p.sku,
            p.name || c[p.id],
            p.description ?? c[p.id + "Desc"],
            p.process ? c[p.process] : "",
          ].join(" ") +
            " " +
            " " +
            groups[p.group] +
            " " +
            (p.cold ? c.frozen : c.chilled),
        ).includes(normalize(q.trim())),
    ),
    group,
    new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(
      new Date(),
    ),
    readOnlyDemo,
  ).sort(
    (a, b) =>
      Number(readOnlyDemo ? b.status === "in_stock" : !!limit(b)) - Number(readOnlyDemo ? a.status === "in_stock" : !!limit(a)) ||
      (sort === "price" ? a.cents / a.kg - b.cents / b.kg : 0),
  );
  const boxes = lines.reduce((sum, { n }) => sum + n, 0);
  const basketItems = (edit: boolean) => (
    <div className="hx-cart-items">
      {!cart.length && (
        <div className="hx-cart-empty">
          <span className="hx-cart-empty-icon"><ShoppingBasket size={38} strokeWidth={1.5} aria-hidden="true" /></span>
          <h2>{c.empty}</h2>
          <p>{readOnlyDemo ? c.cartClosedHint : c.cartEmptyHint}</p>
          <Link className="ex-btn" prefetch={false} href="/#catalog">{c.go}<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      )}
      {lines.map(({ p, n }) => (
        <article className="hx-cart-line" key={p.id}>
          <Link prefetch={false} href={"/products/" + p.id} className="hx-cart-photo" aria-label={p.name || c[p.id]}>
            <Frame s={p.gallery?.[0] || { file:p.photo, x:0, y:0, fit:true, scale:100 }} title="" />
          </Link>
          <div className="hx-cart-product">
            <small>{p.sku || p.id} · {groups[p.group]}</small>
            <Link prefetch={false} href={"/products/" + p.id}>{p.name || c[p.id]}</Link>
            <p>{p.kg} kg / {c.box} · {c.minimum} {p.minimum || 1} {c.box}</p>
            <small>{p.cents > 0 ? money(p.cents) : c.ask} / {c.box}</small>
          </div>
          {edit && !readOnlyDemo ? (
            <div className="hx-cart-quantity">
              <Step min={p.minimum || 1} value={n} title={p.name || c[p.id]} max={limit(p)} on={(v) => change(p, v)} />
              <small>{Number((p.kg * n).toFixed(3))} kg</small>
            </div>
          ) : <div className="hx-cart-quantity"><b>{n} × {p.kg} kg</b></div>}
          <strong className="hx-cart-line-price">{p.cents > 0 ? money(p.cents * n) : c.ask}</strong>
          {edit && !readOnlyDemo && <button className="hx-cart-remove" type="button" title={c.remove} aria-label={c.remove + " " + p.name} onClick={() => change(p, 0)}><Trash2 size={18} strokeWidth={1.7} /></button>}
        </article>
      ))}
      {mismatch && (
        <div className="hx-cart-warning" role="alert">
          <p>{c.changed}</p>
          {!readOnlyDemo && <button className="ex-btn" onClick={() => update(lines.filter(({ p }) => limit(p)).map(({ p,n }) => ({ id:p.id, n:Math.max(p.minimum || 1,Math.min(limit(p),n)), cents:p.cents })))}>{c.edit}</button>}
        </div>
      )}
    </div>
  );
  const basketSummary = (checkoutLink: boolean) => (
    <div className="hx-cart-summary ex-stack">
      <h2>{c.cartSummary}</h2>
      <dl>
        <div><dt>{c.cartCount}</dt><dd>{boxes}</dd></div>
        <div><dt>{c.cartWeight}</dt><dd>{Number(weight.toFixed(3))} kg</dd></div>
        <div><dt>{c.cartSubtotal}</dt><dd>{money(amount)}</dd></div>
        <div><dt>{c.cartDelivery}</dt><dd>{lines.length ? c.cartQuote : "—"}</dd></div>
      </dl>
      <div className="hx-cart-total"><span>{c.total}</span><strong>{money(amount)}</strong></div>
      <p className="hx-cart-summary-note">{c.delivery}</p>
      {checkoutLink && (readOnlyDemo || !lines.length || mismatch ? (
        <button type="button" className="ex-btn hx-cart-checkout" disabled>{readOnlyDemo ? c.cartClosed : c.next}<ArrowRight size={18} aria-hidden="true" /></button>
      ) : <Link prefetch={false} href="/checkout" className="ex-btn hx-cart-checkout">{c.next}<ArrowRight size={18} aria-hidden="true" /></Link>)}
      {checkoutLink && <Link prefetch={false} href="/#catalog" className="hx-cart-continue"><ArrowLeft size={17} aria-hidden="true" />{c.back}</Link>}
      {readOnlyDemo && <p className="hx-cart-test"><ShieldCheck size={16} aria-hidden="true" />{c.test}</p>}
    </div>
  );
  const basket = (edit: boolean) => <div className="hx-cart-compact">{basketItems(edit)}{basketSummary(false)}</div>;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (readOnlyDemo || pending || mismatch || !cart.length) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    lock(true);
    showError("");
    try {
      const key = sessionStorage.getItem(cartKey) || crypto.randomUUID();
      sessionStorage.setItem(cartKey, key);
      const r = await fetch("/api/rehearsal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, key, lines: cart }),
      });
      if (!r.ok) {
        showError(
          r.status === 402 ? "refused" : r.status === 409 ? "changed" : "fail",
        );
        return;
      }
      const record: Receipt = await r.json();
      save(
        historyKey,
        [
          record,
          ...history.filter((h) => h.reference !== record.reference),
        ].slice(0, 30),
      );
      update([]);
      confirm(record);
      window.scrollTo(0, 0);
    } catch {
      showError("fail");
    } finally {
      lock(false);
    }
  }
  const review = (r: Receipt) => (
    <section className="ex-panel ex-stack" key={r.reference}>
      <h2>{r.reference}</h2>
      {r.lines.map((l) => (
        <div className="ex-between" key={l.id}>
          {l.n} × {matching(l.id)?.name || c[l.id] || l.id}
          <b>{money(l.n * l.cents)}</b>
        </div>
      ))}
      <strong>
        {r.weight} kg · {money(r.amount)}
      </strong>
      <p>{c.unpaid}</p>
    </section>
  );
  const product = id && matching(id);
  const home = view === "home";
  const singleCaseOffers = home && locale === "fr" && !readOnlyDemo
    ? offers.filter((offer) => (offer.minimum || 1) === 1 && limit(offer) >= 1)
    : [];
  return (
    <main className="hx-root">
      {readOnlyDemo && <p role="status" className="hx-note" style={{ textAlign: "center", margin: 0, padding: "0.7rem 1rem" }}>{c.test}</p>}
      {home && !q && <Captain />}
      <div className="ex ex-main">
        {home && !q && (
          <>
            <Collection rows={offers.filter((p) => p.weekly)} draw={draw} />
            {featured && (
              <div className="ex-wrap hx-deal">
                {draw(featured, false, true)}
              </div>
            )}
          </>
        )}
        <div className="ex-wrap">
          {home ? (
            <section id="catalog">
              {locale === "fr" && <section id="livraison-strasbourg" className="ex-panel ex-stack">
                <h2>Livraison aux restaurants de Strasbourg depuis Kehl</h2>
                <p>Avant de commander, indiquez votre adresse, votre code postal et le nombre de cartons souhaité. Notre équipe vous confirmera si votre adresse est desservie, le jour de passage et les frais de livraison.</p>
                <a href="#contact">Demander un devis de livraison pour mon adresse</a>
                {singleCaseOffers.length > 0 ? <>
                  <h3>Produits disponibles dès un carton</h3>
                  <p>Ouvrez une fiche pour vérifier le poids du carton et en ajouter un au panier.</p>
                  <ul>{singleCaseOffers.map((offer) => <li key={offer.id}>
                    <Link href={"/products/" + offer.id}>{offer.name}</Link>
                  </li>)}</ul>
                </> : <p>{readOnlyDemo ? "La commande en ligne est fermée sur cette vitrine." : "Aucun produit ne peut actuellement être commandé à l’unité de carton."} Consultez le catalogue ci-dessous.</p>}
              </section>}
              <div className="hx-title">
                <div>
                  <small>ROYAL BALTIC</small>
                  <h2>{c.catalog}</h2>
                  <p>{c.notes}</p>
                </div>
                <div className="hx-mode">
                  <button aria-pressed={!quick} onClick={() => toggle(false)}>
                    <LayoutGrid size={16} />
                    {c.grid}
                  </button>
                  <button aria-pressed={quick} onClick={() => toggle(true)}>
                    <List size={17} />
                    {c.fast}
                  </button>
                </div>
              </div>
              <div className="ex-tools">
                <div>
                  {groups.map((label, i) => (
                    <button
                      key={i}
                      aria-pressed={group === i}
                      onClick={() => filter(i)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div>
                  <label>
                    <Snowflake size={15} />
                    <select
                      aria-label={c.storage}
                      value={cold}
                      onChange={(e) => freeze(e.target.value)}
                    >
                      <option value="">{c.storage}</option>
                      <option value="chilled">{c.chilled}</option>
                      <option value="frozen">{c.frozen}</option>
                    </select>
                  </label>
                  <label>
                    <select
                      aria-label={c.process}
                      value={method}
                      onChange={(e) => processFilter(e.target.value)}
                    >
                      <option value="">{c.process}</option>
                      {["salt", "smoke", "coldSmoke", "hotSmoke"].map((v) => (
                        <option value={v} key={v}>
                          {c[v]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <select
                      aria-label={c.sort}
                      value={sort}
                      onChange={(e) => order(e.target.value)}
                    >
                      <option value="stock">{c.sort}</option>
                      <option value="price">{c.price} ↑</option>
                    </select>
                  </label>
                </div>
              </div>
              {filtered && (
                <button
                  className="ex-back"
                  onClick={() => {
                    if (q) window.location.href = "/#catalog";
                    else {
                      filter(0);
                      freeze("");
                      processFilter("");
                      window.history.replaceState(null, "", "/#catalog");
                    }
                  }}
                >
                  {q} · {c.clear}
                  <X size={15} />
                </button>
              )}
              <div className={quick ? "ex-grid hx-quick" : "ex-grid"}>
                {results.map((p) => draw(p))}
              </div>
              {!results.length && <p role="status">{c.none}</p>}
              <small className="hx-note">
                {c.test}{!readOnlyDemo && <> ·{" "}
                <Link prefetch={false} href="/admin/store/preview">{c.admin}</Link></>}
              </small>
              <ExpressRecentlyViewed offers={source} readOnly={readOnlyDemo} />
            </section>
          ) : (
            <>
              <div className="ex-between">
                <Link prefetch={false} className="ex-back" href="/#catalog">
                  <ArrowLeft size={17} />
                  {t("catalog")}
                </Link>
                {!(readOnlyDemo && view === "cart") && <small>{c.test}</small>}
              </div>
              {view === "cart" && (
                <section className="hx-cart-page" aria-labelledby="hx-cart-heading">
                  <div className="hx-cart-page-head">
                    <h1 id="hx-cart-heading">{c.cartTitle}</h1>
                    <span>{c.cartCount}: {boxes}</span>
                  </div>
                  <div className="hx-cart-layout">
                    <section className="hx-cart-list" aria-label={c.cartItems}>
                      <div className="hx-cart-list-head"><h2>{c.cartItems}</h2></div>
                      {basketItems(true)}
                    </section>
                    <aside aria-label={c.cartSummary}>{basketSummary(true)}</aside>
                  </div>
                  <ExpressRecentlyViewed offers={source} readOnly={readOnlyDemo} />
                </section>
              )}
              {view === "detail" &&
                (product ? (
                  <>
                    {draw(product, true)}
                    <ExpressRecentlyViewed offers={source} currentId={product.id} readOnly={readOnlyDemo} />
                    <h2>{c.related}</h2>
                    <div className="ex-grid">
                      {offers.filter((p) => p !== product).map((p) => draw(p))}
                    </div>
                  </>
                ) : (
                  <p>{c.none}</p>
                ))}
              {view === "account" && (
                <div className="ex-narrow ex-stack">
                  <h1>{t("orders")}</h1>
                  <CartReminder cart={Object.fromEntries(cart.map(l => [l.id,l.n]))} />
                  <p>{c.info}</p>
                  {history.length ? history.map(review) : c.noorders}
                </div>
              )}
              {view === "checkout" &&
                (receipt ? (
                  <div className="ex-narrow ex-stack">
                    <CheckCircle2 size={48} />
                    <h1>{c.done}</h1>
                    {review(receipt)}
                    <a className="ex-btn" href="/account">
                      {t("orders")}
                    </a>
                  </div>
                ) : (
                  <>
                    <h1>{c.next}</h1>
                    <div className="ex-check">
                      {!!lines.length && (
                        <form
                          autoComplete="off"
                          className="ex-panel ex-stack"
                          onSubmit={submit}
                        >
                          <p>{c.info}</p>
                          <label>
                            {c.company}
                            <input
                              name="company"
                              required
                              minLength={2}
                              maxLength={100}
                            />
                          </label>
                          <label>
                            Email
                            <input
                              name="email"
                              type="email"
                              required
                              maxLength={160}
                            />
                          </label>
                          <label>
                            {c.country}
                            <select name="country">
                              {["FR", "DE", "AT", "CH"].map((k) => (
                                <option key={k} value={k}>
                                  {new Intl.DisplayNames(locale, {
                                    type: "region",
                                  }).of(k)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            {c.address}
                            <input
                              name="address"
                              required
                              minLength={6}
                              maxLength={240}
                            />
                          </label>
                          <label>
                            {c.method}
                            <select
                              name="method"
                              onChange={() => showError("")}
                            >
                              <option value="invoice">{c.invoice}</option>
                              <option value="decline">{c.decline}</option>
                            </select>
                          </label>
                          {error && <p role="alert">{c[error]}</p>}
                          <button
                            className="ex-btn"
                            disabled={pending || mismatch}
                          >
                            {pending ? "…" : c.submit}
                          </button>
                        </form>
                      )}
                      <aside className="ex-panel ex-stack">
                        <div className="ex-between">
                          <h2>{t("cart")}</h2>
                          <button onClick={() => drawer.current?.showModal()}>
                            {c.edit}
                          </button>
                        </div>
                        {basket(false)}
                      </aside>
                    </div>
                  </>
                ))}
            </>
          )}
          <dialog
            ref={drawer}
            id="basket"
            aria-label={t("cart")}
            onClick={(e) => {
              if (
                e.target === drawer.current &&
                e.clientX < drawer.current.getBoundingClientRect().left
              )
                drawer.current.close();
            }}
          >
            <div className="ex-stack">
              <div className="ex-between">
                <h2>{t("cart")}</h2>
                <button
                  aria-label={c.close}
                  onClick={() => drawer.current?.close()}
                >
                  <X />
                </button>
              </div>
              <small>{c.test}</small>
              {basket(true)}
              {view !== "checkout" && view !== "cart" && (
                <Link prefetch={false} href="/cart" className="ex-btn" onClick={() => drawer.current?.close()}>
                  {c.cartTitle}<ArrowRight size={18} />
                </Link>
              )}
              {view === "checkout" && lines.length ? (
                <button
                  className="ex-btn"
                  onClick={() => drawer.current?.close()}
                >
                  {c.next}
                </button>
              ) : home ? (
                <button onClick={() => drawer.current?.close()}>
                  {c.back}
                </button>
              ) : (
                <Link prefetch={false} href="/#catalog">
                  {c.back}
                </Link>
              )}
            </div>
          </dialog>
        </div>
        {home && !q && (
          <Collection
            rows={offers.filter((p) => p.chef).reverse()}
            chef
            draw={draw}
          />
        )}
      </div>
    </main>
  );
}
