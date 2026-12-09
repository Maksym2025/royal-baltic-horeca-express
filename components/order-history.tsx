"use client";
import { Package, Repeat2 } from "lucide-react";
import { useI18n } from "./i18n-provider";
import type { LiveOrder } from "@/lib/live-api";
import styles from "./b2b-cabinet.module.css";

export function OrderHistory({
  orders,
  onRepeat,
}: {
  orders: LiveOrder[];
  onRepeat: (order: LiveOrder) => void;
}) {
  const { t, locale } = useI18n();
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const money = (n: number) => currency.format(n / 100);
  return (
    <section className={styles.cabinet}>
      <header className={styles.heading}>
        <div className={styles.identity}>
          <span className={styles.icon} aria-hidden="true"><Package size={22} /></span>
          <h1>{t("orders")}</h1>
        </div>
        <span className={styles.badge}>{new Intl.NumberFormat(locale).format(orders.length)}</span>
      </header>
      {!orders.length && (
        <div className={styles.empty}>
          <span className={styles.icon} aria-hidden="true"><Package size={20} /></span>
          <p>{t("noOrders")}</p>
        </div>
      )}
      {!!orders.length && (
        <div className={styles.orders}>
          {orders.map((o) => {
            const delivery = new Date(`${o.deliveryDate}T12:00:00`);
            return (
              <article className={styles.order} key={o.id}>
                <header className={styles.orderHead}>
                  <div className={styles.orderMeta}>
                    <span className={styles.icon} aria-hidden="true"><Package size={19} /></span>
                    <div className={styles.orderCopy}>
                      <small>{t("orderNumber")}</small>
                      <strong dir="ltr">{o.id}</strong>
                      <div className={styles.dates}>
                        <time dateTime={o.createdAt}>{new Date(o.createdAt).toLocaleDateString(locale)}</time>
                        <span>
                          {t("deliveryDate")}:{" "}
                          {Number.isFinite(delivery.getTime()) ? (
                            <time dateTime={o.deliveryDate}>{delivery.toLocaleDateString(locale)}</time>
                          ) : t("deliveryDateUnset")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={styles.badge}
                    data-tone={o.status === "delivered" ? "good" : o.status === "cancelled" ? "closed" : o.status === "pending" ? "wait" : undefined}
                  >
                    {t(`status_${o.status}`)}
                  </span>
                  <div className={styles.orderAmount}>
                    <small className={styles.muted}>{t("gross")}</small>
                    <strong>{money(o.totalAmountBrutto)}</strong>
                  </div>
                </header>

                <footer className={styles.orderFoot}>
                  <details className={styles.details}>
                    <summary>{t("details")}</summary>
                    <div className={styles.detailsContent}>
                      <div className={`rb-table-wrap ${styles.table}`} role="region" aria-label={t("products")} tabIndex={0}>
                        <table>
                          <thead>
                            <tr>
                              <th scope="col">{t("products")}</th>
                              <th scope="col">{t("quantity")}</th>
                              <th scope="col">{t("net")}</th>
                              <th scope="col">{t("vat")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {o.items.map((i) => (
                              <tr key={i.productId}>
                                <td>{i.productTitle}<small>{i.productId} · {i.packageType}</small></td>
                                <td>{i.quantity}</td>
                                <td>{money(i.priceAtMoment * i.quantity)}</td>
                                <td>{i.vatRate / 100}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p>{t("deliveryTo")}: {o.deliveryAddress}</p>
                      <p>
                        {t("payment")}:{" "}
                        {t(o.paymentMethod === "invoice" ? "invoice" : o.paymentMethod === "advance" ? "advance" : "card")}
                      </p>
                      {o.payments?.map((p, i) => <p key={i}>{t(`payment_${p.status}`)}</p>)}
                      <div className="rb-totals">
                        <span>{t("net")}<b>{money(o.totalAmountNetto)}</b></span>
                        <span>{t("vat")}<b>{money(o.totalVat)}</b></span>
                        <span>{t("gross")}<b>{money(o.totalAmountBrutto)}</b></span>
                      </div>
                    </div>
                  </details>
                  <button type="button" className="rb-secondary" onClick={() => onRepeat(o)}>
                    <Repeat2 size={16} aria-hidden="true" />
                    {t("repeat")}
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
