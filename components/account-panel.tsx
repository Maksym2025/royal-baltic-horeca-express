"use client";
import { Building2, ContactRound } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useI18n } from "./i18n-provider";
import { apiJson, HttpError, type LiveCompany } from "@/lib/live-api";
import styles from "./b2b-cabinet.module.css";

export function AccountPanel({
  company,
  onSave,
  editable,
}: {
  company: LiveCompany;
  editable: boolean;
  onSave: (company: LiveCompany) => void;
}) {
  const { t, locale } = useI18n();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const approvalTone =
    company.approvalStatus === "APPROVED" && company.verified
      ? "good"
      : company.approvalStatus === "PENDING" || company.approvalStatus === "APPROVED"
        ? "wait"
        : "closed";

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editable) return;
    setBusy(true);
    setNotice("");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    try {
      onSave(
        await apiJson<LiveCompany>("/api/profile", {
          method: "PATCH",
          body: JSON.stringify(body),
        }),
      );
      setNotice(t("saved"));
    } catch (error) {
      // The unified CRM owns verified company settings; surface that policy
      // rather than implying this failure is a network error or a saved edit.
      setNotice(error instanceof HttpError && error.status === 409 ? t("contactSupport") : t("error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.cabinet}>
      <header className={styles.heading}>
        <div className={styles.identity}>
          <span className={styles.icon} aria-hidden="true"><Building2 size={22} /></span>
          <div>
            <span className="rb-eyebrow">{t("account")}</span>
            <h1>{company.name}</h1>
            <p>{t("profileIntro")}</p>
          </div>
        </div>
        <span className={styles.badge} data-tone={approvalTone}>
          {t(`approval_${company.approvalStatus}`)}
        </span>
      </header>
      <div className={styles.columns}>
        <section className={styles.card}>
          <h2>{t("legalDetails")}</h2>
          <dl className={styles.data}>
            <div><dt>{t("companyName")}</dt><dd>{company.name}</dd></div>
            <div><dt>{t("vatNumber")}</dt><dd dir="ltr">{company.vatNumber}</dd></div>
            <div>
              <dt>{t("registered")}</dt>
              <dd>{new Date(company.createdAt).toLocaleDateString(locale)}</dd>
            </div>
            <div>
              <dt>{t("paymentTerms")}</dt>
              <dd>{t(company.paymentTerms === "INVOICE_7_DAYS" ? "invoice" : "card")}</dd>
            </div>
          </dl>
          <p className={styles.muted}>{t("legalNote")}</p>
        </section>

        {!editable ? (
          <section className={styles.card}>
            <div className={styles.cardHeading}>
              <span className={styles.icon} aria-hidden="true"><ContactRound size={20} /></span>
              <h2>{t("company")}</h2>
            </div>
            <dl className={styles.data}>
              <div><dt>{t("contactPerson")}</dt><dd>{company.contactPerson || "—"}</dd></div>
              <div><dt>{t("email")}</dt><dd dir="ltr">{company.email}</dd></div>
              <div><dt>{t("phone")}</dt><dd dir="ltr">{company.phone || "—"}</dd></div>
              <div><dt id="delivery">{t("delivery")}</dt><dd>{company.address}</dd></div>
              <div><dt id="billing">{t("billingAddress")}</dt><dd>{company.billingAddress || company.address}</dd></div>
            </dl>
            <p className={styles.muted}>{t("contactSupport")}</p>
          </section>
        ) : <form className={`${styles.card} ${styles.form}`} onSubmit={save} aria-busy={busy}>
          <section className={styles.section}>
            <div className={styles.cardHeading}>
              <span className={styles.icon} aria-hidden="true"><ContactRound size={20} /></span>
              <h2>{t("company")}</h2>
            </div>
            <div className={styles.fields}>
              <label>
                {t("contactPerson")}
                <input name="contactPerson" defaultValue={company.contactPerson || ""} required maxLength={160} />
              </label>
              <label>
                {t("email")}
                <input name="email" type="email" defaultValue={company.email} required />
              </label>
              <label>
                {t("phone")}
                <input name="phone" type="tel" defaultValue={company.phone || ""} maxLength={60} />
              </label>
            </div>
          </section>
          <section className={styles.section}>
            <h2 id="delivery">{t("delivery")}</h2>
            <label>
              {t("address")}
              <textarea name="address" defaultValue={company.address} required minLength={5} maxLength={500} />
            </label>
          </section>
          <section className={styles.section}>
            <h2 id="billing">{t("billing")}</h2>
            <label>
              {t("billingAddress")}
              <textarea
                name="billingAddress"
                defaultValue={company.billingAddress || company.address}
                required minLength={5} maxLength={500}
              />
            </label>
          </section>
          <div className={styles.formActions}>
            <button type="submit" className="rb-primary" disabled={busy}>
              {t(busy ? "sending" : "save")}
            </button>
            {notice && <p role="status">{notice}</p>}
          </div>
        </form>}
      </div>
    </section>
  );
}
