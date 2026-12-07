"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {Fish,ShoppingBag} from 'lucide-react';
import {kilograms,remainingCartons} from '@/lib/cart-math';
import {useSession} from '@/lib/auth-client';
import type {LiveProduct} from '@/lib/live-api';
import {catalogAvailability,fetchCatalogDetail} from '@/lib/catalog-presentation';
import {readShopCart,cartKey} from '@/lib/shop-cart';
import {useI18n} from './i18n-provider';
import {shopCopy} from './shop-copy';
export function ProductDetail({id}:{id:string}){
 const {locale,t}=useI18n(),c=shopCopy[locale];const {data:session,isPending}=useSession();const [photo,setPhoto]=useState(0);const [quantity,setQuantity]=useState(1),[added,setAdded]=useState(false),[cartFailed,setFailed]=useState(false),[locked,setLocked]=useState(false);
 const userId=session?.user?.id;
 const requestKey=JSON.stringify([id,userId??null]);
 const [result,setResult]=useState<{key:string;product:LiveProduct|null;failed:boolean}|null>(null);
 const current=result?.key===requestKey?result:null;
 const product=current?.product??null;
 const failed=(current?.failed??false)||cartFailed;
 useEffect(()=>{
   if(isPending)return;
   const controller=new AbortController();
   fetchCatalogDetail(id,Boolean(userId),controller.signal)
     .then(product=>{if(!controller.signal.aborted)setResult({key:requestKey,product,failed:false});})
     .catch(()=>{if(!controller.signal.aborted)setResult({key:requestKey,product:null,failed:true});});
   return()=>controller.abort();
 },[id,isPending,requestKey,userId]);
 const money=(n:number)=>new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format(n/100);
 if(!current||isPending)return <main className="rb-state" role="status">{t('loading')}</main>;
 if(!product)return <main className="rb-state"><h1>{t(failed?'error':'noProducts')}</h1><Link href="/live">{c.continue}</Link></main>;
 const photos=product.images?.length?product.images.map(i=>i.url):product.imageUrl?[product.imageUrl]:[];
 const p=product,title=p.translations?.[locale]?.title||p.title,kg=kilograms(p.unitWeight);
 function add(){if(!product||isPending)return;const uid=session?.user.id||'guest';try{if(sessionStorage.getItem(`rb-pending-${uid}`)){setLocked(true);return;}const cart=readShopCart(uid);const room=remainingCartons(product.stock,cart[id]||0);if(quantity>room){setFailed(true);setAdded(false);return;}cart[id]=(cart[id]||0)+quantity;setFailed(false);sessionStorage.setItem(cartKey(uid),JSON.stringify(cart));setAdded(true);}catch{setFailed(true)}}
 return <main className="market-detail"><Link href="/live">← {t('catalog')}</Link><div className="market-detail-grid"><div><div className="market-detail-photo">{photos.length?<Image src={photos[photo]||photos[0]} alt={title} width={720} height={600} unoptimized/>:<Fish size={90} aria-label={title}/>}</div>{photos.length>1&&<div className="market-photo-thumbs">{photos.map((url,index)=><button key={url} type="button" aria-label={`${title} · ${index+1}`} aria-pressed={photo===index} onClick={()=>setPhoto(index)}><Image src={url} alt="" width={96} height={80} unoptimized/></button>)}</div>}</div><section><p className="rb-eyebrow">ROYAL BALTIC · {p.species}</p><h1>{title}</h1><p className="market-detail-price">{p.priceNetto>0?money(p.priceNetto):(locale==='ru'?'Цена уточняется':locale==='de'?'Preis auf Anfrage':locale==='fr'?'Prix sur demande':'Price on request')} <small>{t('net')}</small></p><p>{p.packageType}{p.priceNetto>0&&kg!==null&&<> · {money(p.priceNetto/kg)}/kg</>}</p><p>{t(catalogAvailability(p))}</p><div className="market-calculator"><label>{c.box}<input type="number" min={1} max={Math.min(1000,p.stock)||1} step={1} value={quantity} onChange={e=>{setQuantity(Math.max(1,Math.min(1000,p.stock||1,Math.trunc(Number(e.target.value)||1))));setAdded(false)}}/></label><output aria-live="polite">{p.priceNetto>0?money(quantity*p.priceNetto):(locale==='ru'?'Цена уточняется':locale==='de'?'Preis auf Anfrage':locale==='fr'?'Prix sur demande':'Price on request')} {t('net')}{kg!==null&&<> · {quantity*kg} kg</>}</output><button className="rb-primary" disabled={isPending||p.stock<1||locked} onClick={add}><ShoppingBag size={18}/>{added?c.added:c.add}</button>{added&&<Link className="rb-secondary" href="/cart">{c.viewCart} →</Link>}{locked&&<p role="alert">{t('orderLocked')} <Link href="/checkout">{c.checkout}</Link></p>}{failed&&<p role="alert">{t('error')}</p>}</div><p>{locale==='de'?'MwSt. und Lieferung werden beim Bestellen berechnet.':locale==='ru'?'НДС и доставка рассчитываются при оформлении.':locale==='fr'?'TVA et livraison calculées lors de la commande.':locale==='ar'?'تُحسب الضريبة والتوصيل عند إتمام الطلب.':'VAT and delivery calculated at checkout.'}</p><dl><dt>{t('catalog')}</dt><dd>{p.category}</dd><dt>{c.perBox}</dt><dd>{p.unitWeight||p.packageType}</dd></dl><p>{p.translations?.[locale]?.description||p.description}</p></section></div></main>
}
