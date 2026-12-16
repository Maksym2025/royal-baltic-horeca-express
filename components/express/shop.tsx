"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  Search,
  UserRound,
  Package,
  Truck,
  Snowflake,
  Fish,
  ChefHat,
  CheckCircle2,
  X,
  Minus,
  Plus,
  Trash2,
  SlidersHorizontal,
  Globe,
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
import "./shop.css";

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
    groups: [c.all, c.fish, c.shell, c.eggs],
  };
}
export function ExpressHeader() {
  const { locale, setLocale, c, t } = useWords();
  const items = useRecords<Line>(cartKey);
  const query = useSearchParams().get("q") || "";
  return (
    <header className="ex ex-head">
      <div className="ex-wrap">
        <Link prefetch={false} href="/" className="ex-logo">
          <Image src="/images/brand-whale.jpg" alt="" width={48} height={48} />
          <span>
            HoReCa Express<small>ROYAL BALTIC</small>
          </span>
        </Link>
        <Link prefetch={false} className="ex-nav" href="/#catalog">
          {t("catalog")}
        </Link>
        <form role="search" action="/#catalog">
          <button aria-label={t("search")}>
            <Search size={20} />
          </button>
          <input
            type="search"
            name="q"
            key={query}
            defaultValue={query}
            placeholder={c.search}
            aria-label={t("search")}
          />
        </form>
        <label>
          <Globe size={17} />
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
        <a href="/account" aria-label={t("account")}>
          <UserRound size={21} />
          <span>{t("account")}</span>
        </a>
        <a
          href="/cart"
          className="ex-btn"
          onClick={(e) => {
            if (document.querySelector("#basket")) {
              e.preventDefault();
              window.dispatchEvent(new Event("drawer"));
            }
          }}
        >
          <ShoppingCart size={20} />
          <span>{t("cart")}</span>
          <b aria-live="polite">{items.reduce((a, l) => a + l.n, 0)}</b>
        </a>
      </div>
    </header>
  );
}
function Step({
  value,
  max,
  on,
  title,
}: {
  value: number;
  max: number;
  on: (n: number) => void;
  title: string;
}) {
  return (
    <div className="ex-step">
      <button
        type="button"
        disabled={value <= 1}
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
}: {
  p: Offer;
  current: number;
  add: (n: number) => void;
  detail?: boolean;
}) {
  const { c, money, groups } = useWords();
  const [quantity, set] = useState(1);
  const max = limit(p) - current,
    n = Math.max(1, Math.min(quantity, max));
  const title = c[p.id],
    url = "/products/" + p.id;
  const state =
    p.status === "expected" ? c.soon : limit(p) ? c.available : c.out;
  const photo = (
    <Image
      unoptimized
      src={"/images/" + p.photo}
      alt={title}
      width={640}
      height={440}
    />
  );
  const zoom = useRef<HTMLDialogElement>(null);
  return (
    <article className={detail ? "ex-detail" : "ex-card"}>
      <div className="ex-photo">
        {detail ? (
          <button onClick={() => zoom.current?.showModal()}>{photo}</button>
        ) : (
          <a href={url}>{photo}</a>
        )}
        <span>
          {p.cold ? <Snowflake size={15} /> : <Thermometer size={15} />}
          {p.cold ? c.frozen : c.chilled}
        </span>
      </div>
      {detail && (
        <dialog ref={zoom} className="ex-zoom">
          <button onClick={() => zoom.current?.close()} aria-label={c.close}>
            <X />
          </button>
          {photo}
        </dialog>
      )}
      <div className="ex-facts">
        <div className="ex-between">
          <small>{groups[p.group]}</small>
          <small className={limit(p) ? "ex-green" : "ex-gray"}>● {state}</small>
        </div>
        {detail ? (
          <>
            <h1>{title}</h1>
            <p>{c[p.id + "Desc"]}</p>
          </>
        ) : (
          <h3>
            <a href={url}>{title}</a>
          </h3>
        )}
        <p>
          <Package size={16} /> 1 {c.box} · {p.kg} kg {detail && " · " + p.temp}
        </p>
        <div className="ex-between ex-price">
          <strong>
            {p.cents ? money(p.cents / p.kg) : c.ask}
            {!!p.cents && <small> / kg</small>}
          </strong>
          {!!p.cents && (
            <small>
              {money(p.cents)} / {c.box}
            </small>
          )}
        </div>
        {detail && max > 0 && (
          <b>
            {n * p.kg} kg · {money(n * p.cents)}
          </b>
        )}
        <div className="ex-row">
          {max > 0 && <Step title={title} value={n} max={max} on={set} />}
          <button className="ex-btn" disabled={max <= 0} onClick={() => add(n)}>
            {max > 0 ? (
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
    </article>
  );
}
export function ExpressShop({
  offers,
  view,
  id,
}: {
  offers: Offer[];
  view: "home" | "detail" | "cart" | "checkout" | "account";
  id?: string;
}) {
  const { c, t, money, groups, locale } = useWords();
  const cart = useRecords<Line>(cartKey),
    history = useRecords<Receipt>(historyKey);
  const drawer = useRef<HTMLDialogElement>(null);
  const q = useSearchParams().get("q") || "";
  const [group, filter] = useState(0),
    [sort, order] = useState("stock"),
    [error, showError] = useState(""),
    [pending, lock] = useState(false),
    [receipt, confirm] = useState<Receipt>();
  useEffect(() => {
    const open = () => drawer.current?.showModal();
    window.addEventListener("drawer", open);
    if (location.pathname === "/cart") open();
    return () => window.removeEventListener("drawer", open);
  }, []);
  const matching = (id: string) => offers.find((p) => p.id === id);
  const lines = cart.flatMap((line) => {
    const p = matching(line.id);
    return p && Number.isSafeInteger(line.n) && line.n > 0
      ? [{ p, n: line.n }]
      : [];
  });
  const mismatch =
    lines.length !== cart.length ||
    lines.some(({ p, n }, i) => n > limit(p) || p.cents !== cart[i].cents);
  const weight = lines.reduce((a, { p, n }) => a + p.kg * n, 0),
    amount = lines.reduce((a, { p, n }) => a + p.cents * n, 0);
  function update(data: Line[]) {
    save(cartKey, data);
    sessionStorage.removeItem(cartKey);
    showError("");
  }
  function change(p: Offer, n: number) {
    update([
      ...cart.filter((l) => l.id !== p.id),
      ...(n > 0 && n <= limit(p) ? [{ id: p.id, n, cents: p.cents }] : []),
    ]);
  }
  const draw = (p: Offer, detail = false) => {
    const count = cart.find((l) => l.id === p.id)?.n || 0;
    return (
      <Card
        key={p.id}
        p={p}
        current={count}
        detail={detail}
        add={(n) => {
          change(p, count + n);
          drawer.current?.showModal();
        }}
      />
    );
  };
  const normalize = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const results = offers
    .filter(
      (p) =>
        p.status !== "withdrawn" &&
        (!group || group === p.group || group === 4 + p.cold) &&
        normalize(
          c[p.id] +
            " " +
            groups[p.group] +
            " " +
            (p.cold ? c.frozen : c.chilled),
        ).includes(normalize(q.trim())),
    )
    .sort(
      (a, b) =>
        Number(!!limit(b)) - Number(!!limit(a)) ||
        (sort === "price" ? a.cents / a.kg - b.cents / b.kg : 0),
    );
  const basket = (edit: boolean) => (
    <div className="ex-stack">
      {!cart.length && <p>{c.empty}</p>}
      {lines.map(({ p, n }) => (
        <div key={p.id} className="ex-line">
          <Image
            unoptimized
            src={"/images/" + p.photo}
            alt=""
            width={76}
            height={72}
          />
          <div>
            <b>{c[p.id]}</b>
            <p>
              {n} × {p.kg} kg · {money(p.cents * n)}
            </p>
            {edit && (
              <Step
                value={n}
                title={c[p.id]}
                max={limit(p)}
                on={(v) => change(p, v)}
              />
            )}
          </div>
          {edit && (
            <button
              aria-label={c.remove + " " + c[p.id]}
              onClick={() => change(p, 0)}
            >
              <Trash2 size={19} />
            </button>
          )}
        </div>
      ))}
      {mismatch && (
        <>
          <p role="alert">{c.changed}</p>
          <button
            className="ex-btn"
            onClick={() =>
              update(
                lines
                  .filter(({ p }) => limit(p))
                  .map(({ p, n }) => ({
                    id: p.id,
                    n: Math.min(limit(p), n),
                    cents: p.cents,
                  })),
              )
            }
          >
            {c.edit}
          </button>
        </>
      )}
      {!!lines.length && (
        <>
          <p>{c.delivery}</p>
          <div className="ex-between">
            <b>
              {c.total} · {weight} kg
            </b>
            <strong>{money(amount)}</strong>
          </div>
        </>
      )}
    </div>
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || mismatch || !cart.length) return;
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
          {l.n} × {c[l.id]}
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
  const home = view === "home" || view === "cart";
  return (
    <main className="ex ex-main">
      <div className="ex-wrap">
        {home ? (
          <>
            <section className="ex-hero">
              <Image
                unoptimized
                priority
                src="/images/captain-clean.jpg"
                alt=""
                fill
              />
              <div>
                <small>ROYAL BALTIC &nbsp; / &nbsp; HoReCa</small>
                <h1>{c.hero}</h1>
                <p>{c.sub}</p>
                <a className="ex-btn" href="#catalog">
                  {c.go}
                  <ArrowRight size={19} />
                </a>
              </div>
            </section>
            <div className="ex-perks">
              <span>
                <Package />
                {c.one}
              </span>
              <span>
                <Snowflake />
                {c.cold}
              </span>
              <span>
                <Truck />
                {c.shipping}
              </span>
              <span>
                <Fish />
                {c.pro}
              </span>
            </div>
            <section id="catalog">
              <div className="ex-between">
                <h2>{c.catalog}</h2>
                <small>{c.test}</small>
              </div>
              <div className="ex-tools">
                <div>
                  {[...groups, c.chilled, c.frozen].map((s, i) => (
                    <button
                      key={i}
                      aria-pressed={i === group}
                      onClick={() => filter(i)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <label>
                  <SlidersHorizontal size={16} />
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
              {q && (
                <Link
                  prefetch={false}
                  href="/#catalog"
                  onClick={() => filter(0)}
                  className="ex-back"
                >
                  {q} · {c.clear}
                  <X size={15} />
                </Link>
              )}
              <div className="ex-grid">
                {results.map((p) => draw(p))}{" "}
                {!q && !group && (
                  <section className="ex-chef">
                    <Image
                      src="/recipes/salmon-0.webp"
                      unoptimized
                      alt=""
                      width={520}
                      height={250}
                    />
                    <div>
                      <small>
                        <ChefHat />
                        {c.chef}
                      </small>
                      <h2>{c.salmon}</h2>
                      <p>{c.salmonDesc}</p>
                      <Link prefetch={false} href="/products/salmon">
                        {c.salmon} <ArrowRight />
                      </Link>
                    </div>
                  </section>
                )}
              </div>
              {!results.length && (
                <p>
                  {c.none} ·{" "}
                  <Link
                    prefetch={false}
                    href="/#catalog"
                    onClick={() => filter(0)}
                  >
                    {c.clear}
                  </Link>
                </p>
              )}
            </section>
          </>
        ) : (
          <>
            <div className="ex-between">
              <Link prefetch={false} className="ex-back" href="/#catalog">
                <ArrowLeft size={17} />
                {t("catalog")}
              </Link>
              <small>{c.test}</small>
            </div>
            {view === "detail" &&
              (product ? (
                <>
                  {draw(product, true)}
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
                          <select name="method" onChange={() => showError("")}>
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
            {!!lines.length && !mismatch && view !== "checkout" && (
              <a href="/checkout" className="ex-btn">
                {c.next}
                <ArrowRight size={18} />
              </a>
            )}
            {view === "checkout" && lines.length ? (
              <button
                className="ex-btn"
                onClick={() => drawer.current?.close()}
              >
                {c.next}
              </button>
            ) : home ? (
              <button onClick={() => drawer.current?.close()}>{c.back}</button>
            ) : (
              <Link prefetch={false} href="/#catalog">
                {c.back}
              </Link>
            )}
          </div>
        </dialog>
      </div>
    </main>
  );
}
