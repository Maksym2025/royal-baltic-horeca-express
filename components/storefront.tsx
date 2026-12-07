"use client";
import { useEffect, useState, useCallback, useSyncExternalStore } from "react";
import { catalogAvailable } from "@/lib/catalog-presentation";
import { CatalogCardAvailability, CatalogCardPrice, cartonWeightLabel } from "./catalog-card-facts";
import Link from "next/link";
import Image from "next/image";
import { DeliveryCountryBanner } from "./delivery-country-banner";
import { CatalogFilterPanel } from "./catalog-filter-panel";
import { facetGroups, facetOptions, matchesFacets, productFacets, type FacetGroup, type FacetSelection, type FacetValue } from "@/lib/catalog-facets";
import {
  Plus,
  Minus,
  Search,
  ShoppingBag,
  Package,
  Fish,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { type LiveProduct, type LiveCategory } from "@/lib/live-api";
import { readShopCart, cartKey, type ShopCart } from "@/lib/shop-cart";
import {
  productStorage,
  productDescription,
} from "@/lib/product-storage";
import { useI18n } from "./i18n-provider";
import { shopCopy } from "./shop-copy";
const subscribeToSearch = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const getBrowserSearch = () => window.location.search;
const getServerSearch = () => "";

export function Storefront({
  featured = false,
  basket = false,
  selection,
}: {
  featured?: boolean;
  basket?: boolean;
  selection?: string[];
}) {
  const { t, locale } = useI18n();
  const c = shopCopy[locale];
  const { data: session, isPending } = useSession();
  const userId = session?.user.id || "guest";
  const [products, setProducts] = useState<LiveProduct[]>([]);
  const [categories, setCategories] = useState<LiveCategory[]>([]);
  const [cart, setCart] = useState<ShopCart>({});
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [facets, setFacets] = useState<FacetSelection>({});
  const search = useSyncExternalStore(subscribeToSearch, getBrowserSearch, getServerSearch);
  const searchParams = new URLSearchParams(search);
  const [manualCategory, setCategory] = useState<string>();
  const [manualQuery, setQuery] = useState<string>();
  const category = manualCategory ?? searchParams.get("category") ?? "";
  const query = manualQuery ?? searchParams.get("q") ?? "";
  const [view, setView] = useState<"grid" | "quick">("grid");
  const viewLabels = locale === "ru" ? ["Плитка", "Быстрый заказ"] : locale === "fr" ? ["Grille", "Commande rapide"] : locale === "de" ? ["Kacheln", "Schnellbestellung"] : ["Grid", "Quick order"];
  const [sort, setSort] = useState("name");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const [p, cat] = await Promise.all([
        fetch("/api/catalog").then(async r => { if (!r.ok) throw new Error("catalog"); return await r.json() as LiveProduct[]; }),
        Promise.resolve([] as LiveCategory[]),
      ]);
      setProducts(p);
      setCategories(cat.length ? cat : [...new Set(p.map(x => x.category))].map(id => ({id,name:id,active:true,translations:{}})));
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    // Synchronize the catalog with the external API on initial mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  useEffect(() => {
    if (isPending) return;
    const restore = () => {
      setCart(readShopCart(userId));
      try {
        setLocked(!!sessionStorage.getItem(`rb-pending-${userId}`));
      } catch {
        setLocked(false);
      }
      setReady(true);
    };
    restore();
  }, [isPending, userId]);
  function change(p: LiveProduct, delta: number) {
    if (!ready || locked) return;
    setCart((current) => {
      const next = {
        ...current,
        [p.id]: Math.max(
          0,
          Math.min(1000, p.stock, (current[p.id] || 0) + delta),
        ),
      };
      try {
        sessionStorage.setItem(cartKey(userId), JSON.stringify(next));
      } catch {
        /* In-memory basket remains usable. */
      }
      return next;
    });
    if (delta > 0) setNotice(`${c.added}: ${title(p)}`);
  }
  const title = (p: LiveProduct) => p.translations?.[locale]?.title || p.title;
  const money = (n: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(n / 100);
  const candidates = products.filter(
    (p) =>
      (!selection || selection.includes(p.id)) &&
      (!basket || (cart[p.id] || 0) > 0) &&
      (!category || p.category === category) &&
      `${title(p)} ${p.id} ${p.species||""} ${p.description||""}`
        .toLocaleLowerCase(locale)
        .includes(query.trim().toLocaleLowerCase(locale)),
  );
  const annotated = candidates.map((product) => ({ product, facets: productFacets(product, productStorage(product)) }));
  const filtered = annotated.filter((item) => matchesFacets(item.facets, facets)).map((item) => item.product);
  const counts: Partial<Record<FacetValue, number>> = {};
  if (!featured && !basket) {
    for (const group of facetGroups) {
      const peers = annotated.filter((item) => matchesFacets(item.facets, facets, group));
      for (const value of facetOptions[group]) counts[value] = peers.filter((item) => item.facets[group]?.includes(value)).length;
    }
  }
  function toggleFacet(group: FacetGroup, value: FacetValue) {
    setFacets((current) => {
      const items = current[group] ?? [];
      return { ...current, [group]: items.includes(value) ? items.filter((item) => item !== value) : [...items, value] };
    });
  }
  filtered.sort((a,b) => Number(catalogAvailable(b)) - Number(catalogAvailable(a)) || (sort === "price" ? a.priceNetto-b.priceNetto : title(a).localeCompare(title(b),locale)));
  const shown = featured ? filtered.slice(0, 4) : filtered;
  const lines = products.filter((p) => (cart[p.id] || 0) > 0);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const net = lines.reduce((n, p) => n + p.priceNetto * cart[p.id], 0);
  return (
    <section className={`rb-store${featured ? " rb-store-featured" : ""}`}>
      {!featured && (
        <>
          <div className="rb-section-heading">
            <div>
              <p className="rb-eyebrow">ROYAL BALTIC · HORECA EXPRESS</p>
              <h1>{t(basket ? "cart" : "catalog")}</h1>
            </div>
            <Link href={basket ? "/live" : "/cart"} className="rb-secondary">
              <ShoppingBag size={20} />
              {basket ? c.continue : c.viewCart} · {count}
            </Link>
          </div>
          <div className="rb-store-usps">
            <span>
              <Package size={20} />
              {c.boxes}
            </span>
          </div>
        </>
      )}
      {featured ? (
        <div className="rb-home-heading">
          <h2>{t("catalog")}</h2>
          <Link href="/live">{c.continue} →</Link>
        </div>
      ) : !basket ? (
        <>
          <label className="rb-search">
            <Search size={21} aria-hidden="true" />
            <span className="sr-only">{t("search")}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("search")}
            />
          </label>
          <CatalogFilterPanel locale={locale} selected={facets} counts={counts} resultCount={filtered.length}
            toggle={toggleFacet} hasFilters={Boolean(query || category || facetGroups.some((group) => facets[group]?.length))}
            clear={() => { setFacets({}); setCategory(""); setQuery(""); }} />
          <DeliveryCountryBanner />
          <label className="market-sort">{t("catalog")} <select aria-label={t("catalog")} value={sort} onChange={e=>setSort(e.target.value)}><option value="name">A → Z</option><option value="price">€ ↑</option></select></label>
          <div className="rb-categories" aria-label={t("all")}>
            <button
              className={!category ? "active" : ""}
              aria-pressed={!category}
              onClick={() => setCategory("")}
            >
              {t("all")}
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={category === cat.id ? "active" : ""}
                aria-pressed={category === cat.id}
                onClick={() => setCategory(cat.id)}
              >
                {cat.translations?.[locale] || cat.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button
          className="rb-text-button"
          disabled={locked}
          onClick={() => {
            if (locked) return;
            setCart({});
            try {
              sessionStorage.setItem(cartKey(userId), "{}");
            } catch {}
          }}
        >
          {t("clear")}
        </button>
      )}
      {locked && (
        <p className="rb-warning" role="status">
          {t("orderLocked")} <Link href="/checkout">{c.checkout}</Link>
        </p>
      )}
      <p className="sr-only" role="status">
        {notice}
      </p>
      {!featured && !basket && <div className="rb-view-switch" role="group" aria-label={t("catalog")}>
        {(["grid", "quick"] as const).map((mode, i) => <button key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)}>{viewLabels[i]}</button>)}
      </div>}
      {loading ? (
        <div className="rb-store-loading" role="status">
          {t("loading")}
        </div>
      ) : error ? (
        <div className="rb-error" role="alert">
          {t("error")}{" "}
          <button
            onClick={() => {
              setLoading(true);
              void load();
            }}
          >
            {t("retry")}
          </button>
        </div>
      ) : (
        <div className={view === "quick" && !featured && !basket ? "rb-shop-grid rb-quick-list" : "rb-shop-grid"}>
          {shown.map((p) => {
            const state = productStorage(p);
            const photo = p.imageUrl || p.images?.[0]?.url;
            const weight = cartonWeightLabel(p.unitWeight, locale);
            const description = productDescription(p.translations?.[locale]?.description || p.description);
            const qty = cart[p.id] || 0;
            return (
              <article className="rb-shop-product" key={p.id}>
                <Link href={`/products/${p.id}`} className="rb-shop-photo" aria-label={title(p)}>
                  {photo ? (
                    <Image src={photo} alt={title(p)} width={640} height={480} unoptimized />
                  ) : <Fish size={48} aria-hidden="true" />}
                  {state !== "unspecified" && (
                    <span className={`rb-shop-condition rb-shop-condition--${state}`}>
                      {state === "chilled" ? c.chilled : c.frozen}
                    </span>
                  )}
                </Link>
                <div className="rb-shop-product-body">
                  {p.species && <small className="rb-card-species">{p.species}</small>}
                  <h2><Link href={`/products/${p.id}`}>{title(p)}</Link></h2>
                  {weight && <p className="rb-card-weight"><Package size={15} aria-hidden="true" />{weight} · {t("perPack")}</p>}
                  {description && <p className="rb-shop-description">{description}</p>}
                  <CatalogCardAvailability product={p} />
                  <CatalogCardPrice product={p} />
                  {qty > 0 ? (
                    <div className="rb-shop-in-basket">
                      <div className="rb-quantity">
                        <button
                          disabled={!ready || locked}
                          aria-label={`${t("remove")} ${title(p)}`}
                          onClick={() => change(p, -1)}
                        >
                          <Minus size={18} />
                        </button>
                        <output aria-label={`${c.box} ${title(p)}`}>
                          {qty}
                        </output>
                        <button
                          disabled={
                            !ready || locked || qty >= Math.min(p.stock, 1000)
                          }
                          aria-label={`${t("add")} ${title(p)}`}
                          onClick={() => change(p, 1)}
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                      <span>{c.box}</span>
                    </div>
                  ) : (
                    <button
                      className="rb-primary rb-add-to-cart"
                      disabled={!ready || locked || p.stock === 0}
                      onClick={() => change(p, 1)}
                      aria-label={`${c.add}: ${title(p)}`}
                    >
                      <ShoppingBag size={19} />
                      {c.add}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {!loading && !error && !shown.length && (
        <p className="rb-empty">
          {t(
            basket ? "emptyCart" : products.length ? "noMatches" : "noProducts",
          )}
        </p>
      )}
      {!featured && count > 0 && (
        <aside className="rb-shop-basket" aria-label={t("cart")}>
          <div>
            <ShoppingBag size={22} />
            <span>
              {c.box}: {count}
            </span>
            <strong>
              {money(net)} <small>{t("net")}</small>
            </strong>
          </div>
          <Link href={basket ? "/checkout" : "/cart"} className="rb-primary">
            {basket ? c.checkout : c.viewCart} →
          </Link>
        </aside>
      )}
    </section>
  );
}

