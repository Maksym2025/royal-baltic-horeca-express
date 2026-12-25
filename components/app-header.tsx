"use client";
import Link from "next/link";
import Image from "next/image";
import {usePathname} from "next/navigation";
import {useEffect,useState} from "react";
import {Languages,UserRound,ShoppingCart,Search,LayoutGrid,ChevronDown} from "lucide-react";
import {useI18n} from "./i18n-provider";
import {isLocale,locales,languageNames} from "@/lib/i18n/dictionaries";
import {catalogCollections,catalogCollectionLabels} from "@/lib/i18n/catalog-collections";
import {useSession} from "@/lib/auth-client";
import {readShopCart} from "@/lib/shop-cart";
import {kilograms} from "@/lib/cart-math";
import type {LiveProduct} from "@/lib/live-api";
import customerAccessStyles from "./customer-access.module.css";
const copy={ru:{categories:"Категории",search:"Поиск рыбы и морепродуктов…",account:"B2B-кабинет",boxes:"ящ.",kg:"кг"},fr:{categories:"Catégories",search:"Rechercher un poisson ou un fruit de mer…",account:"Espace B2B",boxes:"colis",kg:"kg"},de:{categories:"Kategorien",search:"Fisch oder Meeresfrüchte suchen…",account:"B2B-Konto",boxes:"Kt.",kg:"kg"},en:{categories:"Categories",search:"Find fish or seafood…",account:"B2B account",boxes:"ctn",kg:"kg"},ar:{categories:"الفئات",search:"البحث عن سمك أو تقطيع…",account:"حساب الأعمال",boxes:"صناديق",kg:"كغ"}};
export function AppHeader({showcaseOnly=false,customerAccessHref}:{showcaseOnly?:boolean;customerAccessHref?:string}){
 const showcase = usePathname() === "/";
 const {locale,setLocale,t}=useI18n();const c=copy[locale];const {data:session}=useSession();const [products,setProducts]=useState<LiveProduct[]>([]);const [totals,setTotals]=useState({boxes:0,kg:0,net:0});
 useEffect(()=>{let active=true;fetch('/api/catalog').then(r=>r.ok?r.json():[]).then(p=>{if(active)setProducts(p)}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(showcaseOnly)return;const sync=()=>{const cart=readShopCart(session?.user.id||'guest');let boxes=0,kg=0,net=0;for(const p of products){const n=cart[p.id]||0;boxes+=n;kg+=n*(kilograms(p.unitWeight)||0);net+=n*p.priceNetto;}setTotals(old=>old.boxes===boxes&&old.kg===kg&&old.net===net?old:{boxes,kg,net});};sync();const timer=setInterval(sync,1000);window.addEventListener('focus',sync);return()=>{clearInterval(timer);window.removeEventListener('focus',sync)}},[showcaseOnly,session?.user.id,products]);
 return <header className={`rb-header rb-reference-header${showcase ? " rb-header-showcase" : ""}`}>
 <Link href="/" className="rb-reference-brand"><Image src="/images/brand-whale.jpg" alt="" width={40} height={40}/><span><strong>HoReCa Express</strong><small>Royal Baltic Trade</small></span></Link>
 <details className="rb-header-categories"><summary><LayoutGrid size={17} aria-hidden="true"/><span>{c.categories}</span><ChevronDown size={15} aria-hidden="true"/></summary><nav aria-label={c.categories}><Link href="/#catalog" onClick={e=>e.currentTarget.closest("details")?.removeAttribute("open")}>{t('all')}</Link>{catalogCollections.map(category=><Link key={category} href={'/?category='+category+'#catalog'} onClick={e=>e.currentTarget.closest("details")?.removeAttribute("open")}>{catalogCollectionLabels[locale][category]}</Link>)}</nav></details>
 <form action="/#catalog" method="get" className="rb-header-search" role="search"><button type="submit" aria-label={t('search')}><Search size={18} aria-hidden="true"/></button><input name="q" aria-label={t('search')} placeholder={c.search}/></form>
 <div className="rb-header-locale"><Languages size={17} aria-hidden="true"/><label><span className="sr-only">{t('language')}</span><select value={locale} onChange={e=>{if(isLocale(e.target.value))setLocale(e.target.value)}}>{locales.map(l=><option key={l} value={l} title={languageNames[l]}>{l.toUpperCase()}</option>)}</select></label><span>· € EUR</span></div>
 {customerAccessHref && <Link prefetch={false} href={customerAccessHref} className={`rb-header-account ${customerAccessStyles.headerLink}`} aria-label={t("signIn")} title={t("signIn")}><UserRound size={21} aria-hidden="true"/><span>{t("signIn")}</span></Link>}
 {!showcaseOnly && !customerAccessHref && <Link href="/account" className="rb-header-account" aria-label={c.account}><UserRound size={21} aria-hidden="true"/><span>{c.account}</span></Link>}
 {!showcaseOnly && <Link href="/cart" className="rb-header-cart" aria-label={t('cart')}><ShoppingCart size={23} aria-hidden="true"/><span><small>{totals.boxes} {c.boxes} · {Number(totals.kg.toFixed(2))} {c.kg}</small><strong>{new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(totals.net/100)}</strong></span></Link>}
 </header>;
}

