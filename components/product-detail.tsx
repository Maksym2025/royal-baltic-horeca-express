"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ChevronRight,Package} from 'lucide-react';
import {remainingCartons} from '@/lib/cart-math';
import {useSession} from '@/lib/auth-client';
import type {LiveProduct} from '@/lib/live-api';
import {catalogAvailable, fetchCatalogDetail} from '@/lib/catalog-presentation';
import {productDescription, productStorage} from '@/lib/product-storage';
import {readShopCart,cartKey} from '@/lib/shop-cart';
import {useI18n} from './i18n-provider';
import {shopCopy} from './shop-copy';
import {CatalogCardAvailability, CatalogCardPrice, CatalogPhoto, CatalogPhotoBadge, CatalogStepper, CatalogStorageChips, catalogCardMessages, cartonWeightLabel, formatCatalogMoney, productCollectionLabel} from './catalog-card-facts';

export function ProductDetail({id}:{id:string}){
 const {locale,t}=useI18n(),c=shopCopy[locale],facts=catalogCardMessages(locale);
 const {data:session,isPending}=useSession();
 const [photo,setPhoto]=useState(0),[quantity,setQuantity]=useState(1),[added,setAdded]=useState(false),[cartFailed,setFailed]=useState(false),[locked,setLocked]=useState(false);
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
 if(!current||isPending)return <main className="rb-state" role="status">{t('loading')}</main>;
 if(!product)return <main className="rb-state"><h1>{t(failed?'error':'noProducts')}</h1><Link href="/live">{c.continue}</Link></main>;
 const photos=product.images?.length?product.images.map(i=>i.url):product.imageUrl?[product.imageUrl]:[];
 const p=product,title=p.translations?.[locale]?.title||p.title;
 const weight=cartonWeightLabel(p.unitWeight,locale);
 const collection=productCollectionLabel(p,locale);
 const storage=productStorage(p);
 const storageLabel=storage==='chilled'?c.chilled:storage==='frozen'?c.frozen:c.unknown;
 const description=productDescription(p.translations?.[locale]?.description||p.description);
 const max=Number.isFinite(p.stock)?Math.min(1000,Math.max(0,Math.floor(p.stock))):0;
 const boxes=Math.min(quantity, Math.max(max, 1));
 const available=catalogAvailable(p);
 const disabled=isPending||max<1||locked;
 const specs: [string, string][] = [
   ...(p.origin?[[t('origin'),p.origin] as [string,string]]:[]),
   [facts.storage,storageLabel],
   ...(weight?[[facts.cartonWeight,weight] as [string,string]]:[]),
 ];
 function add(){
   if(!product||disabled)return;
   const uid=session?.user.id||'guest';
   try{
     if(sessionStorage.getItem(`rb-pending-${uid}`)){setLocked(true);return;}
     const cart=readShopCart(uid);
     const room=remainingCartons(product.stock,cart[id]||0);
     if(boxes>room){setFailed(true);setAdded(false);return;}
     cart[id]=(cart[id]||0)+boxes;setFailed(false);
     sessionStorage.setItem(cartKey(uid),JSON.stringify(cart));setAdded(true);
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
           <CatalogPhotoBadge product={p} />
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
           <CatalogCardPrice product={p} />
           <div className="rb-arena-card-meta">
             {weight&&<span><Package size={16} aria-hidden="true"/>{weight} · {t('perPack')}</span>}
             <CatalogCardAvailability product={p} />
           </div>
           <div className="rb-arena-detail-actions">
             <CatalogStepper boxes={boxes} onChange={(n)=>{setQuantity(n);setAdded(false)}} max={max} weight={p.unitWeight} disabled={disabled} title={title} />
             <button type="button" className="rb-arena-button rb-arena-detail-add" disabled={disabled} onClick={add}>
               <Package size={20} aria-hidden="true"/>
               {added?c.added:!available?t('out'):p.priceNetto>0?`${c.add} · ${formatCatalogMoney(boxes*p.priceNetto,locale)}`:c.add}
             </button>
           </div>
           {added&&<Link className="rb-secondary" href="/cart">{c.viewCart} →</Link>}
           {locked&&<p role="alert">{t('orderLocked')} <Link href="/checkout">{c.checkout}</Link></p>}
           {failed&&<p role="alert">{t('error')}</p>}
         </div>
         <p className="rb-arena-detail-note">{t('totalsNote')}</p>
         <section className="rb-arena-specs">
           <h2>{facts.specs}</h2>
           <dl>
             {specs.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
             <div><dt>{facts.availability}</dt><dd><CatalogCardAvailability product={p} /></dd></div>
           </dl>
         </section>
       </section>
     </div>
   </main>
 );
}
