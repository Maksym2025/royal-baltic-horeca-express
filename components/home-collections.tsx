"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import type { ContentItem } from "@/lib/server/content";
import type { LiveProduct } from "@/lib/live-api";
import { catalogAvailable } from "@/lib/catalog-presentation";
import { useI18n } from "./i18n-provider";
import { designCopy } from "./design-copy";
import { CatalogPhoto } from "./catalog-card-facts";

export const showcaseCopy = {
  fr: { waiting: "Produits en attente de réapprovisionnement", recommended: "Sélection recommandée", weekly: "Sélection de la semaine" },
  en: { waiting: "Awaiting restock", recommended: "Recommended products", weekly: "This week’s selection" },
  de: { waiting: "Produkte in Erwartung neuer Ware", recommended: "Empfohlene Produkte", weekly: "Auswahl der Woche" },
  ru: { waiting: "Товары в ожидании поступления", recommended: "Рекомендованные товары", weekly: "Подборка недели" },
  ar: { waiting: "منتجات بانتظار إعادة التوريد", recommended: "منتجات موصى بها", weekly: "مختارات الأسبوع" },
};

export function HomeGroups() {
  const { locale } = useI18n();
  const c = designCopy[locale];
  return <nav className="market-range rb-showcase-groups" aria-label={c.selection}>
    {(["salmon", "seafood", "whitefish", "roe"] as const).map((group, i) =>
      <Link href={`/?category=${group}#catalog`} key={group}>
        <Image src={`/images/product-${i}.jpg`} alt="" width={360} height={180} />
        <span>{c[group]} <ArrowUpRight size={16} aria-hidden="true" /></span>
      </Link>
    )}
  </nav>;
}

export function useHomeCollections(enabled: boolean) {
  const [blocks, setBlocks] = useState<ContentItem[]>([]);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch("/api/content", { signal: controller.signal }).then(r => r.ok ? r.json() : [])
      .then((items: ContentItem[]) => { if (!controller.signal.aborted) setBlocks(items.filter(item => item.kind === "block")); })
      .catch(() => { /* Catalog remains independently usable. */ });
    return () => controller.abort();
  }, [enabled]);
  return blocks;
}

export function HomeCollection({ slug, products, blocks }: {
  slug: "weekly" | "chef"; products: LiveProduct[]; blocks: ContentItem[];
}) {
  const { locale, t } = useI18n();
  const ids = blocks.find(item => item.slug === slug)?.settings.productIds || [];
  const byId = new Map(products.map(product => [product.id, product]));
  const selected = [...new Set(ids)].map(id => byId.get(id)).filter((p): p is LiveProduct => !!p).slice(0, 4);
  if (!selected.length) return null;
  return <section className={`rb-home-curation rb-home-curation-${slug}`} aria-labelledby={`home-${slug}`}>
    <div className="rb-home-curation-inner">
      <h2 id={`home-${slug}`}>{showcaseCopy[locale][slug === "chef" ? "recommended" : "weekly"]}</h2>
      <ul>{selected.map(p => {
        const title = p.translations?.[locale]?.title || p.title;
        const photo = p.imageUrl || p.images?.[0]?.url;
        return <li key={p.id}><Link href={`/products/${p.id}`}>
          {photo && <span className="rb-curation-thumb"><CatalogPhoto title={title} src={photo} size="thumb" /></span>}
          <span><strong>{title}</strong>{!catalogAvailable(p) && <small>{t("out")}</small>}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link></li>;
      })}</ul>
    </div>
  </section>;
}
