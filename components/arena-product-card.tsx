"use client";

import { useState } from "react";
import Link from "next/link";
import { Package, ShoppingBag } from "lucide-react";
import { catalogAvailable } from "@/lib/catalog-presentation";
import type { LiveProduct } from "@/lib/live-api";
import { useI18n } from "./i18n-provider";
import { shopCopy } from "./shop-copy";
import { CatalogCardAvailability, CatalogCardPrice, CatalogPhoto, CatalogPhotoBadge, CatalogStepper, CatalogStorageChips, cartonWeightLabel, productCollectionLabel } from "./catalog-card-facts";

export function ArenaProductCard({ product, title, current, ready, locked, change, row = false, displayOnly = false }: {
  product: LiveProduct; title: string; current: number; ready: boolean; locked: boolean;
  change: (product: LiveProduct, delta: number) => void; row?: boolean; displayOnly?: boolean;
}) {
  const { locale, t } = useI18n();
  const c = shopCopy[locale];
  const [selected, setSelected] = useState(1);
  const max = Number.isFinite(product.stock) ? Math.min(1000, Math.max(0, Math.floor(product.stock))) : 0;
  const boxes = Math.min(selected, Math.max(1, max));
  const photo = product.imageUrl || product.images?.[0]?.url;
  const weight = cartonWeightLabel(product.unitWeight, locale);
  const href = `/products/${product.id}`;
  const disabled = !ready || locked || max === 0;
  const available = catalogAvailable(product);
  const collection = productCollectionLabel(product, locale);
  return (
    <article className={`rb-shop-product rb-arena-card${row ? " rb-arena-row" : ""}`}>
      <Link href={href} className="rb-arena-photo" aria-label={title}>
        <CatalogPhoto title={title} src={photo} />
        <CatalogPhotoBadge product={product} />
      </Link>
      <div className="rb-arena-card-body">
        <CatalogStorageChips product={product} />
        <div className="rb-arena-card-heading">
          <h2><Link href={href}>{title}</Link></h2>
          {collection && <p>{collection}</p>}
        </div>
        <div className="rb-arena-card-meta">
          {weight && <span><Package size={14} aria-hidden="true" />{weight} · {t("perPack")}</span>}
          {available && <CatalogCardAvailability product={product} />}
        </div>
        <CatalogCardPrice product={product} />
        {!displayOnly && (available || current > 0) && <div className="rb-arena-card-actions">
          {current > 0
            ? <CatalogStepper boxes={current} onChange={(n) => change(product, n-current)} min={0} max={max} weight={product.unitWeight} disabled={!ready || locked} title={title} />
            : <CatalogStepper boxes={boxes} onChange={setSelected} max={max} weight={product.unitWeight} disabled={disabled} title={title} />}
          {current === 0 && <button type="button" className="rb-arena-button rb-add-to-cart" disabled={disabled} onClick={() => change(product, boxes)} aria-label={`${c.add}: ${title}`}>
            <ShoppingBag size={15} aria-hidden="true" />
            {available ? c.add : t("out")}
          </button>}
        </div>}
      </div>
    </article>
  );
}
