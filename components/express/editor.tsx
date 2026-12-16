"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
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
  const c = labels("ru");
  const [id, choose] = useState(rows[0]?.id || "");
  const [busy, lock] = useState(false),
    [message, notify] = useState("");
  const p = rows.find((p) => p.id === id);
  const [unit, unitPrice] = useState<number | null>(null);
  const [photo, select] = useState(p?.photo || initial[0].photo);
  function open(row?: Offer) {
    unitPrice(null);
    choose(row?.id || "");
    select(row?.photo || initial[0].photo);
    notify("");
    document.getElementById("editing")?.scrollIntoView();
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const v = (key: string) => String(data.get(key) || "").trim();
    const name = v("name"),
      description = v("description");
    const row: Offer = {
      id: p?.id || "item-" + crypto.randomUUID(),
      sku: v("sku"),
      photo,
      kg: Number(v("kg")),
      cents: Math.round(100 * Number(v("price"))),
      cold: Number(v("cold")),
      group: Number(v("group")),
      temp: v("temp"),
      stock: Number(v("stock")),
      process: v("process") as Offer["process"],
      status: v("status") as Offer["status"],
      weekly: data.has("weekly"),
      chef: data.has("chef"),
      previous: v("previous")
        ? Math.round(Number(v("previous")) * 100)
        : undefined,
      name: p && name === c[p.id] ? undefined : name,
      description:
        p && description === c[p.id + "Desc"] ? undefined : description,
    };
    if (row.previous && row.previous <= row.cents)
      return notify("Обычная цена должна быть выше акционной.");
    if (
      rows.some(
        (r) => r.id !== id && r.sku?.toUpperCase() === row.sku?.toUpperCase(),
      )
    )
      return notify("Этот артикул уже существует.");
    const next = rows
      .filter((r) => r.id !== id)
      .map((r) => (row.previous ? { ...r, previous: undefined } : r));
    next.splice(p ? rows.indexOf(p) : 0, 0, row);
    lock(true);
    try {
      const result = await applyOffers(next, shared ? "shared" : "draft", etag);
      if (result === "shared" || result === "draft") {
        window.location.href = "/#catalog";
        return;
      }
      notify(
        result === "large"
          ? "Черновик переполнен. Сократите описания."
          : result === "conflict"
            ? "Изменения не записаны. Обновите каталог."
            : "Проверьте поля и доступ. Изменения не сохранены.",
      );
    } catch {
      notify("Не удалось сохранить. Проверьте соединение и настройки Preview.");
    } finally {
      lock(false);
    }
  }
  return (
    <main className="rb-editor" lang="ru">
      <div className="ed-top">
        <h1>Управление витриной</h1>
        <Link href="/">В магазин ↗</Link>
        {owner && (
          <form action={logout}>
            <button>Выйти</button>
          </form>
        )}
      </div>
      <p>
        {shared
          ? "Root Admin · Общий каталог Preview. Изменения увидят все пользователи тестовой версии."
          : "Черновик Preview · Изменения видны только в этом браузере в течение 7 дней. Рабочие товары не меняются."}
      </p>
      <div className="ed-columns">
        <aside>
          <button type="button" onClick={() => open()}>
            ＋ Добавить товар
          </button>
          <select
            aria-label="Выбрать товар"
            value={id}
            onChange={(e) => open(rows.find((r) => r.id === e.target.value))}
          >
            <option value="">Новая карточка</option>
            {rows.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name || c[r.id]}
              </option>
            ))}
          </select>
          <nav>
            {rows.map((r) => (
              <button
                key={r.id}
                aria-pressed={id === r.id}
                onClick={() => open(r)}
              >
                <Image
                  alt=""
                  width={50}
                  height={48}
                  unoptimized
                  src={"/images/" + r.photo}
                />
                <span>
                  {r.name || c[r.id]}
                  <small>
                    {r.sku} · {(r.cents / 100).toFixed(2)} € / ящ.
                  </small>
                </span>
              </button>
            ))}
          </nav>
        </aside>
        <form
          key={id}
          id="editing"
          onInput={(e) => {
            const f = new FormData(e.currentTarget);
            const kg = Number(f.get("kg"));
            unitPrice(kg ? Number(f.get("price")) / kg : 0);
          }}
          onSubmit={save}
        >
          <h2>{p ? "Карточка товара" : "Новый товар"}</h2>
          <label>
            Артикул
            <input
              name="sku"
              required
              pattern="[A-Za-z0-9_\-]+"
              maxLength={36}
              defaultValue={p?.sku}
            />
          </label>
          <label>
            Название
            <input
              name="name"
              required
              maxLength={120}
              defaultValue={p?.name || (p ? c[p.id] : "")}
            />
          </label>
          <label className="ed-wide">
            Описание для карточки и страницы товара
            <textarea
              name="description"
              rows={3}
              maxLength={900}
              defaultValue={p?.description ?? (p ? c[p.id + "Desc"] : "")}
            />
          </label>
          <label>
            Фото из каталога
            <select value={photo} onChange={(e) => select(e.target.value)}>
              {initial.map((r) => (
                <option key={r.id} value={r.photo}>
                  {c[r.id]}
                </option>
              ))}
            </select>
          </label>
          <Image
            unoptimized
            width={135}
            height={88}
            src={"/images/" + photo}
            alt="Фото товара"
          />
          <label>
            Категория
            <select name="group" defaultValue={p?.group || 1}>
              {[c.fish, c.shell, c.eggs, c.deli].map((s, i) => (
                <option key={s} value={i + 1}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Обработка
            <select name="process" defaultValue={p?.process || "plain"}>
              <option value="plain">Без обработки</option>
              {["salt", "coldSmoke", "hotSmoke"].map((s) => (
                <option key={s} value={s}>
                  {c[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Хранение
            <select name="cold" defaultValue={p?.cold || 0}>
              <option value="0">Охлаждённое</option>
              <option value="1">Замороженное</option>
            </select>
          </label>
          <label>
            Температура
            <input name="temp" maxLength={35} defaultValue={p?.temp} />
          </label>
          <label>
            Вес ящика, кг
            <input
              name="kg"
              type="number"
              step=".001"
              min=".001"
              max="500"
              required
              defaultValue={p?.kg}
            />
          </label>
          <label>
            Цена ящика, €
            <input
              name="price"
              type="number"
              step=".01"
              min="0"
              max="100000"
              required
              defaultValue={p ? p.cents / 100 : undefined}
            />
            <small>
              {(unit ?? (p ? p.cents / 100 / p.kg : 0)).toFixed(2)} €/кг
            </small>
          </label>
          <label>
            Статус
            <select name="status" defaultValue={p?.status}>
              <option value="in_stock">В продаже</option>
              <option value="out_of_stock">Нет в наличии</option>
              <option value="expected">Ожидается</option>
              <option value="withdrawn">Скрыт</option>
            </select>
          </label>
          <label>
            Остаток, ящики
            <input
              name="stock"
              type="number"
              min="0"
              max="10000"
              required
              defaultValue={p?.stock ?? 0}
            />
          </label>
          <fieldset className="ed-wide">
            <legend>Подборки на главной</legend>
            <label>
              <input type="checkbox" name="weekly" defaultChecked={p?.weekly} />{" "}
              Улов недели
            </label>
            <label>
              <input type="checkbox" name="chef" defaultChecked={p?.chef} />{" "}
              Выбор шефа
            </label>
          </fieldset>
          <label className="ed-wide">
            Обычная цена до скидки, € / ящик
            <input
              type="number"
              name="previous"
              min=".01"
              max="100000"
              step=".01"
              defaultValue={p?.previous ? p.previous / 100 : ""}
            />
            <small>
              Заполните, чтобы перенести акционный баннер на этот товар.
              Оставьте пустым для продажи без акции.
            </small>
          </label>
          {message && (
            <p role="alert" className="ed-wide">
              {message}
            </p>
          )}
          <button disabled={busy}>
            {shared ? "Опубликовать в Preview" : "Сохранить в Preview"}
          </button>
          {!shared && (
            <button
              type="button"
              onClick={async () => {
                if (
                  confirm(
                    "Сбросить все правки тестовой витрины в этом браузере?",
                  )
                ) {
                  await applyOffers([], "reset", "");
                  window.location.reload();
                }
              }}
            >
              Сбросить черновик
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
