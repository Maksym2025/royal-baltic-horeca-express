"use client";
import {
  useEffect,
  useState,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  LayoutDashboard,
  Package,
  Boxes,
  GalleryHorizontalEnd,
  Images,
  ReceiptText,
  Languages,
  ArrowUpRight,
  ArrowLeft,
  Plus,
  Search,
  Download,
  ChevronRight,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Anchor,
  Star,
  ChefHat,
  Store,
  ArrowRight,
} from "lucide-react";
import { type Offer, type Receipt, limit, shot } from "@/lib/express-offers";
import { logout } from "@/app/admin/store/actions";
import { labels } from "./copy";
import { Frame } from "./photos";
import { Product } from "./editor";
import styles from "./workspace.module.css";

const nav = [
  ["Обзор", LayoutDashboard],
  ["Товары", Package],
  ["Остатки", Boxes],
  ["Витрина", GalleryHorizontalEnd],
  ["Медиатека", Images],
  ["Переводы", Languages],
  ["Заказы", ReceiptText],
] as const;
const ru = labels("ru");
const groups = ["Все категории", ru.fish, ru.shell, ru.eggs, ru.deli];
const languages = ["ru", "fr", "en", "de", "ar"] as const;
const title = (p: Offer) =>
  p.translations?.ru?.name || p.name || ru[p.id] || p.sku || p.id;
const unit = (p: Offer) => p.unit ?? Math.round(p.cents / p.kg);
const euro = (n: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "EUR" }).format(
    n / 100,
  );
const state = (p: Offer, displayOnly = false) =>
  p.status === "withdrawn"
    ? "Скрыт"
    : displayOnly ? p.status === "expected" ? "Ожидается" : p.status === "in_stock" ? "В наличии" : "Нет в наличии"
    : limit(p)
      ? "В наличии"
      : p.status === "expected"
        ? "Ожидается"
        : p.stock && p.status === "in_stock"
          ? "Проверить"
          : "Нет в наличии";
function cover(p: Offer) {
  return p.gallery?.[0] ?? { ...shot(p.photo), fit: false };
}
function exportRows(items: Offer[], displayOnly = false) {
  const lines = [
    [
      "Артикул",
      "Товар",
      "Категория",
      "€/кг",
      "€/ящ.",
      "кг/ящ.",
      "Мин. ящ.",
      "Остаток, ящ.",
      "Статус",
    ],
    ...items.map((p) => [
      p.sku,
      title(p),
      groups[p.group],
      unit(p) / 100,
      p.cents / 100,
      p.kg,
      p.minimum || 1,
      p.stock,
      state(p, displayOnly),
    ]),
  ];
  const data = lines
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\ufeff", data], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "HoReCa-Preview.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
/** Adapted from TailAdmin Free MetricCard (2023 TailAdmin, MIT); see docs/licenses. */
function MetricCard({
  icon,
  label,
  value,
  note,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  note: string;
}) {
  return (
    <div className={styles.metric}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <dt>{label}</dt>
      <dd>{value}</dd>
      <dd className={styles.note}>{note}</dd>
    </div>
  );
}

function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  return () => window.removeEventListener("storage", fn);
}
function snapshot() {
  try {
    return localStorage.getItem("express:test:receipts") || "[]";
  } catch {
    return "[]";
  }
}
function Orders({ rows }: { rows: Offer[] }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  let orders: Receipt[] = [];
  try {
    const values = JSON.parse(raw);
    if (Array.isArray(values))
      orders = values.filter(
        (x) =>
          typeof x?.reference === "string" &&
          x.reference.startsWith("TEST-") &&
          Number.isFinite(x.amount) &&
          Array.isArray(x.lines) &&
          x.lines.every(
            (l: Receipt["lines"][number]) =>
              typeof l?.id === "string" &&
              Number.isInteger(l.n) &&
              Number.isFinite(l.cents),
          ),
      );
  } catch {}
  return (
    <section className={styles.panel}>
      <h2>Тестовые заказы · {orders.length}</h2>
      <p>История этого браузера. Реальные заказы и оплаты ведутся в CRM.</p>
      {orders.length === 0 ? (
        <p>После тестового оформления здесь появится состав заказа.</p>
      ) : (
        orders.map((o) => (
          <details key={o.reference}>
            <summary>
              {o.reference} · {euro(o.amount)}
            </summary>
            {o.lines.map((l) => {
              const p = rows.find((x) => x.id === l.id);
              return (
                <p key={l.id}>
                  {p ? title(p) : l.id} · {l.n} ящ. · {euro(l.cents * l.n)}
                </p>
              );
            })}
          </details>
        ))
      )}
    </section>
  );
}

