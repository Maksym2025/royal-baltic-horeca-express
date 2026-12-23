import {netlifyShowcase} from "@/lib/isolated-storefront";
import {rehearsal} from "@/lib/rehearsal";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { hasStoreAdmin, hasStoreAdminPending, storeAdminSettings } from "@/lib/server/store-admin-auth";
import { storeAdminEnabled, storeAdminHome, storeAdminLogin } from "@/lib/store-admin-policy";
import { login, verify } from "../actions";
import styles from "../store-admin.module.css";

export const metadata: Metadata = { title: "Вход Root Admin", robots: { index: false, follow: false } };

export default async function StoreAdminSignIn({ searchParams }: { searchParams: Promise<{ error?: string; step?: string }> }) {
  if (!storeAdminEnabled() && !netlifyShowcase()) notFound();
  if (await hasStoreAdmin()) redirect(storeAdminHome);
  const config = storeAdminSettings();
  const query = await searchParams;
  const mfa = query.step === "mfa" && await hasStoreAdminPending();
  return <main className={styles.shell} lang="ru">
    <section className={styles.login} aria-labelledby="root-sign-in">
      <div>
        <p className={styles.eyebrow}>HoReCa Express · Royal Baltic Trade</p>
        <h1 id="root-sign-in">Вход Root Admin</h1>
        <p className={styles.description}>Отдельный вход владельца. Покупатели не получают доступ к панели.</p>
      </div>
      {rehearsal()&&<Link className={styles.button} href="/admin/store/preview">Открыть панель тестового магазина</Link>}
      {!config ? <p className={styles.error}>{netlifyShowcase() ? "Тестовая панель подготовлена. Вход владельца будет доступен после завершения настройки двухфакторной защиты." : "Вход ещё не настроен в этой среде."}</p> : <>
        {query.error === "1" && <p className={styles.error} role="alert">Вход не подтверждён. Проверьте данные и повторите попытку.</p>}
        {mfa ? <form action={verify} className={styles.form}>
          <label htmlFor="root-code">Код из приложения-аутентификатора</label>
          <input id="root-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
          <button type="submit" className={styles.button}>Подтвердить вход</button>
          <Link href={storeAdminLogin}>Начать вход заново</Link>
        </form> : <form action={login} className={styles.form}>
          <label htmlFor="root-password">Пароль владельца HoReCa Express</label>
          <input id="root-password" name="password" type="password" autoComplete="current-password" maxLength={512} required />
          <button type="submit" className={styles.button}>Продолжить</button>
        </form>}
      </>}
      <Link href="/#catalog">Вернуться на витрину</Link>
    </section>
  </main>;
}
