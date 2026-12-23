"use client";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { shot, type Shot, type Offer } from "@/lib/express-offers";
import { useI18n } from "../i18n-provider";
import { labels } from "./copy";
import "./photos.css";

export function storage(key: string, data?: Blob): Promise<Blob> {
  return new Promise((ok, fail) => {
    const db = indexedDB.open("express-preview-images", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("images");
    db.onerror = () => fail(db.error);
    db.onsuccess = () => {
      const tx = db.result.transaction(
          "images",
          data ? "readwrite" : "readonly",
        ),
        s = tx.objectStore("images"),
        req = data ? s.put(data, key) : s.get(key);
      tx.oncomplete = () => {
        db.result.close();
        ok(data || req.result);
      };
      tx.onabort = () => {
        db.result.close();
        fail(tx.error);
      };
    };
  });
}
export function Frame({ s, title }: { s: Shot; title: string }) {
  const [pic, set] = useState<{ key: string; url: string }>();
  const local = s.file.startsWith("local-");
  useEffect(() => {
    if (!local) return;
    let valid = true,
      url = "";
    storage(s.file)
      .then((blob) => {
        if (valid && blob) {
          url = URL.createObjectURL(blob);
          set({ key: s.file, url });
        }
      })
      .catch(() => {});
    return () => {
      valid = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [local, s.file]);
  const src = local
    ? pic?.key === s.file
      ? pic.url
      : null
    : /^media-[0-9a-f]{32}$/.test(s.file) ? "/api/store-media/"+s.file : /^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]{15,136528}$/.test(s.file) ? s.file : "/images/" + s.file;
  return (
    <div className="pf-frame">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={title}
          style={{
            objectFit: s.fit ? "contain" : "cover",
            transform:
              "translate(" +
              s.x +
              "%," +
              s.y +
              "%) scale(" +
              s.scale / 100 +
              ")",
          }}
        />
      ) : (
        <small>Фото недоступно</small>
      )}
    </div>
  );
}
export function Gallery({
  p,
  title,
  detail,
}: {
  p: Offer;
  title: string;
  detail: boolean;
}) {
  const [i, go] = useState(0),
    { locale } = useI18n(),
    c = labels(locale);
  const shots = p.gallery || [{ ...shot(p.photo), fit: false }];
  const contents = <Frame s={shots[i] || shots[0]} title={title} />;
  return (
    <>
      {detail ? (
        <button
          aria-label={title}
          onClick={(e) =>
            e.currentTarget
              .closest("article")
              ?.querySelector("dialog")
              ?.showModal()
          }
        >
          {contents}
        </button>
      ) : (
        <a href={"/products/" + p.id}>{contents}</a>
      )}
      {shots.length > 1 && (
        <div className="pf-arrows">
          <button
            type="button"
            aria-label={c.prevSlide}
            onClick={() => go((i + shots.length - 1) % shots.length)}
          >
            <ChevronLeft />
          </button>
          <small>
            {i + 1}/{shots.length}
          </small>
          <button
            type="button"
            aria-label={c.nextSlide}
            onClick={() => go((i + 1) % shots.length)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      {detail && (
        <dialog className="ex-zoom">
          <button onClick={(e) => e.currentTarget.closest("dialog")?.close()}>
            {c.close}
          </button>
          <Frame s={shots[i] || shots[0]} title={title} />
        </dialog>
      )}
    </>
  );
}
