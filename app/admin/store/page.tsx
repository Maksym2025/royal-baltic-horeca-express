import {rehearsal} from "@/lib/rehearsal";
import {Editor} from "@/components/express/workspace";
import {offers, published, sharedToken} from "@/lib/server/preview-offers";
import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, Cable, PackageCheck } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { hasStoreAdmin } from "@/lib/server/store-admin-auth";
import { readPublicCatalogProjection } from "@/lib/server/public-catalog-projection";
import { storeAdminEnabled, storeAdminLogin, storeAdminProject } from "@/lib/store-admin-policy";
import { netlifyShowcase } from "@/lib/isolated-storefront";
import { labels } from "@/components/express/copy";
import { initial } from "@/lib/server/rehearsal-catalog";
import { readOwnerMerchandising } from "@/lib/server/netlify-admin";
import { logout, publishMerchandising } from "./actions";
import styles from "./store-admin.module.css";

export const metadata: Metadata = { title: "Админка магазина", robots: { index: false, follow: false } };

const russianNumber = new Intl.NumberFormat("ru");
const externalSystems = [
  ["Заказы и клиенты", "CRM / OMS", "Клиенты, статусы заказов и документы остаются в CRM."],
  ["Остатки и отгрузки", "Warehouse", "Склад и разрешение отгрузки не изменяются из этой панели."],
  ["Оплаты и счета", "Finance", "Подтверждённые суммы и счета остаются в Finance."],
];

export default async function StoreAdminPage({ searchParams }: {searchParams: Promise<{publication?: string}>}) {
  if (!storeAdminEnabled()) notFound();
  if (!(await hasStoreAdmin())) redirect(storeAdminLogin);
  if (rehearsal()) {
    if (!sharedToken()) return <Editor rows={await offers(true)} owner />;
    const { rows, etag } = await published();
    return <Editor rows={rows} owner shared etag={etag} />;
  }
  if (netlifyShowcase()) {
    const rows = await readOwnerMerchandising().catch(() => null);
    const query = await searchParams;
    return <main className={styles.shell} lang="ru"><div className={styles.frame}>
      <div className={styles.heading}><div><p className={styles.eyebrow}>HoReCa Express · Root Admin · Netlify</p><h1>Админка магазина</h1><p className={styles.description}>Публикация цен и наличия на тестовой витрине. Заказы, оплата и склад закрыты.</p></div><form action={logout}><button className={styles.button}>Выйти</button></form></div>
      <Link href="/#catalog">К витрине</Link>
      <section id="store-products"><h2 className={styles.sectionTitle}>Карточки витрины</h2>
      {query.publication === "saved" && <p role="status">Изменения сохранены.</p>}
      {query.publication === "error" && <p className={styles.error} role="alert">Изменение не сохранено или ответ не подтверждён. Проверьте текущие значения перед повтором.</p>}
      {!rows ? <p className={styles.error}>Редактор пока недоступен. Не удалось прочитать данные Supabase.</p> : <div className={styles.dashboard}>
      {initial.filter(p => p.status !== "withdrawn").map(p => {
        const row = rows.find(r => r.product_id === p.id);
        return <form key={p.id} action={publishMerchandising} className={styles.metric}>
          <div className={styles.heading}><h3><Link href={`/products/${p.id}`}>{p.sku} · {labels("ru")[p.id]}</Link></h3><p>{p.kg} кг / коробка</p></div>
          <input type="hidden" name="id" value={p.id}/><input type="hidden" name="version" value={row?.version ?? 0}/>
          <div className={styles.form}><label htmlFor={p.id+"-price"}>Цена EUR / кг (0 — по запросу)</label><input id={p.id+"-price"} name="price" inputMode="decimal" defaultValue={((row?.price_kg_cents ?? 0)/100).toFixed(2)} required/>
          <label htmlFor={p.id+"-stock"}>Витринный остаток, коробки (0 — нет в наличии; не склад)</label><input id={p.id+"-stock"} name="stock" type="number" min={0} max={10000} defaultValue={row?.display_stock ?? 0} required/><button className={styles.button}>Сохранить</button></div>
        </form>;
      })}</div>}
      </section>
    </div></main>;
  }
  const products = process.env.HORECA_CATALOG_SUPABASE_PROJECT_REF === storeAdminProject
    ? await readPublicCatalogProjection({ allowUnpublished: true }).catch(() => null) : null;
  const categories = products ? new Set(products.map(product => product.category)).size : null;
  return <main className={styles.shell} lang="ru">
    <div className={styles.frame}>
      <div className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>HoReCa Express · Root Admin{process.env.VERCEL_ENV === "production" ? "" : " · Preview"}</p>
          <h1>Админка магазина</h1>
          <p className={styles.description}>Витрина в отдельном Supabase. Заказы и оплата закрыты.</p>
        </div>
        <form action={logout}><button type="submit" className={`${styles.button} ${styles.secondary}`}>Выйти</button></form>
      </div>
      <div className={styles.layout}>
        <nav className={styles.sidebar} aria-label="Админка магазина">
          <a href="#store-overview">Обзор</a>
          <a href="#store-products">Каталог</a>
          <a href="#store-integrations">Рабочие системы</a>
          <Link href="/#catalog">К витрине</Link>
        </nav>
        <div className={styles.dashboard}>
          <section aria-labelledby="store-overview">
            <h2 className={styles.sectionTitle} id="store-overview">Обзор</h2>
            <dl className={styles.metrics}>
              <div className={styles.metric}><span className={styles.icon} aria-hidden="true"><PackageCheck /></span><dt>Карточки витрины</dt><dd>{products ? russianNumber.format(products.length) : "—"}</dd></div>
              <div className={styles.metric}><span className={styles.icon} aria-hidden="true"><Boxes /></span><dt>Категории в каталоге</dt><dd>{categories === null ? "—" : russianNumber.format(categories)}</dd></div>
              <div className={styles.metric}><span className={styles.icon} aria-hidden="true"><Cable /></span><dt>Чтение Supabase</dt><dd>{products ? "Работает" : "Недоступно"}</dd></div>
            </dl>
          </section>
          <section aria-labelledby="store-products">
            <h2 className={styles.sectionTitle} id="store-products">Карточки витрины</h2>
            {products?.length ? <div className={styles.table} tabIndex={0} role="region" aria-label="Таблица карточек витрины">
              <table><thead><tr><th scope="col">Товар</th><th scope="col">ID</th><th scope="col">Упаковка</th></tr></thead>
                <tbody>{products.map(product => <tr key={product.id}>
                  <th scope="row"><Link href={`/products/${product.id}`}>{product.translations?.ru?.title ?? product.title}</Link></th>
                  <td>{product.id}</td><td>{product.packageType || "—"}</td>
                </tr>)}</tbody>
              </table>
            </div> : <p className={styles.empty}>{products ? "Свежий каталог не содержит опубликованных карточек." : "Не удалось прочитать действующий каталог. Это не означает, что каталог пуст."}</p>}
          </section>
          <section aria-labelledby="store-integrations">
            <h2 className={styles.sectionTitle} id="store-integrations">Рабочие системы</h2>
            <dl className={styles.metrics}>{externalSystems.map(([label, system, explanation]) => <div key={system} className={styles.metric}>
              <dt>{label}</dt><dd>{system}</dd><dd className={styles.note}>{explanation}</dd>
            </div>)}</dl>
          </section>
        </div>
      </div>
    </div>
  </main>;
}
