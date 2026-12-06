"use client";
import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type Ref } from "react";
import { useI18n } from "./i18n-provider";
import styles from "./support-chat.module.css";

const phrases = {
 fr:["Parler à un conseiller","Je regarde qui peut vous répondre.","Seuls les nouveaux messages ci-dessous sont transmis.","Un conseiller vous répond ici.","Personne n’a pu se libérer. Écrivez-nous.","Conversation terminée.","Nouvelle conversation","Votre message…","Envoyer","Action non confirmée. Réessayez."],
 en:["Talk to a manager","I’m checking who’s available.","Only new messages below are shared.","A manager is here to help.","No one is available right now. Email us.","Conversation closed.","New conversation","Your message…","Send","Not confirmed. Please try again."],
 de:["Mit einem Mitarbeiter sprechen","Ich prüfe, wer verfügbar ist.","Nur neue Nachrichten unten werden weitergeleitet.","Ein Mitarbeiter antwortet Ihnen hier.","Gerade ist niemand verfügbar. Schreiben Sie uns.","Unterhaltung beendet.","Neues Gespräch","Ihre Nachricht…","Senden","Nicht bestätigt. Bitte erneut versuchen."],
 ru:["Позвать менеджера","Сейчас проверю, кто из менеджеров может подключиться.","Менеджер увидит только новые сообщения ниже.","Менеджер подключился и ответит здесь.","Никто не смог подключиться. Напишите нам на почту.","Диалог завершён.","Новый диалог","Ваше сообщение…","Отправить","Действие не подтверждено. Повторите."],
 ar:["التحدث إلى موظف","أتحقق من الموظفين المتاحين.","تتم مشاركة الرسائل الجديدة أدناه فقط.","سيرد عليك موظف هنا.","لا يوجد موظف متاح الآن. راسلنا بالبريد.","انتهت المحادثة.","محادثة جديدة","رسالتك…","إرسال","تعذر التأكيد. حاول مجددًا."],
} as const;

export function asksForManager(text: string) {
 return /(?:позов(?:и|ите)|приглас(?:и|ите)|нужен|связаться с|поговорить с)\s+[\p{L}\s]{0,20}(?:менеджер|оператор|человек)|(?:talk|speak)\s+(?:to|with)\s+(?:(?:a|an|the)\s+)?(?:human|manager|agent)|parler\s+(?:à|avec)\s+(?:(?:un|une)\s+)?(?:conseiller|responsable|humain)|mit (?:einem|einer) (?:mitarbeiter|person|berater)|التحدث إلى (?:موظف|مدير)/iu.test(text);
}

type Live = {id:string;state:"pending"|"claimed"|"expired"|"closed";messages:{id:string;from:"visitor"|"manager";text:string}[]};
async function relay(command: object): Promise<Live | null> {
 const result=await fetch("/api/support/live",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(command),cache:"no-store",signal:AbortSignal.timeout(18000)});
 if (result.status===404 && (command as {op:string}).op==="read") return null;
 if(!result.ok)throw Error();
 const data=await result.json();
 if(typeof data?.id !== "string" || !["pending","claimed","expired","closed"].includes(data.state) || !Array.isArray(data.messages)) throw Error();
 return data;
}

export type SupportLiveControl = { start: () => void };
export function SupportLive({ref,open}:{ref:Ref<SupportLiveControl>;open:boolean}) {
 const {locale}=useI18n();
 const p=phrases[locale];
 const [live,setLive]=useState<Live|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const [text,setText]=useState("");
 const using=useRef(false);
 const retry=useRef<{text:string;id:string}|null>(null);
 const sequence=useRef(0);

 async function execute(op:"start"|"send",restart=false) {
  if(using.current)return;
  using.current=true;
  const seq=++sequence.current;
  setBusy(true);setError(false);
  try {
   let data;
   if(op==="send"){
    const value=text.trim();
    if(!value)return;
    const saved=retry.current?.text===value ? retry.current : {text:value,id:crypto.randomUUID()};
    retry.current=saved;
    data=await relay({op,requestId:saved.id,text:value});
    retry.current=null;setText("");
   } else data=await relay(restart?{op,restart:true}:{op});
   if(seq===sequence.current)setLive(data);
  }catch{setError(true);}
  finally{using.current=false;setBusy(false);}
 }
 useImperativeHandle(ref,()=>({start(){
  if(!live||live.state==="closed"||live.state==="expired")void execute("start",Boolean(live));
 }}));
 const state=live?.state;
 useEffect(()=>{
  if(!open || state==="closed" || state==="expired")return;
  let alive=true, timer:ReturnType<typeof setTimeout>;
  const poll=async()=>{
   if(!using.current){
    const seq=++sequence.current;
    try { const data=await relay({op:"read"}); if(alive && seq===sequence.current && data)setLive(data); }catch{}
   }
   if(alive)timer=setTimeout(poll,4500);
  };
  void poll();
  return()=>{alive=false;clearTimeout(timer);};
 },[open,state]);

 function send(e:FormEvent<HTMLFormElement>){e.preventDefault();void execute("send");}
 const terminal=state==="closed"||state==="expired";
 return <section className={styles.livePane} aria-label={p[0]}>
  {!live && <button className={styles.liveStart} type="button" disabled={busy} onClick={()=>void execute("start")}>{p[0]}</button>}
  <p role="status">{state==="claimed"?p[3]:state==="expired"?p[4]:state==="closed"?p[5]:state==="pending"||busy?p[1]:""}</p>
  {error && <p role="alert">{p[9]}</p>}
  {terminal && <button className={styles.liveStart} type="button" disabled={busy} onClick={()=>void execute("start",true)}>{p[6]}</button>}
  {state==="expired" && <a href="mailto:sale@royal-baltic.com">sale@royal-baltic.com</a>}
  {live && <>
    <div role="log" className={styles.liveLog}>{live.messages.map(m=><p dir="auto" key={m.id} className={m.from==="visitor"?styles.question:styles.reply}>{m.text}</p>)}</div>
    {!terminal && <><p className={styles.note}>{p[2]}</p><form className={styles.form} onSubmit={send}>
      <input placeholder={p[7]} aria-label={p[7]} type="text" autoComplete="off" maxLength={1200} value={text} onChange={e=>setText(e.target.value)}/>
      <button type="submit" disabled={!text.trim()||busy}>{p[8]}</button></form></>}
  </>}
 </section>;
}
