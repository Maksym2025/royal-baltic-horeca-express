"use client";
import { useEffect, useState, useCallback } from "react";
import { catalogAvailable } from "@/lib/catalog-presentation";
import { ArenaProductCard } from "./arena-product-card";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DeliveryCountryBanner } from "./delivery-country-banner";
import { CatalogFilterPanel, catalogToolbarCopy } from "./catalog-filter-panel";
import { facetGroups, facetOptions, matchesFacets, matchesCatalogCategory, matchesCatalogQuery, productFacets, type FacetGroup, type FacetSelection, type FacetValue } from "@/lib/catalog-facets";
import {
  Search,
  ShoppingCart,
  ArrowRight,
  LayoutGrid,
  List,
  Package,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { type LiveProduct } from "@/lib/live-api";
import { readShopCart, cartKey, type ShopCart } from "@/lib/shop-cart";
import {
  productStorage,
} from "@/lib/product-storage";
import { useI18n } from "./i18n-provider";
import { HomeCollection, HomeGroups, showcaseCopy, useHomeCollections } from "./home-collections";
import { shopCopy } from "./shop-copy";
import { CatalogRecentlyViewed } from "./recently-viewed";
export function Storefront({
  featured = false,
  basket = false,
  selection,
  anchor,
  showcase = false,
}: {
  featured?: boolean;
  basket?: boolean;
  selection?: string[];
  anchor?: string;
  showcase?: boolean;
}) {
  const { t, locale } = useI18n();
  const c = shopCopy[locale];
  const { data: session, isPending } = useSession();
  const userId = session?.user.id || "guest";
  const [products, setProducts] = useState<LiveProduct[]>([]);
  const [cart, setCart] = useState<ShopCart>({});
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [facets, setFacets] = useState<FacetSelection>({});
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const [manualQuery, setManualQuery] = useState<{ searchKey: string; value: string }>();
  const [categoryResetKey, setCategoryResetKey] = useState<string>();
  const category = categoryResetKey === searchKey ? "" : searchParams.get("category") ?? "";
  const query = manualQuery?.searchKey === searchKey ? manualQuery.value : searchParams.get("q") ?? "";
  const setQuery = (value: string) => setManualQuery({ searchKey, value });
  const [view, setView] = useState<"grid" | "quick">("grid");
  const toolbar = catalogToolbarCopy[locale];
  const [sort, setSort] = useState("name");
  const [notice, setNotice] = useState("");
  const blocks = useHomeCollections(showcase);
  const Heading = showcase ? "h2" : "h1";
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/catalog", { cache: "no-store" });
      if (!response.ok) throw new Error("catalog");
      setProducts(await response.json() as LiveProduct[]);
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
      matchesCatalogCategory(p, category) &&
      matchesCatalogQuery(p, query),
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
  const availableItems = showcase ? shown.filter(catalogAvailable) : shown;
  const waitingItems = showcase ? shown.filter(p => !catalogAvailable(p)) : [];
  const gridClass = view === "quick" && !featured && !basket ? "rb-shop-grid rb-quick-list" : "rb-shop-grid";
  const cards = (items: LiveProduct[]) => <div className={gridClass}>
    {items.map(p => <ArenaProductCard key={p.id} product={p} title={title(p)} current={cart[p.id] || 0}
      ready={ready} locked={locked} change={change} row={view === "quick" && !featured && !basket} displayOnly={showcase} />)}
  </div>;
  return (
    <>
    {showcase && <><HomeCollection slug="weekly" products={products} blocks={blocks} /><HomeGroups /></>}
    <section id={anchor} className={`rb-store${featured ? " rb-store-featured" : ""}`}>
      {!featured && (
        <>
          <div className="rb-section-heading">
            <div>
              <p className="rb-eyebrow">ROYAL BALTIC · HORECA EXPRESS</p>
              <Heading>{t(basket ? "cart" : "catalog")}</Heading>
            </div>
            {!showcase && <Link href={basket ? "/live" : "/cart"} className="rb-secondary">
              <ShoppingCart size={20} />
              {basket ? c.continue : c.viewCart} · {count}
            </Link>}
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
          <Link href="/live">{c.continue} <ArrowRight size={16} aria-hidden="true" className="inline-block align-middle" /></Link>
        </div>
      ) : !basket ? (
        <>
          <label className="rb-search">
            <Search size={21} aria-hidden="true" />
            <span className="sr-only">{toolbar.search}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={toolbar.search}
            />
          </label>
          <CatalogFilterPanel locale={locale} selected={facets} counts={counts} resultCount={filtered.length}
            toggle={toggleFacet} hasFilters={Boolean(query || category || facetGroups.some((group) => facets[group]?.length))}
            clear={() => { setFacets({}); setCategoryResetKey(searchKey); setQuery(""); }} />
          <DeliveryCountryBanner />
          <label className="market-sort">{toolbar.sort} <select aria-label={toolbar.sort} value={sort} onChange={e=>setSort(e.target.value)}><option value="name">{toolbar.sortName}</option><option value="price">{toolbar.sortPrice}</option></select></label>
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
      {!showcase && locked && (
        <p className="rb-warning" role="status">
          {t("orderLocked")} <Link href="/checkout">{c.checkout}</Link>
        </p>
      )}
      <p className="sr-only" role="status">
        {notice}
      </p>
      {!featured && !basket && <div className="rb-view-switch" role="group" aria-label={t("catalog")}>
        {(["grid", "quick"] as const).map((mode, i) => <button key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)}>{mode === "grid" ? <LayoutGrid size={16} aria-hidden="true"/> : <List size={16} aria-hidden="true"/>}{toolbar.view[i]}</button>)}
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
        <>
          {availableItems.length > 0 && cards(availableItems)}
          {waitingItems.length > 0 && <section className="rb-showcase-waiting" aria-labelledby="waiting-products">
            <h3 id="waiting-products">{showcaseCopy[locale].waiting}</h3>
            {cards(waitingItems)}
          </section>}
        </>
      )}
      {!loading && !error && !shown.length && (
        <p className="rb-empty">
          {t(
            basket ? "emptyCart" : products.length ? "noMatches" : "noProducts",
          )}
        </p>
      )}
      {!showcase && !featured && count > 0 && (
        <aside className="rb-shop-basket" aria-label={t("cart")}>
          <div>
            <ShoppingCart size={22} />
            <span>
              {c.box}: {count}
            </span>
            <strong>
              {money(net)} <small>{t("net")}</small>
            </strong>
          </div>
          <Link href={basket ? "/checkout" : "/cart"} className="rb-primary">
            {basket ? c.checkout : c.viewCart} <ArrowRight size={16} aria-hidden="true" className="inline-block align-middle" />
          </Link>
        </aside>
      )}
    </section>
    {showcase && <HomeCollection slug="chef" products={products} blocks={blocks} />}
    {!loading && !error && !featured && !basket && <CatalogRecentlyViewed products={products} inCart={Object.keys(cart).filter(id => cart[id] > 0)}/>}
    </>
  );
}

