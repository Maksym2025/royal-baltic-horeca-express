"use client";
import { Frame, storage } from "./photos";
import {
  shot,
  carton,
  limit,
  type Translation,
  type Shot,
} from "@/lib/express-offers";
import { ChevronLeft, ChevronRight, Plus, Check, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { applyOffers } from "@/app/admin/store/preview/actions";
import { logout } from "@/app/admin/store/actions";
import type { Offer } from "@/lib/express-offers";
import { labels } from "./copy";
import { initial } from "@/lib/server/rehearsal-catalog";
import "./editor.css";
export function Editor({
  rows,
  shared = false,
  owner = false,
  etag = "",
}: {
  rows: Offer[];
  shared?: boolean;
  owner?: boolean;
  etag?: string;
}) {
  const [id, pick] = useState(rows[0]?.id || "");
  const [dirty, mark] = useState(false);
  function open(value: string) {
    if (!dirty || confirm("Отменить несохранённые изменения?")) {
      pick(value);
      mark(false);
    }
  }
  return (
    <main className="rb-editor" lang="ru" dir="ltr">
      <div className="ed-head">
        <strong>HoReCa Express　 /　 Товары</strong>
        <Link href="/">В магазин ↗</Link>
        {owner && (
          <form action={logout}>
            <button>Выйти</button>
          </form>
        )}
      </div>
      <div className="ed-head">
        <h1>Карточка товара</h1>
        <select
          aria-label="Выбрать товар"
          value={id}
          onChange={(e) => open(e.target.value)}
        >
          <option value="">Новая карточка</option>
          {rows.map((r) => (
            <option key={r.id} value={r.id}>
              {r.sku} ·{" "}
              {r.translations?.ru?.name || r.name || labels("ru")[r.id]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => open("")}>
          <Plus size={16} />
          Добавить товар
        </button>
      </div>
      <p>
        {shared
          ? "Общий каталог Preview"
          : "Личный Preview · Черновик виден в этом браузере 7 дней. Фото хранятся на устройстве."}
      </p>
      <Product
        key={id}
        rows={rows}
        p={rows.find((r) => r.id === id)}
        shared={shared}
        etag={etag}
        dirty={() => mark(true)}
      />
    </main>
  );
}
const langs = ["ru", "fr", "en", "de", "ar"] as const;
const euro = (n: number) =>
  (n / 100).toLocaleString("ru", { style: "currency", currency: "EUR" });
function Product({
  rows,
  p,
  shared,
  etag,
  dirty,
}: {
  rows: Offer[];
  p?: Offer;
  shared: boolean;
  etag: string;
  dirty: () => void;
}) {
  const c = labels("ru");
  const [r, set] = useState<Offer>(
    p || {
      id: "",
      group: 1,
      photo: "",
      kg: 1,
      cents: 0,
      stock: 0,
      status: "out_of_stock",
      cold: 0,
      temp: "",
      chef: false,
      weekly: false,
    },
  );
  function patch(d: Partial<Offer>) {
    dirty();
    set((old) => ({ ...old, ...d }));
  }
  const [lang, change] = useState<(typeof langs)[number]>("ru");
  const base = (l: typeof lang) => ({
    name: (l === "ru" && p?.name) || labels(l)[r.id] || "",
    description:
      (l === "ru" && p?.description) || labels(l)[r.id + "Desc"] || "",
  });
  const tr = (l: typeof lang) => r.translations?.[l] || base(l);
  const t = tr(lang),
    ru = tr("ru");
  function write(v: Partial<Translation>) {
    patch({ translations: { ...r.translations, [lang]: { ...t, ...v } } });
  }
  const [price, edit] = useState(
    p ? String((p.unit ?? Math.round(p.cents / p.kg)) / 100) : "",
  );
  const [old, was] = useState(
    p?.previous ? String(Math.round(p.previous / p.kg) / 100) : "",
  );
  const unit = Math.round(Number(price) * 100),
    cents = carton(unit, r.kg || 0),
    minimum = r.minimum ?? 1;
  const [busy, lock] = useState(false),
    [msg, say] = useState("");
  const pics = r.gallery ?? (p ? [{ ...shot(p.photo), fit: false }] : []);
  const [i, go] = useState(0),
    s = pics[i];
  function adjust(v: Partial<Shot>) {
    patch({ gallery: pics.map((a, j) => (j === i ? { ...a, ...v } : a)) });
  }
  async function upload(files: File[]) {
    if (!files.length) return;
    if (
      files.length + pics.length > 5 ||
      files.some(
        (f) => !/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 10000000,
      )
    )
      return say("До 5 фотографий JPG, PNG или WebP по 10 МБ.");
    lock(true);
    say("");
    try {
      const add = await Promise.all(
        files.map(async (f) => {
          const key = "local-" + crypto.randomUUID();
          (await createImageBitmap(f)).close();
          await storage(key, f);
          return shot(key);
        }),
      );
      patch({ gallery: [...pics, ...add] });
      go(pics.length);
    } catch {
      say("Не удалось прочитать фото или сохранить его на устройстве.");
    } finally {
      lock(false);
    }
  }
  async function translate() {
    const api = (
      window as unknown as {
        Translator?: {
          create: (opts: {
            sourceLanguage: string;
            targetLanguage: string;
          }) => Promise<{ translate: (v: string) => Promise<string> }>;
        };
      }
    ).Translator;
    if (!api)
      return say("Встроенный перевод недоступен. Введите перевод вручную.");
    lock(true);
    say("Подготовка перевода…");
    try {
      const translator = await api.create({
        sourceLanguage: "ru",
        targetLanguage: lang,
      });
      write({
        name: await translator.translate(ru.name),
        description: ru.description
          ? await translator.translate(ru.description)
          : "",
      });
      say("Проверьте перевод перед сохранением.");
    } catch {
      say("Перевод недоступен. Заполните поля вручную.");
    } finally {
      lock(false);
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!ru.name.trim()) {
      change("ru");
      return say("Введите название на русском.");
    }
    if (!pics.length) return say("Добавьте фото.");
    if (
      rows.some(
        (a) => a.id !== r.id && a.sku?.toUpperCase() === r.sku?.toUpperCase(),
      )
    )
      return say("Артикул уже занят.");
    const previous = old ? carton(Math.round(+old * 100), r.kg) : undefined;
    if (previous !== undefined && (!cents || previous <= cents))
      return say("Старая цена должна быть выше текущей.");
    if (
      previous &&
      rows.some((a) => a.previous && a.id !== r.id) &&
      !confirm("Заменить текущий товар недели в акционном баннере?")
    )
      return;
    const builtin = !!c[r.id];
    const item = {
      ...r,
      id: r.id || "item-" + crypto.randomUUID(),
      unit,
      cents,
      previous,
      photo:
        pics.find((a) => !a.file.startsWith("local-"))?.file ||
        initial[0].photo,
      gallery: pics,
      name: builtin ? undefined : ru.name.trim(),
      description: builtin ? undefined : ru.description,
    };
    if ((p?.name || p?.description) && !item.translations?.ru)
      item.translations = { ...item.translations, ru };
    const next = rows
      .filter((a) => a.id !== r.id)
      .map((a) => ({ ...a, previous: previous ? undefined : a.previous }));
    if (item.position) {
      let pos = item.position;
      const others = next.filter(
        (a) =>
          !!a.categoryOnly === !!item.categoryOnly &&
          (!item.categoryOnly || a.group === item.group),
      );
      while (true) {
        const hit = others.find((a) => a.position === pos);
        if (!hit) break;
        others.splice(others.indexOf(hit), 1);
        hit.position = ++pos;
      }
    }
    next.splice(p ? rows.indexOf(p) : next.length, 0, item);
    lock(true);
    try {
      const result = await applyOffers(next, shared ? "shared" : "draft", etag);
      if (result === "draft" || result === "shared") {
        window.location.assign("/#catalog");
        return;
      }
      say(
        result === "large"
          ? "Черновик переполнен. Сократите описания."
          : result === "conflict"
            ? "Каталог изменился. Обновите страницу."
            : "Проверьте поля и права доступа.",
      );
    } catch {
      say("Ошибка сохранения. Проверьте соединение.");
    } finally {
      lock(false);
    }
  }
  const groups = [c.fish, c.shell, c.eggs, c.deli];
  const num = (
    key: "kg" | "minimum" | "stock" | "position" | "expiry",
    label: string,
    max: number,
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={key === "kg" ? 0.001 : key === "stock" ? 0 : 1}
        max={max}
        step={key === "kg" ? 0.001 : 1}
        required={key !== "position" && key !== "expiry"}
        placeholder={key === "position" ? "Авто" : ""}
        defaultValue={key === "minimum" ? minimum : r[key]}
        onChange={(e) =>
          patch({ [key]: e.target.value ? +e.target.value : undefined })
        }
      />
    </label>
  );
  const field = (
    key: "temp" | "species" | "origin" | "size" | "allergens",
    label: string,
    max = 80,
  ) => (
    <label>
      {label}
      <input
        value={r[key] || ""}
        maxLength={max}
        onChange={(e) => patch({ [key]: e.target.value })}
      />
    </label>
  );
  const arrows = pics.length > 1 && (
    <div className="pf-arrows">
      {[-1, 1].map((d) => (
        <button
          type="button"
          key={d}
          aria-label={d < 0 ? "Предыдущее фото" : "Следующее фото"}
          onClick={() => go((i + d + pics.length) % pics.length)}
        >
          {d < 0 ? <ChevronLeft /> : <ChevronRight />}
        </button>
      ))}
    </div>
  );
  return (
    <form onSubmit={save}>
      <nav className="ed-links" aria-label="Разделы карточки">
        <a href="#terms">Цены</a>
        <a href="#rank">Позиция</a>
        <a href="#photos">Фото</a>
        <a href="#specs">Характеристики</a>
      </nav>
      <fieldset disabled={busy} className="ed-grid">
        <div>
          <section>
            <h2>Основные данные</h2>
            <div className="ed-pair">
              <label>
                Артикул
                <input
                  required
                  pattern="[A-Za-z0-9_\-]{1,36}"
                  value={r.sku || ""}
                  onChange={(e) => patch({ sku: e.target.value })}
                />
              </label>
              <label>
                Категория
                <select
                  value={r.group}
                  onChange={(e) => patch({ group: +e.target.value })}
                >
                  {groups.map((v, j) => (
                    <option key={v} value={j + 1}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="ed-row">
              {langs.map((l) => (
                <button
                  type="button"
                  key={l}
                  aria-pressed={lang === l}
                  onClick={() => change(l)}
                >
                  {l.toUpperCase()}
                  {tr(l).name && <Check size={13} />}
                </button>
              ))}
            </div>
            {lang !== "ru" && (
              <button type="button" disabled={!ru.name} onClick={translate}>
                Перевести с русского
              </button>
            )}
            <label>
              Название товара
              <input
                dir="auto"
                maxLength={120}
                value={t.name}
                onChange={(e) => write({ name: e.target.value })}
              />
            </label>
            <label>
              Описание для покупателя
              <textarea
                dir="auto"
                rows={3}
                maxLength={900}
                value={t.description}
                onChange={(e) => write({ description: e.target.value })}
              />
            </label>
          </section>
          <section id="terms">
            <h2>Цена и упаковка</h2>
            <div className="ed-pair">
              <label>
                Цена нетто, €/кг
                <input
                  type="number"
                  required
                  min="0"
                  max="100000"
                  step=".01"
                  value={price}
                  onChange={(e) => {
                    dirty();
                    edit(e.target.value);
                  }}
                />
              </label>
              {num("kg", "Вес ящика, кг", 500)}
              {num("minimum", "Мин. партия, ящ.", 1000)}
              {num("stock", "Остаток, ящ.", 10000)}
              <label>
                До акции, €/кг
                <input
                  type="number"
                  min=".01"
                  step=".01"
                  value={old}
                  onChange={(e) => {
                    dirty();
                    was(e.target.value);
                  }}
                />
              </label>
              <label>
                Статус
                <select
                  value={r.status}
                  onChange={(e) =>
                    patch({ status: e.target.value as Offer["status"] })
                  }
                >
                  {Object.entries({
                    in_stock: "В наличии",
                    out_of_stock: "Нет в наличии",
                    expected: "Ожидается",
                    withdrawn: "Скрыт",
                  }).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p>
              Старая цена включает акционный баннер. Цена 0 означает «По
              запросу».
            </p>
            <div className="ed-mobile ed-total">
              {unit
                ? euro(cents) + " / ящ. · Мин. партия " + euro(cents * minimum)
                : "По запросу"}
            </div>
          </section>
          <section id="rank">
            <h2>Позиция в каталоге</h2>
            <div className="ed-pair">
              {num("position", "Номер позиции", 9999)}
              <label>
                Показывать до
                <input
                  type="date"
                  disabled={!r.position}
                  value={r.until || ""}
                  onChange={(e) =>
                    patch({ until: e.target.value || undefined })
                  }
                />
              </label>
            </div>
            <p>
              1 — первое место. Занятые позиции сдвинутся. Товары без остатка
              идут в конце.
            </p>
            {(
              [
                ["categoryOnly", "Только в выбранной категории"],
                ["weekly", "Улов недели"],
                ["chef", "Выбор шефа"],
              ] as const
            ).map(([k, v]) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={!!r[k]}
                  onChange={(e) => patch({ [k]: e.target.checked })}
                />
                {v}
              </label>
            ))}
          </section>
          <section id="photos">
            <h2>Фотографии · {pics.length}/5</h2>
            <div className="ed-row">
              {pics.map((a, j) => (
                <button
                  type="button"
                  className="ed-thumb"
                  key={j}
                  aria-label={"Фото " + (j + 1)}
                  aria-pressed={i === j}
                  onClick={() => go(j)}
                >
                  <Frame s={a} title="" />
                </button>
              ))}
            </div>
            {pics.length < 5 && (
              <div className="ed-pair">
                {!shared && (
                  <label className="ed-upload">
                    <Upload size={16} /> Загрузить фото
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => {
                        upload(Array.from(e.target.files || []));
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
                <select
                  aria-label="Из библиотеки"
                  value=""
                  onChange={(e) => {
                    patch({ gallery: [...pics, shot(e.target.value)] });
                    go(pics.length);
                  }}
                >
                  <option value="" disabled>
                    Из библиотеки
                  </option>
                  {initial.map((a) => (
                    <option key={a.id} value={a.photo}>
                      {c[a.id]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <p>Первое фото — обложка. Формат 4:3, лучше 1600 × 1200 px.</p>
            {s && (
              <>
                <div className="ed-frame">
                  <Frame s={s} title={t.name} />
                  {arrows}
                </div>
                <div className="ed-row">
                  <button
                    type="button"
                    aria-pressed={s.fit}
                    onClick={() =>
                      adjust({ fit: true, scale: 100, x: 0, y: 0 })
                    }
                  >
                    Вместить
                  </button>
                  <button
                    type="button"
                    aria-pressed={!s.fit}
                    onClick={() =>
                      adjust({ fit: false, scale: 100, x: 0, y: 0 })
                    }
                  >
                    Заполнить
                  </button>
                  <button type="button" onClick={() => adjust({ x: 0, y: 0 })}>
                    По центру
                  </button>
                </div>
                {(["scale", "x", "y"] as const).map((k, j) => (
                  <label key={k}>
                    {["Масштаб", "По горизонтали", "По вертикали"][j]} · {s[k]}%
                    <input
                      type="range"
                      min={j ? -50 : 50}
                      max={j ? 50 : 300}
                      value={s[k]}
                      onChange={(e) => adjust({ [k]: +e.target.value })}
                    />
                  </label>
                ))}
                <div className="ed-row">
                  <button
                    type="button"
                    disabled={!i}
                    onClick={() => {
                      patch({
                        gallery: [s, ...pics.filter((_, j) => j !== i)],
                      });
                      go(0);
                    }}
                  >
                    Сделать обложкой
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      patch({ gallery: pics.filter((_, j) => j !== i) });
                      go(0);
                    }}
                  >
                    Удалить фото
                  </button>
                </div>
              </>
            )}
          </section>
          <section id="specs">
            <h2>Характеристики и хранение</h2>
            <div className="ed-pair">
              <label>
                Состояние
                <select
                  value={r.cold}
                  onChange={(e) => patch({ cold: +e.target.value })}
                >
                  <option value={0}>Охлаждённый</option>
                  <option value={1}>Замороженный</option>
                </select>
              </label>
              <label>
                Обработка
                <select
                  value={r.process || "plain"}
                  onChange={(e) =>
                    patch({ process: e.target.value as Offer["process"] })
                  }
                >
                  <option value="plain">Без обработки</option>
                  {["salt", "coldSmoke", "hotSmoke"].map((k) => (
                    <option key={k} value={k}>
                      {c[k]}
                    </option>
                  ))}
                </select>
              </label>
              {field("temp", "Температура, °C", 35)}
              {num("expiry", "Срок хранения, дней", 3650)}
              {field("species", "Латинское название")}
              {field("origin", "Происхождение / FAO")}
              {field("size", "Калибр")}
              {field("allergens", "Аллергены")}
              <label>
                Способ добычи
                <select
                  value={r.method || ""}
                  onChange={(e) =>
                    patch({ method: e.target.value || undefined })
                  }
                >
                  <option value="">Не указан</option>
                  <option value="wild">Дикий вылов</option>
                  <option value="farm">Аквакультура</option>
                </select>
              </label>
            </div>
          </section>
        </div>
        <aside>
          <section>
            <h2>На витрине · {lang.toUpperCase()}</h2>
            <div className="ed-frame">
              {s ? <Frame s={s} title={t.name} /> : "Добавьте фото"}
              {arrows}
            </div>
            <p>
              {r.sku} · {groups[r.group - 1]}{" "}
              {r.position ? " · № " + r.position : ""}
            </p>
            <h2 dir="auto">{t.name || ru.name || "Новый товар"}</h2>
            <p dir="auto">{t.description || ru.description}</p>
            <div className="ed-head">
              <strong>{unit ? euro(unit) : "По запросу"} / кг</strong>
              <b>{unit ? euro(cents) : "—"} / ящ.</b>
            </div>
            <div className="ed-total">
              Мин. партия · {minimum} ящ. ·{" "}
              {+(minimum * (r.kg || 0)).toFixed(3)} кг{" "}
              <b>{unit ? euro(minimum * cents) : "—"}</b>
            </div>
            <p>
              {r.status === "withdrawn"
                ? "Скрыт"
                : limit({ ...r, cents })
                  ? "Доступно к заказу · " + r.stock + " ящ."
                  : "Заказ недоступен · проверьте статус, цену и остаток"}
            </p>
          </section>
          <div className="ed-save">
            <div role="status">{msg}</div>
            <button disabled={busy}>
              {busy
                ? "Подождите…"
                : shared
                  ? "Сохранить в Preview"
                  : "Сохранить черновик"}
            </button>
            {!shared && (
              <button
                type="button"
                onClick={async () => {
                  if (confirm("Сбросить все личные изменения каталога?")) {
                    await applyOffers([], "reset", "");
                    location.reload();
                  }
                }}
              >
                Сбросить черновик
              </button>
            )}
          </div>
        </aside>
      </fieldset>
    </form>
  );
}
