"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";
import { privacyCopy } from "@/lib/privacy/copy";
import { HistoryPreference } from "@/components/recently-viewed";
import { retentionCopy } from "@/components/customer-retention-copy";
import { PREFERENCES_KEY, readPreferences, serializePreferences } from "@/lib/privacy/preferences";
import { optionalPrivacyServices, type OptionalPrivacyService } from "@/lib/privacy/service-registry";

const PrivacyContext = createContext<{ openSettings: (opener: HTMLButtonElement) => void } | null>(null);
const CHANGE = "rb-horeca-privacy-change";
const onServer = () => null;
const noSubscription = () => () => {};

function getSaved() {
  try {
    return window.localStorage.getItem(PREFERENCES_KEY);
  } catch {
    return null;
  }
}

function subscribe(notify: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === PREFERENCES_KEY || event.key === null) notify();
  }
  window.addEventListener("storage", storage);
  window.addEventListener(CHANGE, notify);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(CHANGE, notify);
  };
}

export function PrivacyProvider({
  children,
  services = optionalPrivacyServices,
}: {
  children: React.ReactNode;
  services?: readonly OptionalPrivacyService[];
}) {
  const { locale } = useI18n();
  const copy = privacyCopy(locale);
  const hasOptional = services.length > 0;
  const ids = services.map(service => service.id);
  const saved = useSyncExternalStore(hasOptional ? subscribe : noSubscription, hasOptional ? getSaved : onServer, onServer);
  const [volatile, setVolatile] = useState<string | null | undefined>();
  const [hydrated, setHydrated] = useState(false);
  const grants = readPreferences(volatile === undefined ? saved : volatile, ids);
  const [draft, setDraft] = useState<readonly string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Defer optional UI until the browser has read the saved decision.
    if (hasOptional) queueMicrotask(() => setHydrated(true));
  }, [hasOptional]);

  function openSettings(button: HTMLButtonElement) {
    opener.current = button;
    setDraft(grants ?? []);
    if (!dialog.current?.open) dialog.current?.showModal();
  }

  function record(allowed: readonly string[] | null) {
    if (hasOptional) {
      const raw = allowed === null ? null : serializePreferences(ids, allowed);
      try {
        if (raw === null) window.localStorage.removeItem(PREFERENCES_KEY);
        else window.localStorage.setItem(PREFERENCES_KEY, raw);
        setVolatile(undefined);
        window.dispatchEvent(new Event(CHANGE));
      } catch {
        // Private browsing or a full store must not prevent changing or withdrawing a choice.
        setVolatile(raw);
      }
    }
    dialog.current?.close();
  }

  function restoreFocus() {
    // The first-visit banner may disappear after a decision: native focus fallback then applies.
    if (opener.current?.isConnected) opener.current.focus();
    opener.current = null;
  }

  return (
    <PrivacyContext.Provider value={{ openSettings }}>
      {children}
      {services.map(({ id, Loader }) => grants?.includes(id) ? <Loader key={id} /> : null)}
      {hydrated && hasOptional && grants === null && (
        <aside className="rb-privacy-banner" aria-label={copy.settings}>
          <div>
            <strong>{copy.settings}</strong>
            <p>{copy.optionalIntro}</p>
          </div>
          <div className="rb-privacy-actions">
            <button type="button" onClick={() => record(ids)}>{copy.all}</button>
            <button type="button" onClick={() => record([])}>{copy.none}</button>
            <button type="button" onClick={event => openSettings(event.currentTarget)}>{copy.settings}</button>
          </div>
        </aside>
      )}
      <dialog ref={dialog} onClose={restoreFocus} className="rb-privacy-dialog" aria-labelledby="rb-privacy-title" aria-describedby="rb-privacy-intro">
        <h2 id="rb-privacy-title">{copy.settings}</h2>
        <p id="rb-privacy-intro">{hasOptional ? copy.optionalIntro : copy.essentialOnly}</p>
        <div className="rb-privacy-purpose">
          <strong>{copy.essential}</strong>
          <p>{copy.purpose}</p>
        </div>
        <div className="rb-privacy-purpose">
          <strong>{retentionCopy[locale].viewed}</strong>
          <HistoryPreference showExplanation />
        </div>
        {hasOptional && (
          <>
            {services.map(service => (
              <label className="rb-privacy-option" key={service.id}>
                <input type="checkbox" checked={draft.includes(service.id)} onChange={event => {
                  const checked = event.currentTarget.checked;
                  setDraft(current => checked ? [...current, service.id] : current.filter(id => id !== service.id));
                }} />
                <span>
                  <strong>{service.copy[locale].label}</strong>
                  <small>{service.copy[locale].description}</small>
                </span>
              </label>
            ))}
            <p>{grants === null ? copy.unset : copy.chosen}</p>
            <div className="rb-privacy-actions">
              <button type="button" onClick={() => record(ids)}>{copy.all}</button>
              <button type="button" onClick={() => record([])}>{copy.none}</button>
              <button type="button" onClick={() => record(draft)}>{copy.save}</button>
              {grants?.length ? <button type="button" onClick={() => record(null)}>{copy.reset}</button> : null}
            </div>
          </>
        )}
        <div className="rb-privacy-actions rb-privacy-bottom">
          <Link href="/cookies" prefetch={false} onClick={() => dialog.current?.close()}>{copy.policy}</Link>
          <button type="button" onClick={() => dialog.current?.close()}>{copy.close}</button>
        </div>
      </dialog>
    </PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  const value = useContext(PrivacyContext);
  if (!value) throw new Error("Missing privacy provider");
  return value;
}
