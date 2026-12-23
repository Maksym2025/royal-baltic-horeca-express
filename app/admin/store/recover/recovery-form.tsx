"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "../store-admin.module.css";
import { setOwnerPassword } from "./actions";
export default function RecoveryForm(){
  const token = useRef("");
  const [status,setStatus] = useState<"loading"|"ready"|"invalid"|"saving"|"error"|"done">("loading");
  useEffect(()=>{
    // Email recovery uses an HTTPS URL fragment, not a query string. Strip it immediately.
    const params = new URLSearchParams(location.hash.slice(1));
    const value = params.get("access_token") ?? "";
    if(location.hash) history.replaceState(history.state,"",location.pathname);
    if(token.current){setStatus("ready");return;}
    if(params.get("type")!=="recovery" || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value) || value.length>3800){setStatus("invalid");return;}
    token.current=value;setStatus("ready");
  },[]);
  return <main className={styles.shell} lang="ru"><section className={styles.login} aria-labelledby="root-reset">
    <p className={styles.eyebrow}>HoReCa Express · Royal Baltic Trade</p>
    <h1 id="root-reset">Новый пароль владельца</h1>
    <p className={styles.description}>Только тестовая админка. Пароль CRM и базы данных не меняется.</p>
    {status==="invalid"&&<p role="alert">Откройте свежую ссылку восстановления из письма Supabase.</p>}
    {status==="error"&&<p role="alert">Пароль не изменён. Убедитесь, что ссылка свежая, пароли совпадают и не короче 14 символов.</p>}
    {status==="done"&&<p role="status">Пароль установлен. Войдите с новым паролем.</p>}
    {["ready","saving","error"].includes(status)&&<form className={styles.form} onSubmit={async(e)=>{
      e.preventDefault();if(!token.current||status==="saving")return;
      const form=e.currentTarget;const f=new FormData(form);const password=String(f.get("password")??"");const repeat=String(f.get("repeat")??"");
      if(password!==repeat){setStatus("error");return;}setStatus("saving");
      try {const ok=await setOwnerPassword(token.current,password,repeat);if(ok){token.current="";form.reset();setStatus("done");}else setStatus("error");}catch{setStatus("error");}
    }}>
      <label htmlFor="new-password">Новый пароль (от 14 символов)</label><input id="new-password" name="password" type="password" autoComplete="new-password" minLength={14} maxLength={128} required/>
      <label htmlFor="repeat-password">Повторите пароль</label><input id="repeat-password" name="repeat" type="password" autoComplete="new-password" minLength={14} maxLength={128} required/>
      <button className={styles.button} disabled={status==="saving"}>Установить пароль</button>
    </form>}
    <Link href="/admin/store/login">Вернуться к входу</Link>
  </section></main>;
}
