"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { MessageCircle, X } from "lucide-react";
import { useI18n } from "./i18n-provider";
import {
  answerFor, classifySupportQuestion, quickTopics, supportCopy, supportLinks, type SupportTopic,
} from "@/lib/support/faq";
import styles from "./support-chat.module.css";
import { asksForManager, SupportLive, type SupportLiveControl } from "./support-live";

type Turn = {
  question: string;
  answer: ReturnType<typeof answerFor>;
  locale: string;
};

const maxQuestion = 360;
const maxTurns = 12;

export function SupportChat({consultEnabled=false,checkout=false}:{consultEnabled?:boolean;checkout?:boolean}) {
  const { locale } = useI18n();
  const pathname = usePathname();
  const copy = supportCopy[locale];
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const liveControl = useRef<SupportLiveControl>(null);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);

  // Keep the floating launcher clear of ordering controls on narrow screens.
  useEffect(()=>{
    const button=launcher.current;
    if(!checkout||!button)return;
    let frame=0
    const reposition=()=>{
      frame=0
      const rect=button.getBoundingClientRect()
      const bottom=window.innerHeight-16
      const controls=Array.from(document.querySelectorAll(".hx-root button,.hx-root select,.hx-root .ex-btn,.hx-root .hx-description,.hx-root .ex-price")).map(el=>el.getBoundingClientRect()).filter(r=>r.right>rect.left-3&&r.left<rect.right+3&&r.bottom>bottom-310&&r.top<bottom)
      let shift=0
      for(;shift<240;shift+=12)if(!controls.some(r=>r.top<bottom-shift+5&&r.bottom>bottom-shift-rect.height-5))break
      button.style.transform=shift>0&&shift<240?"translateY(-"+shift+"px)":""
    }
    const update=()=>{if(!frame)frame=requestAnimationFrame(reposition)}
    update(); window.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update)
    return ()=>{window.removeEventListener("scroll",update);window.removeEventListener("resize",update);cancelAnimationFrame(frame)}
  },[checkout,pathname])
  // Avoid covering account entry, checkout controls, or internal screens.
  if (!pathname || !((checkout && pathname==="/checkout") || /^\/(?:$|live\/?$|products\/[^/]+\/?$|recipes(?:\/[^/]+)?\/?$)/.test(pathname))) return null;

  function openChat() {
    const panel = dialog.current;
    if (!panel || panel.open) return;
    panel.showModal();
    setOpen(true);
    heading.current?.focus();
  }

  function afterClose() {
    setOpen(false);
    launcher.current?.focus();
  }

  function submit(text: string, selectedTopic?: SupportTopic) {
    const value = text.trim().slice(0, maxQuestion);
    if (!value) return;
    if (consultEnabled && !selectedTopic && asksForManager(value)) { liveControl.current?.start();setQuestion("");return; }
    const topic = selectedTopic ?? classifySupportQuestion(value);
    setTurns((old) => [...old, { question: value, answer: answerFor(locale, topic), locale }].slice(-maxTurns));
    setQuestion("");
    requestAnimationFrame(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; });
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(question);
  }

  return (
    <div className={styles.root}>
      <button ref={launcher} type="button" className={styles.launcher} onClick={openChat}
        aria-controls={id} aria-haspopup="dialog" aria-expanded={open} aria-label={copy.open}>
        <MessageCircle size={25} aria-hidden="true" />
      </button>
      <dialog ref={dialog} className={styles.dialog} id={id} aria-labelledby={id + "-title"} onClose={afterClose}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <h2 id={id + "-title"} ref={heading} tabIndex={-1}>{copy.title}</h2>
            <p>{copy.subtitle}</p>
          </div>
          <button type="button" className={styles.close} aria-label={copy.close} onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div ref={log} className={styles.log} role="log" aria-labelledby={id + "-title"}>
          <p className={styles.reply}>{copy.greeting}</p>
          {turns.map((turn, index) => (
            <div className={styles.turn} key={index} lang={turn.locale}>
              <p className={styles.question} dir="auto">{turn.question}</p>
              <div className={styles.reply} dir="auto">
                <p>{turn.answer.text}</p>
                {turn.answer.href === supportLinks.contact
                  ? <a href={supportLinks.contact}>{turn.answer.label}</a>
                  : <Link href={turn.answer.href} onClick={() => dialog.current?.close()}>{turn.answer.label}</Link>}
              </div>
            </div>
          ))}
        </div>
        <div className={styles.quick}>
          {quickTopics.map((topic) => (
            <button type="button" key={topic} onClick={() => submit(copy.quick[topic], topic)}>{copy.quick[topic]}</button>
          ))}
        </div>
        <form className={styles.form} onSubmit={send}>
          <label className="sr-only" htmlFor={id + "-question"}>{copy.ask}</label>
          <input id={id + "-question"} name="question" type="text" autoComplete="off" dir="auto"
            maxLength={maxQuestion} placeholder={copy.ask} value={question} aria-describedby={id + "-private"}
            onChange={(event) => setQuestion(event.target.value)} />
          <button type="submit" disabled={!question.trim()}>{copy.send}</button>
        </form>
        {consultEnabled && <SupportLive ref={liveControl} open={open}/>}
        <p id={id + "-private"} className={styles.note}>{copy.privateNote}</p>
      </dialog>
    </div>
  );
}
