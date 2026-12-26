"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { MessagesSquare, X } from "lucide-react";
import { useI18n } from "./i18n-provider";
import {
  answerFor, classifySupportQuestion, greetingFor, quickTopics, supportCopy, supportLinks, type SupportTopic,
} from "@/lib/support/faq";
import { assistantCopy } from "@/lib/support/catalog-copy";
import type { AssistantCatalog } from "@/lib/support/catalog-assistant";
import { projectPublicAssistantCards } from "@/lib/support/public-assistant-cards";
import { SupportCatalog } from "./support-catalog";
import styles from "./support-chat.module.css";
import { asksForManager, SupportLive, type SupportLiveControl } from "./support-live";

type Turn = {
  question: string;
  answer: ReturnType<typeof answerFor>;
  locale: string;
  topic: SupportTopic;
};

const maxQuestion = 360;
const maxTurns = 12;

export function SupportChat({consultEnabled=false, readOnly=false, catalogEnabled=false}:{consultEnabled?:boolean; readOnly?:boolean; catalogEnabled?:boolean}) {
  const [mode, setMode] = useState<"faq" | "catalog">("faq");
  const [catalogQuery, setCatalogQuery] = useState("");
  const canConsult = !readOnly && consultEnabled;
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

  const [catalog, setCatalog] = useState<AssistantCatalog>();
  const [catalogFailed, setCatalogFailed] = useState(false);
  useEffect(() => {
    if (!catalogEnabled || !open || mode !== "catalog" || catalog) return;
    const controller = new AbortController();
    async function loadCatalog() {
      try {
        const response = await fetch("/api/catalog", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Catalog unavailable");
        const cards = projectPublicAssistantCards(await response.json());
        if (!controller.signal.aborted) {
          setCatalog({ cards, rehearsal: false, asOf: new Date().toISOString() });
        }
      } catch {
        if (!controller.signal.aborted) setCatalogFailed(true);
      }
    }
    void loadCatalog();
    return () => controller.abort();
  }, [catalogEnabled, open, mode, catalog]);

  // Avoid covering account entry, checkout controls, or internal screens.
  if (!pathname || !(/^\/(?:$|live\/?$|products\/[^/]+\/?$|recipes(?:\/[^/]+)?\/?$)/.test(pathname))) return null;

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
    if (canConsult && !selectedTopic && asksForManager(value)) { liveControl.current?.start();setQuestion("");return; }
    const topic = selectedTopic ?? classifySupportQuestion(value, readOnly);
    setTurns((old) => [...old, { question: value, answer: answerFor(locale, topic, readOnly), locale, topic }].slice(-maxTurns));
    setQuestion("");
    requestAnimationFrame(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; });
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(question);
  }

  return (
    <div data-store-chat className={styles.root}>
      <button ref={launcher} type="button" className={styles.launcher} onClick={openChat}
        aria-controls={id} aria-haspopup="dialog" aria-expanded={open} aria-label={copy.open}>
        <MessagesSquare size={25} aria-hidden="true" />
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
        {catalogEnabled && <nav className={styles.adviserModes} aria-label={assistantCopy(locale).adviser}>
          <button type="button" aria-pressed={mode === "faq"} onClick={() => setMode("faq")}>{assistantCopy(locale).faq}</button>
          <button type="button" aria-pressed={mode === "catalog"} onClick={() => {if (mode !== "catalog") { setCatalogFailed(false); setCatalogQuery(""); setMode("catalog"); }}}>{assistantCopy(locale).adviser}</button>
        </nav>}
        {catalogEnabled && mode === "catalog" ? (catalog?.cards.length ? <SupportCatalog initialQuery={catalogQuery} catalog={catalog} close={() => dialog.current?.close()} /> : <section className={styles.adviserPane}>
          <p role="status">{assistantCopy(locale)[catalog ? "emptyCatalog" : catalogFailed ? "catalogError" : "loadingCatalog"]}</p>
          <a className={styles.adviserContact} href={supportLinks.contact}>{copy.links.contact}</a>
        </section>) : <>
        <div ref={log} className={styles.log} role="log" aria-labelledby={id + "-title"}>
          <p className={styles.reply}>{greetingFor(locale, readOnly)}</p>
          {turns.map((turn, index) => (
            <div className={styles.turn} key={index} lang={turn.locale}>
              <p className={styles.question} dir="auto">{turn.question}</p>
              <div className={styles.reply} dir="auto">
                <p>{turn.answer.text}</p>
                {catalogEnabled && turn.topic === "catalog" && <button className={styles.adviserLaunch} type="button" onClick={() => {
                  const q = turn.question.normalize("NFKC").toLocaleLowerCase(locale);
                  const matched = (catalog?.cards ?? []).filter(card => [...Object.values(card.names),card.sku].some(name => name && name.length >= 3 && q.includes(name.normalize("NFKC").toLocaleLowerCase(locale))));
                  setCatalogQuery(matched.length === 1 ? matched[0].names[locale] : "");
                  setMode("catalog");
                }}>{assistantCopy(locale).adviser}</button>}
                {turn.answer.href === supportLinks.contact
                  ? <a href={supportLinks.contact}>{turn.answer.label}</a>
                  : <Link href={turn.answer.href} prefetch={readOnly ? false : undefined} onClick={() => dialog.current?.close()}>{turn.answer.label}</Link>}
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
        </>}
        {canConsult && mode === "faq" && <SupportLive ref={liveControl} open={open}/>}
        <p id={id + "-private"} className={styles.note}>{copy.privateNote}</p>
      </dialog>
    </div>
  );
}
