"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ChevronRight,Package,ArrowRight,PackagePlus} from 'lucide-react';
import {cardCommercialCopy} from '@/lib/i18n/card-commercial-copy';
import {catalogCartonLimit, catalogTemperature, clampCartons, countryOfOrigin, palletCartons} from '@/lib/catalog-purchase';
import {remainingCartons} from '@/lib/cart-math';
import {useSession} from '@/lib/auth-client';
import type {LiveProduct} from '@/lib/live-api';
import {fetchCatalogDetail} from '@/lib/catalog-presentation';
import {productDescription, productStorage} from '@/lib/product-storage';
import {readShopCart,cartKey} from '@/lib/shop-cart';
import {useI18n} from './i18n-provider';
import {shopCopy} from './shop-copy';
import {CatalogDetailHistory} from './recently-viewed';
import {CatalogCardAvailability, CatalogCardPrice, CatalogCaseWeight, CatalogPhoto, CatalogStepper, CatalogStorageChips, catalogCardMessages, cartonCount, formatCatalogMoney, productCollectionLabel} from './catalog-card-facts';

export function ProductDetail({id}:{id:string}){
 const {locale,t}=useI18n(),c=shopCopy[locale],facts=catalogCardMessages(locale),copy=cardCommercialCopy[locale];
 const {data:session,isPending}=useSession();
 const [photo,setPhoto]=useState(0),[quantity,setQuantity]=useState(1),[added,setAdded]=useState(false),[cartFailed,setFailed]=useState(false),[locked,setLocked]=useState(false);
 const userId=session?.user?.id;
 const [inCart,setInCart]=useState(0);
 useEffect(()=>{
   const sync=()=>setInCart(readShopCart(userId||"guest")[id]||0);
   const raf=requestAnimationFrame(sync);
   window.addEventListener("focus",sync);
   return()=>{cancelAnimationFrame(raf);window.removeEventListener("focus",sync);};
 },[id,userId]);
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
 if(!current||isPending)return <main className="rb-state" role="status">{t('loading')}</main>;
 if(!product)return <main className="rb-state"><h1>{t(failed?'error':'noProducts')}</h1><Link href="/live">{c.continue}</Link></main>;
 const photos=product.images?.length?product.images.map(i=>i.url):product.imageUrl?[product.imageUrl]:[];
 const p=product,title=p.translations?.[locale]?.title||p.title;
 const collection=productCollectionLabel(p,locale);
 const storage=productStorage(p);
 const storageLabel=storage==='chilled'?c.chilled:storage==='frozen'?c.frozen:c.unknown;
 const description=productDescription(p.translations?.[locale]?.description||p.description);
 const limit=catalogCartonLimit(p.stock,p.priceNetto,p.stockStatus);
 const max=remainingCartons(limit,inCart);
 const boxes=clampCartons(quantity,1,max);
 const disabled=isPending||max<1||locked;
 const specs: [string, string][] = [
   [copy.origin,countryOfOrigin(p.origin,locale)||copy.unknown],
   [facts.storage,storageLabel],
   [copy.temperature,catalogTemperature(p.storageTemperature)||copy.unknown],
   [copy.pallet,palletCartons(p.cartonsPerPallet)?.toLocaleString(locale)||copy.unknown],
 ];
 function add(){
   if(!product||disabled)return;
   const uid=session?.user.id||'guest';
   try{
     if(sessionStorage.getItem(`rb-pending-${uid}`)){setLocked(true);return;}
     const cart=readShopCart(uid);
     const room=remainingCartons(limit,cart[id]||0);
     if(boxes>room){setFailed(true);setAdded(false);return;}
     cart[id]=(cart[id]||0)+boxes;setFailed(false);
     sessionStorage.setItem(cartKey(uid),JSON.stringify(cart));setInCart(cart[id]);setAdded(true);
   }catch{setFailed(true)}
 }
 return (
   <main className="market-detail rb-arena-detail">
     <nav className="rb-arena-breadcrumb" aria-label={t('catalog')}>
       <Link href="/live">{t('catalog')}</Link><ChevronRight size={13} aria-hidden="true"/><span aria-current="page">{title}</span>
     </nav>
     <div className="rb-arena-detail-grid">
       <div>
         <div className="rb-arena-detail-photo">
           <CatalogPhoto src={photos[photo]||photos[0]} title={title} size="detail" />
         </div>
         {photos.length>1&&<div className="market-photo-thumbs">
           {photos.map((url,index)=><button key={url} type="button" aria-label={`${title} · ${index+1}`} aria-pressed={photo===index} onClick={()=>setPhoto(index)}><CatalogPhoto src={url} title={title} size="thumb"/></button>)}
         </div>}
       </div>
       <section className="rb-arena-detail-info">
         <CatalogStorageChips product={p} />
         <h1>{title}</h1>
         {collection&&<p className="rb-arena-detail-species">{collection}</p>}
         {description&&<p className="rb-arena-detail-description">{description}</p>}
         <div className="rb-arena-offer">
           <div className="rb-arena-offer-meta">
             <span><Package size={16} aria-hidden="true"/><CatalogCaseWeight weight={p.unitWeight} /></span>
             <CatalogCardAvailability product={p} />
           </div>
           <CatalogCardPrice product={p} />
           <div className="rb-arena-order-limits">
             <span>{copy.minimum}: {cartonCount(1,locale)}</span>
             {limit>0&&<span>{copy.max}: {cartonCount(max,locale)}</span>}
           </div>
           {max>0&&<><div className="rb-arena-detail-actions">
             <CatalogStepper boxes={boxes} onChange={(n)=>{setQuantity(n);setAdded(false)}} max={max} weight={p.unitWeight} disabled={disabled} title={title} />
             <button type="button" className="rb-arena-button rb-arena-detail-add" disabled={disabled} onClick={add}>
               <Package size={20} aria-hidden="true"/>
               <PackagePlus size={16} aria-hidden="true" /> {c.add}
             </button>
           </div>
           <p className="rb-arena-total" aria-live="polite">{copy.total} <strong><bdi>{formatCatalogMoney(boxes*p.priceNetto,locale)}</bdi></strong></p>
           </>}
           {added&&<p role="status">{c.added}</p>}
           {added&&<Link className="rb-secondary" href="/cart">{c.viewCart} <ArrowRight size={16} aria-hidden="true" className="inline-block align-middle" /></Link>}
           {locked&&<p role="alert">{t('orderLocked')} <Link href="/checkout">{c.checkout}</Link></p>}
           {failed&&<p role="alert">{t('error')}</p>}
         </div>
         {limit>0&&<p className="rb-arena-detail-note">{t('totalsNote')}</p>}
         <section className="rb-arena-specs">
           <h2>{facts.specs}</h2>
           <dl>
             {specs.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
           </dl>
         </section>
       </section>
     </div>
     {!userId && p.active && <CatalogDetailHistory id={p.id}/>}
   </main>
 );
}