export function Editor({
  rows,
  owner = false,
  shared = false,
  etag = "",
  netlifyEditor = false,
  versions = {},
}: {
  rows: Offer[];
  owner?: boolean;
  shared?: boolean;
  etag?: string;
  netlifyEditor?: boolean;
  versions?: Record<string,number>;
}) {
  const [page, setPage] = useState(0),
    [editing, edit] = useState<string | null>(null),
    [dirty, mark] = useState(false);
  const [query, search] = useState(""),
    [group, filter] = useState(0),
    [status, choose] = useState("Все статусы"),
    [sort, order] = useState("default");
  const [saved, notice] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (location.hash === "#saved") {
      notice(true);
      setPage(1);
      history.replaceState(null, "", location.pathname);
    }
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  const visible = rows.filter((p) => p.status !== "withdrawn"),
    available = visible.filter((p) => netlifyEditor ? p.status==="in_stock" : limit(p)),
    waiting = visible.filter((p) => netlifyEditor ? p.status!=="in_stock" : !limit(p));
  function go(target: number, selected = "Все статусы", category = 0) {
    if (dirty && !confirm("Закрыть карточку без сохранения?")) return;
    mark(false);
    edit(null);
    setPage(target);
    filter(category);
    choose(selected);
    order("default");
    search("");
    notice(false);
    menu.current?.close();
    window.scrollTo(0, 0);
  }
  function open(id: string) {
    notice(false);
    edit(id);
    window.scrollTo(0, 0);
  }
  const current = rows.find((p) => p.id === editing);
  const filtered = rows.filter(
    (p) =>
      (!group || p.group === group) &&
      (status === "Все статусы" ||
        (status === "Недоступны"
          ? waiting.includes(p)
          : status === "Улов недели"
            ? p.weekly
            : status === "Выбор шефа"
              ? p.chef
              : state(p, netlifyEditor) === status)) &&
      [p.sku, title(p), p.species, p.origin]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort !== "default")
    filtered.sort((a, b) =>
      sort === "name"
        ? title(a).localeCompare(title(b), "ru")
        : sort === "stock"
          ? a.stock - b.stock
          : sort === "price"
            ? unit(a) - unit(b)
            : (a.position ?? 9999) - (b.position ?? 9999),
    );
  const sidebar = (
    <>
      <div className={styles.brand}>
        <Anchor size={27} />
        <div>
          Royal Baltic<small>HoReCa Express</small>
        </div>
      </div>
      <nav aria-label="Разделы магазина">
        {nav.map(([label, Icon], i) => (
          <button
            key={label}
            aria-current={page === i ? "page" : undefined}
            onClick={() => go(i)}
          >
            <Icon size={19} />
            {label}
            {i === 1 && <small>{rows.length}</small>}
          </button>
        ))}
      </nav>
      <div className={styles.bottom}>
        <a href="/#catalog" target="_blank" rel="noreferrer">
          <Store size={18} />
          Открыть магазин
          <ArrowUpRight size={16} />
        </a>
        {owner ? (
          <form action={logout}>
            <button>
              <LogOut size={18} />
              Выйти
            </button>
          </form>
        ) : (
          <a href="/admin/store/login">
            <ShieldCheck size={18} />
            Вход владельца
          </a>
        )}
      </div>
    </>
  );
  function table(items: Offer[]) {
    return (
      <div className={styles.table}>
        <table>
          <thead>
            <tr>
              <th>Товар</th>
              {page === 5 ? (
                languages.map((l) => <th key={l}>{l.toUpperCase()}</th>)
              ) : (
                <>
                  {page !== 0 && (
                    <th>{page === 3 ? "Подборки" : "Цена / ящик"}</th>
                  )}
                  <th>Цена / кг</th>
                  <th>Остаток</th>
                  {page === 2 && <th>Мин. заказ</th>}
                  <th>Статус</th>
                </>
              )}
              <th aria-label="Открыть" />
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} onClick={() => open(p.id)}>
                <td>
                  <button className={styles.product} onClick={() => open(p.id)}>
                    <span className={styles.thumb}>
                      <Frame s={cover(p)} title="" />
                    </span>
                    <span>
                      {title(p)}
                      <small>
                        {p.sku} · {p.kg} кг
                      </small>
                    </span>
                  </button>
                </td>
                {page === 5 ? (
                  languages.map((l) => (
                    <td key={l} data-label={l.toUpperCase() + " "}>
                      {p.translations?.[l]?.name ||
                      labels(l)[p.id] ||
                      (l === "ru" && p.name) ? (
                        <span title="Название заполнено">✓</span>
                      ) : (
                        "—"
                      )}
                    </td>
                  ))
                ) : (
                  <>
                    {page !== 0 && (
                      <td data-label={page === 3 ? "" : "ящ. · "}>
                        {page === 3
                          ? [
                              p.weekly && "Улов недели",
                              p.chef && "Выбор шефа",
                              p.position && "№ " + p.position,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"
                          : p.cents
                            ? euro(p.cents)
                            : "—"}
                      </td>
                    )}
                    <td data-label="кг · ">{unit(p) ? euro(unit(p)) : "—"}</td>
                    <td>{p.stock} ящ.</td>
                    {page === 2 && (
                      <td data-label="мин. ">{p.minimum || 1} ящ.</td>
                    )}
                    <td>
                      <span className={styles.pill} data-ok={netlifyEditor ? p.status==="in_stock" : !!limit(p)}>
                        {state(p, netlifyEditor)}
                      </span>
                    </td>
                  </>
                )}
                <td>
                  <ChevronRight size={16} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className={styles.shell} dir="ltr" lang="ru">
      <aside className={styles.sidebar}>{sidebar}</aside>
      <dialog className={styles.drawer} ref={menu}>
        <button aria-label="Закрыть меню" onClick={() => menu.current?.close()}>
          <X />
        </button>
        {sidebar}
      </dialog>
      <div className={styles.main}>
        <header className={styles.bar}>
          <button
            className={styles.menu}
            onClick={() => menu.current?.showModal()}
            aria-label="Открыть меню"
          >
            <Menu />
          </button>
          <b>HoReCa Express</b>
          <span>/</span>
          {nav[page][0]}
          <span className={styles.preview}>
            {netlifyEditor ? "Тестовая витрина" : shared ? "Общий Preview" : "Личный Preview"}
          </span>
          <a
            href="/#catalog"
            aria-label="Открыть магазин"
            target="_blank"
            rel="noreferrer"
          >
            <ArrowUpRight size={20} />
          </a>
        </header>
        <main className={styles.content}>
          {editing !== null ? (
            <>
              <div className={styles.heading}>
                <button
                  className={styles.secondary}
                  onClick={() => {
                    if (
                      !dirty ||
                      confirm("Отменить несохранённые изменения?")
                    ) {
                      edit(null);
                      mark(false);
                    }
                  }}
                >
                  <ArrowLeft size={17} />
                  Назад
                </button>
                <h1>{current ? title(current) : "Новый товар"}</h1>
              </div>
              <div className="rb-editor">
                <Product
                  key={editing}
                  rows={rows}
                  p={current}
                  shared={shared}
                  etag={etag}
                  netlifyVersion={netlifyEditor ? versions[editing] ?? 0 : undefined}
                  dirty={() => mark(true)}
                  onSaved={() => {
                    mark(false);
                    setTimeout(
                      () =>
                        location.replace(
                          location.pathname + "?saved=" + Date.now() + "#saved",
                        ),
                      60,
                    );
                  }}
                />
              </div>
            </>
          ) : (
            <>
              <div className={styles.heading}>
                <div>
                  <h1>{page === 0 ? "Обзор магазина" : nav[page][0]}</h1>
                  <p>
                    {netlifyEditor ? "Тестовая витрина · без продаж и складских операций" : page === 6
                      ? "Только тестовые операции"
                      : page === 5
                        ? "Проверка названий на пяти языках"
                        : page === 3
                          ? "Откройте товар, чтобы изменить подборки и позицию."
                          : shared
                            ? "Общий тестовый каталог"
                            : "Черновик хранится в этом браузере 7 дней. Фото остаются на устройстве."}
                  </p>
                </div>
                {page !== 6 && (
                  <button className={styles.primary} onClick={() => open("")}>
                    <Plus size={18} />
                    Добавить товар
                  </button>
                )}
              </div>
              {saved && <p role="status">Каталог обновлён</p>}
              {page === 0 ? (
                <>
                  <dl className={styles.metrics}>
                    {[
                      [Package, "Всего товаров", rows.length, "Все карточки"],
                      [
                        CheckCircle2,
                        "В наличии",
                        available.length,
                        netlifyEditor ? "Витринный остаток" : "Можно заказать",
                      ],
                      [AlertCircle, "Недоступны", waiting.length, "На витрине"],
                      [
                        Boxes,
                        "Остаток, ящ.",
                        available.reduce((a, p) => a + p.stock, 0),
                        "Доступные товары",
                      ],
                    ].map(([I, label, n, note], i) => {
                      const Icon = I as typeof Package;
                      return (
                        <div
                          key={i}
                          onClick={() =>
                            go(
                              i === 3 ? 2 : 1,
                              [
                                "Все статусы",
                                "В наличии",
                                "Недоступны",
                                "В наличии",
                              ][i],
                            )
                          }
                        >
                          <MetricCard
                            icon={<Icon size={20} />}
                            label={String(label)}
                            value={<button>{String(n)}</button>}
                            note={String(note)}
                          />
                        </div>
                      );
                    })}
                  </dl>
                  <div className={styles.overview}>
                    <section className={styles.panel}>
                      <div className={styles.row}>
                        <h2>Каталог</h2>
                        <button onClick={() => go(1)}>
                          Все товары <ArrowRight size={15} />
                        </button>
                      </div>
                      {table(rows.slice(0, 6))}
                    </section>
                    <div className={styles.rail}>
                      <section className={styles.panel}>
                        <h2>Категории</h2>
                        {groups.slice(1).map((name, i) => {
                          const n = visible.filter(
                            (p) => p.group === i + 1,
                          ).length;
                          return (
                            <button
                              key={name}
                              className={styles.group}
                              onClick={() => go(1, "Все статусы", i + 1)}
                            >
                              {name}
                              <b>{n}</b>
                              <span>
                                <i
                                  style={{
                                    width:
                                      (100 * n) / (visible.length || 1) + "%",
                                  }}
                                />
                              </span>
                            </button>
                          );
                        })}
                      </section>
                      <section className={styles.panel}>
                        <h2>На витрине</h2>
                        {(
                          [
                            ["weekly", "Улов недели", Star],
                            ["chef", "Выбор шефа", ChefHat],
                          ] as const
                        ).map(([k, label, Icon]) => (
                          <button
                            key={k}
                            className={styles.collection}
                            onClick={() => go(3, label)}
                          >
                            <Icon size={18} />
                            {label}
                            <b>{visible.filter((p) => p[k]).length}</b>
                            <ChevronRight size={16} />
                          </button>
                        ))}
                      </section>
                    </div>
                  </div>
                </>
              ) : page === 6 ? (
                netlifyEditor ? <section className={styles.panel}><h2>Заказы отключены</h2><p>Тестовая витрина не принимает заказы. Рабочие заказы остаются в CRM.</p></section> : <Orders rows={rows} />
              ) : (
                <section className={styles.panel}>
                  <div className={styles.tools}>
                    <label>
                      <Search size={17} />
                      <input
                        aria-label="Поиск"
                        placeholder="Название или артикул"
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                    <select
                      aria-label="Категория"
                      value={group}
                      onChange={(e) => filter(+e.target.value)}
                    >
                      {groups.map((x, i) => (
                        <option value={i} key={i}>
                          {x}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Статус"
                      value={status}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {[
                        "Все статусы",
                        "В наличии",
                        "Недоступны",
                        "Нет в наличии",
                        "Ожидается",
                        "Скрыт",
                        "Проверить",
                        "Улов недели",
                        "Выбор шефа",
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Сортировка"
                      value={sort}
                      onChange={(e) => order(e.target.value)}
                    >
                      <option value="default">По умолчанию</option>
                      <option value="name">По названию</option>
                      <option value="price">По цене за кг</option>
                      <option value="stock">По остатку</option>
                      <option value="position">По позиции</option>
                    </select>
                    <button
                      className={styles.secondary}
                      onClick={() => exportRows(filtered, netlifyEditor)}
                      disabled={!filtered.length}
                    >
                      <Download size={16} />
                      CSV
                    </button>
                  </div>
                  <div className={styles.row}>
                    <b>Найдено товаров · {filtered.length}</b>
                    <button onClick={() => go(page)}>Сбросить фильтры</button>
                  </div>
                  {!filtered.length ? (
                    <p>Нет подходящих товаров</p>
                  ) : page === 4 ? (
                    <div className={styles.gallery}>
                      {filtered.map((p) => (
                        <button key={p.id} onClick={() => open(p.id)}>
                          <Frame s={cover(p)} title="" />
                          {title(p)}
                          <small>{p.gallery?.length || 1} из 5 фото</small>
                        </button>
                      ))}
                    </div>
                  ) : (
                    table(filtered)
                  )}
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
