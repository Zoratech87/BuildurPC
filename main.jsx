import { Admin, Pagination, Preferences, HardwareSearch } from "./widgets.jsx";
import { tr, display } from "./preferences.js";
import {
  productLink,
  listingTitle,
  copiedProduct,
  rupiah,
  supportsAutofill,
} from "./product-fields.js";
import { api, currentPath, hrefFor, asset } from "./client.js";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Bookmark,
  Plus,
  ArrowUpRight,
  Zap,
  SlidersHorizontal,
  ChevronDown,
  ArrowDownUp,
  LayoutGrid,
  Gamepad2,
  BriefcaseBusiness,
  Video,
  Radio,
  MemoryStick,
  Cpu,
  Gpu,
  Share2,
  X,
  ArrowLeft,
  Check,
  Trash2,
  Minus,
  WandSparkles,
  ExternalLink,
  Box,
  Monitor,
  Copy,
  RotateCcw,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import {
  categories,
  types,
  total,
  part,
  ram,
  money,
  matches,
  validWattlab,
} from "./model";
const wattlab = "https://zoratech87.github.io/Wattlab/";
const cats = ["Semua", ...categories],
  icons = [LayoutGrid, Gamepad2, BriefcaseBusiness, Video, Radio];
const empty = {
  q: "",
  category: "",
  min: "",
  max: "",
  game: "",
  ram: "",
  CPU: "",
  GPU: "",
  low: "",
  high: "",
};
function go(path) {
  history.pushState({}, "", hrefFor(path));
  window.dispatchEvent(new Event("popstate"));
  window.scrollTo(0, 0);
}
function Link({ href, children, ...props }) {
  return (
    <a
      href={hrefFor(href)}
      {...props}
      onClick={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
          e.preventDefault();
          go(href);
        }
      }}
    >
      {children}
    </a>
  );
}
function Watt({ report }) {
  return (
    <a
      className="watt"
      href={report || wattlab}
      target="_blank"
      rel="noopener noreferrer"
    >
      <img src={asset("wattlab.svg")} alt="" />{" "}
      {report ? tr("View WattLab report", "Lihat hasil WattLab") : "WattLab"}{" "}
      <ArrowUpRight size={15} />
    </a>
  );
}
function Header({ saved, refresh }) {
  return (
    <header>
      <div className="wrap bar">
        <Link className="brand" href="/">
          <img src={asset("logo.svg")} />
          BuildurPC
        </Link>
        <nav>
          <Link className={!saved ? "current" : ""} href="/">
            {tr("Explore", "Jelajahi")}
          </Link>
          <Link className={saved ? "current" : ""} href="/tersimpan">
            <Bookmark size={17} />
            {tr("Saved", "Tersimpan")}
          </Link>
          <Watt />
        </nav>
        <Preferences refresh={refresh} />
        <Link
          href="/buat"
          aria-label={tr("Create Build", "Buat Rakitan")}
          className="primary"
        >
          <Plus /> {tr("Create Build", "Buat Rakitan")}
        </Link>
      </div>
    </header>
  );
}
function Photo({ b }) {
  const cover = b.cover || b.parts.find((p) => p.image)?.image || "/hero.webp";
  return (
    <img
      className={"cover " + (cover === "/hero.webp" ? "fallback" : "")}
      src={cover.startsWith("/") ? asset(cover) : cover}
      alt={b.title}
      onError={(e) => {
        e.target.src = asset("hero.webp");
        e.target.classList.add("fallback");
      }}
    />
  );
}
function Author({ b }) {
  const initials = b.author
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
  return (
    <span className="author">
      <span
        style={{
          background: ["#eadfff", "#ffdfcb", "#d1eaea", "#e5ebd1", "#cfe0ff"][
            b.author.charCodeAt(0) % 5
          ],
        }}
      >
        {initials}
      </span>
      {b.author}
    </span>
  );
}
function Save({ b, saved, toggle }) {
  const on = saved.includes(b.id);
  return (
    <button
      className={"square save " + (on ? "saved" : "")}
      aria-label={
        on
          ? tr("Remove from saved", "Hapus dari tersimpan")
          : tr("Save build", "Simpan rakitan")
      }
      aria-pressed={on}
      onClick={() => toggle(b.id)}
    >
      <Bookmark fill={on ? "currentColor" : "none"} />
    </button>
  );
}
function Card({ b, ...actions }) {
  return (
    <article className="card">
      <div className="poster">
        <Photo b={b} />
        <span className="power">
          <Zap fill="currentColor" />
          {b.watts} W
        </span>
        <Save b={b} {...actions} />
      </div>
      <div className="cardbody">
        <h2>
          <Link href={"/r/" + b.id}>{b.title}</Link>
        </h2>
        <div className="price">{money(total(b))}</div>
        <div className="spec">
          {part(b, "CPU") && (
            <span>
              <Cpu />
              {part(b, "CPU")}
            </span>
          )}
          {part(b, "GPU") && (
            <span>
              <Gpu />
              {part(b, "GPU")}
            </span>
          )}
          {ram(b) > 0 && (
            <span>
              <MemoryStick />
              {ram(b)} GB RAM
            </span>
          )}
        </div>
        <div className="foot">
          <Author b={b} />
          <button
            className="square"
            aria-label={tr("Share", "Bagikan")}
            onClick={() => actions.share(b)}
          >
            <Share2 />
          </button>
        </div>
      </div>
    </article>
  );
}
function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="panel">
        <div className="between">
          <h2>{title}</h2>
          <button
            className="square"
            onClick={close}
            aria-label={tr("Close", "Tutup")}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Sharing({ b, close }) {
  const [copied, set] = useState(false);
  const url = new URL(hrefFor("/r/" + b.id), location.href).href;
  return (
    <Modal title={tr("Share build", "Bagikan rakitan")} close={close}>
      <p>
        {b.title} · {money(total(b))}
      </p>
      <div className="line">
        <input value={url} readOnly onFocus={(e) => e.target.select()} />
        <button
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              set(true);
            } catch {
              document.querySelector("dialog input").select();
              document.execCommand("copy") && set(true);
            }
          }}
        >
          {copied ? (
            <>
              <Check />
              {tr("Copied", "Tersalin")}
            </>
          ) : (
            <>
              <Copy />
              {tr("Copy", "Salin")}
            </>
          )}
        </button>
      </div>
    </Modal>
  );
}
function Filters({ f, set, close, builds }) {
  const [draft, update] = useState(f);
  const [reset, resetFields] = useState(0);
  function field(k) {
    return {
      value: draft[k],
      onChange: (e) => update({ ...draft, [k]: e.target.value }),
    };
  }
  const invalid =
    (draft.max && +draft.max < +draft.min) ||
    (draft.high && +draft.high < +draft.low);
  return (
    <Modal title={tr("Filter builds", "Filter rakitan")} close={close}>
      <form
        className="grid"
        onSubmit={(e) => {
          e.preventDefault();
          set(draft);
          close();
        }}
      >
        <label>
          {tr("Min. price (Rp)", "Harga minimum (Rp)")}
          <input type="number" min="0" placeholder="0" {...field("min")} />
        </label>
        <label>
          {tr("Max. price (Rp)", "Harga maksimum (Rp)")}
          <input
            type="number"
            min="0"
            placeholder={tr("No limit", "Tanpa batas")}
            {...field("max")}
          />
        </label>
        <label>
          Game
          <input
            placeholder={tr("e.g. Valorant", "Mis. Valorant")}
            list="games"
            {...field("game")}
          />
          <datalist id="games">
            {[
              ...new Set(
                builds.flatMap((b) => b.games.split(",").map((x) => x.trim())),
              ),
            ].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </datalist>
        </label>
        <label>
          {tr("Minimum RAM (GB)", "RAM minimum (GB)")}
          <input
            type="number"
            min="0"
            placeholder={tr("e.g. 16", "Mis. 16")}
            {...field("ram")}
          />
        </label>
        {["CPU", "GPU"].map((t) => (
          <HardwareSearch
            key={t + reset}
            type={t}
            value={draft[t]}
            select={(x) => update((prev) => ({ ...prev, [t]: x }))}
          />
        ))}
        <small className="full">
          {tr(
            "Performance tiers are approximate. Unlisted models are excluded when a minimum is set.",
            "Urutan performa CPU dan GPU bersifat perkiraan. Model yang belum terdaftar tidak muncul saat filter minimum terkait aktif.",
          )}
        </small>
        <label>
          {tr("Min. power (W)", "Daya minimum (W)")}
          <input type="number" min="0" placeholder="0" {...field("low")} />
        </label>
        <label>
          {tr("Max. power (W)", "Daya maksimum (W)")}
          <input
            type="number"
            min="0"
            placeholder={tr("No limit", "Tanpa batas")}
            {...field("high")}
          />
        </label>
        <div className="full">
          <Watt />
        </div>
        {invalid ? (
          <small className="full error">
            {tr(
              "The maximum must be at least the minimum.",
              "Maksimum harus lebih besar atau sama dengan minimum.",
            )}
          </small>
        ) : null}
        <div className="between full">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              resetFields(reset + 1);
              update({ ...empty, q: f.q, category: f.category });
            }}
          >
            Reset
          </button>
          <button disabled={!!invalid} className="primary">
            {tr("Show results", "Tampilkan hasil")} (
            {builds.filter((b) => matches(b, draft)).length})
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Gallery({ builds, bookmarks, f, set, sort, order, ...actions }) {
  const [filters, open] = useState(false);
  const [current, turn] = useState(1);
  const toolbar = useRef();
  useEffect(() => turn(1), [f, sort, bookmarks]);
  const input = useRef();
  useEffect(() => {
    const fn = (e) => {
      if (
        !filters &&
        e.key === "/" &&
        document.activeElement === document.body
      ) {
        e.preventDefault();
        input.current.focus();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [filters]);
  const count = Object.keys(f).filter(
    (k) => !["category", "q"].includes(k) && f[k],
  ).length;
  const list = builds.filter((b) => matches(b, f));
  const pages = Math.ceil(list.length / 10),
    page = Math.min(current, pages) || 1;
  if (sort !== "Terbaru")
    list.sort((a, b) =>
      sort === "Daya terendah"
        ? a.watts - b.watts
        : (total(a) - total(b)) * (sort === "Termurah" ? 1 : -1),
    );
  return (
    <>
      <section className="hero">
        <img src={asset("hero.webp")} alt="" />
        <div>
          <h1>
            {bookmarks
              ? tr("Saved Builds", "Rakitan Tersimpan")
              : tr("Explore PC Builds", "Jelajahi Rakitan PC")}
          </h1>
          <p>
            {bookmarks
              ? tr(
                  "Builds saved on this device.",
                  "Koleksi rakitan yang kamu simpan di perangkat ini.",
                )
              : tr(
                  "Find inspiration and share your PC build with the community.",
                  "Temukan inspirasi dan bagikan rakitan PC kamu bersama komunitas.",
                )}
          </p>
          <div className="search">
            <Search />
            <input
              aria-label={tr("Search builds", "Cari rakitan")}
              ref={input}
              value={f.q}
              onChange={(e) => set({ ...f, q: e.target.value })}
              placeholder={tr(
                "Search builds, parts, or games…",
                "Cari rakitan, komponen, atau game...",
              )}
            />
            {f.q ? (
              <button
                className="square"
                aria-label={tr("Clear search", "Hapus pencarian")}
                onClick={() => set({ ...f, q: "" })}
              >
                <X />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
        </div>
      </section>
      <div ref={toolbar} className="tools">
        <div className="cats">
          {cats.map((c, i) => {
            const Icon = icons[i],
              val = i ? c : "";
            return (
              <button
                className={f.category === val ? "active" : ""}
                onClick={() => set({ ...f, category: val })}
                key={c}
              >
                <Icon />
                {display(c)}
              </button>
            );
          })}
        </div>
        <div className="line">
          <button
            className={"secondary " + (count ? "accent" : "")}
            onClick={() => open(true)}
          >
            <SlidersHorizontal /> Filter{count ? " (" + count + ")" : ""}
          </button>
          <div className="sort">
            <ArrowDownUp />
            {display(sort)}
            <ChevronDown />
            <select
              aria-label={tr("Sort by", "Urutkan")}
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {["Terbaru", "Termurah", "Termahal", "Daya terendah"].map((s) => (
                <option value={s} key={s}>
                  {display(s)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {(count > 0 || f.q) && (
        <div className="between results">
          <b>
            {tr("Results", "Hasil")} ({list.length})
          </b>
          <button onClick={() => set(empty)}>
            <RotateCcw />
            {tr("Clear all", "Reset semua")}
          </button>
        </div>
      )}
      {list.length ? (
        <section className="cards">
          {list.slice((page - 1) * 10, page * 10).map((b) => (
            <Card key={b.id} b={b} {...actions} />
          ))}
        </section>
      ) : (
        <div className="empty">
          <Monitor />
          <h2>
            {builds.length
              ? tr("No matching builds", "Tidak ada rakitan yang cocok")
              : bookmarks
                ? tr("No saved builds yet", "Belum ada rakitan tersimpan")
                : tr("No community builds yet", "Belum ada rakitan komunitas")}
          </h2>
          {!bookmarks && !builds.length ? (
            <Link className="primary" href="/buat">
              <Plus />
              {tr("Create the first build", "Buat rakitan pertama")}
            </Link>
          ) : bookmarks && !builds.length ? (
            <Link className="secondary" href="/">
              {tr("Explore builds", "Jelajahi rakitan")}
            </Link>
          ) : (
            <button className="secondary" onClick={() => set(empty)}>
              {tr("Clear search", "Reset pencarian")}
            </button>
          )}
        </div>
      )}
      <Pagination
        page={page}
        pages={pages}
        move={(n) => {
          turn(n);
          toolbar.current.scrollIntoView({ block: "start" });
        }}
      />
      {filters && (
        <Filters f={f} builds={builds} set={set} close={() => open(false)} />
      )}
    </>
  );
}
function Back() {
  return (
    <Link className="back" href="/">
      <ArrowLeft /> {tr("Back to gallery", "Kembali ke galeri")}
    </Link>
  );
}
function Details({ b, ...actions }) {
  if (!b)
    return (
      <>
        <Back />
        <h2>{tr("Build not found", "Rakitan tidak ditemukan")}</h2>
      </>
    );
  return (
    <>
      <Back />
      <div className="details">
        <div className="summary">
          <Photo b={b} />
          <div className="pad">
            <Author b={b} />
            <h1>{b.title}</h1>
            <h2>{money(total(b))}</h2>
            <p>{b.categories.map(display).join(" · ")}</p>
            {b.games && (
              <p>
                <Gamepad2 /> {b.games}
              </p>
            )}
            <p>
              <Zap /> {b.watts} W {ram(b) > 0 && " · " + ram(b) + " GB RAM"}
            </p>
            <Watt report={validWattlab(b.wattlab) ? b.wattlab : ""} />
            <div className="line">
              <button className="primary" onClick={() => actions.share(b)}>
                <Share2 />
                {tr("Share build", "Bagikan rakitan")}
              </button>
              <Save b={b} {...actions} />
            </div>
          </div>
        </div>
        <div className="box">
          <h2>{tr("Parts list", "Daftar komponen")}</h2>
          {b.example && (
            <p>
              {tr(
                "Sample build with illustrative prices. Links open product searches.",
                "Contoh rakitan dengan harga ilustratif. Tautan membuka pencarian produk.",
              )}
            </p>
          )}
          {b.parts.map((p, i) => (
            <div className="row" key={i}>
              <div className="thumb">
                {p.image ? (
                  <img
                    src={p.image}
                    onError={(e) => (e.target.src = asset("logo.svg"))}
                  />
                ) : (
                  <Box />
                )}
              </div>
              <div>
                <small>
                  {display(p.type)}
                  {p.type === "RAM" ? " · " + p.gb + " GB/unit" : ""}
                </small>
                <h3>{p.name}</h3>
                {p.url && (
                  <a
                    className="store"
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    {new URL(p.url).hostname.replace(/^www\./, "")}
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
              <div>
                <small>
                  {p.qty} × {money(p.price)}
                </small>
                <b>{money(p.qty * p.price)}</b>
              </div>
            </div>
          ))}
          <div className="between grand">
            <b>{tr("Total price", "Total harga")}</b>
            <h2>{money(total(b))}</h2>
          </div>
        </div>
      </div>
    </>
  );
}
function fresh(type) {
  return {
    key: Math.random(),
    type,
    name: "",
    url: "",
    image: "",
    price: "",
    qty: 1,
    gb: "",
  };
}
function ComponentRow({ p, change, remove, index, publishing }) {
  const [msg, show] = useState("");
  const [busy, wait] = useState(false);
  const pending = useRef(null);
  const supported = supportsAutofill(p.url);

  function stop(message = "") {
    pending.current?.abort();
    pending.current = null;
    wait(false);
    show(message);
  }

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (publishing && pending.current) stop();
  }, [publishing]);

  function applyInfo(info) {
    change((current) => {
      if (current.url !== p.url) return current;
      return {
        ...current,
        name: current.name || info.name || "",
        price: current.price === "" && info.price ? info.price : current.price,
        image: current.image || info.image || "",
      };
    });
  }

  function pasteProduct(event) {
    event.preventDefault();
    const clipboard = event.clipboardData;
    const info = copiedProduct(
      clipboard.getData("text/plain"),
      clipboard.getData("text/html"),
    );
    const hasNewData = ["name", "price", "image"].some(
      (key) => info[key] && p[key] === "",
    );
    if (!hasNewData) {
      show(
        tr(
          "No new details found. Copy a price such as Rp1.215.000 or an <img> tag. Existing values are kept.",
          "Tidak ada data baru. Salin harga seperti Rp1.215.000 atau tag <img> produk. Kolom yang sudah terisi dipertahankan.",
        ),
      );
      return;
    }
    stop(
      tr(
        "Product details added. Check the variant and price.",
        "Data produk ditambahkan. Periksa varian dan harga satuan.",
      ),
    );
    applyInfo(info);
  }

  async function fill() {
    const fallback = listingTitle(p.url);
    function suggestName() {
      if (fallback) applyInfo({ name: fallback });
    }
    const controller = new AbortController();
    pending.current = controller;
    wait(true);
    show(
      tr(
        "Reading the product. You can keep typing.",
        "Sedang membaca produk. Kamu tetap bisa mengisi kolom di bawah.",
      ),
    );
    const timer = setTimeout(() => {
      if (pending.current === controller) {
        suggestName();
        stop(
          tr(
            "No response in 8 seconds. Enter details manually or retry.",
            "Toko belum merespons dalam 8 detik. Isi manual atau coba lagi.",
          ),
        );
      }
    }, 8000);
    try {
      const info = await api("product", { url: p.url }, controller.signal);
      if (controller.signal.aborted) return;
      applyInfo({ ...info, name: info.name || fallback });
      show(
        tr(
          "Check the variant and any voucher prices. Fill in missing details.",
          "Periksa varian dan harga voucher. Lengkapi data yang kosong.",
        ),
      );
    } catch (e) {
      if (!controller.signal.aborted) {
        suggestName();
        show(e.message);
      }
    } finally {
      clearTimeout(timer);
      if (pending.current === controller) {
        pending.current = null;
        wait(false);
      }
    }
  }
  return (
    <fieldset>
      <div className="between">
        <b>
          {tr("Part", "Komponen")} {index + 1}
        </b>
        <button
          type="button"
          className="square"
          aria-label={tr("Remove part", "Hapus komponen")}
          onClick={remove}
        >
          <Trash2 />
        </button>
      </div>
      <div className="grid">
        <label className="full">
          {tr("Product link (optional)", "Link marketplace (opsional)")}
          <div className="line">
            <input
              type="url"
              placeholder="https://tokopedia.com/..."
              value={p.url}
              onPaste={(e) => {
                const url = productLink(e.clipboardData.getData("text/plain"));
                if (url) {
                  e.preventDefault();
                  stop();
                  change({ url });
                }
              }}
              maxLength="750"
              onChange={(e) => {
                stop();
                change({ url: e.target.value });
              }}
            />
            <button
              type="button"
              className="secondary"
              disabled={!supported || publishing}
              onClick={
                busy
                  ? () =>
                      stop(
                        tr(
                          "Cancelled. Enter details manually.",
                          "Pembacaan dibatalkan. Silakan isi manual.",
                        ),
                      )
                  : fill
              }
            >
              {busy ? <X /> : <WandSparkles />}
              {busy ? tr("Cancel", "Batalkan") : tr("Autofill", "Isi otomatis")}
            </button>
          </div>
        </label>
        {p.url && !supported && (
          <small className="full" role="status">
            {tr(
              "Autofill requires a Tokopedia, Shopee or Toco HTTPS link. You can save other links with manually entered details.",
              "Gunakan tautan HTTPS Tokopedia, Shopee, atau Toco untuk isi otomatis. Tautan lain tetap bisa disimpan dengan data manual.",
            )}
          </small>
        )}
        <details className="full product-paste">
          <summary>
            {tr("Paste product details", "Tempel data produk dari toko")}
          </summary>
          <small>
            {tr(
              "Copy the product title, price and image from the store, then paste here. You can also paste an <img> tag or price alone. Only empty fields will be filled.",
              "Salin bagian nama, harga dan gambar di halaman produk, lalu tempel di sini. Bisa juga tempel tag <img> atau harga saja. Hanya kolom kosong yang diisi.",
            )}
          </small>
          <input
            aria-label={tr("Paste product data", "Tempel data produk")}
            placeholder={tr("Paste here (Ctrl+V)", "Tempel di sini (Ctrl+V)")}
            value=""
            onChange={() => {}}
            onPaste={pasteProduct}
          />
        </details>
        <small role="status" className="full" hidden={!msg}>
          {msg}
        </small>
        <label>
          {tr("Type", "Jenis")}
          <select
            value={p.type}
            onChange={(e) => change({ type: e.target.value })}
          >
            {types.map((t) => (
              <option value={t} key={t}>
                {display(t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("Part name", "Nama komponen")}
          <input
            required
            maxLength="130"
            value={p.name}
            placeholder={tr("Brand and model", "Merek dan model")}
            onChange={(e) => change({ name: e.target.value })}
          />
        </label>
        <label>
          {tr("Unit price (Rp)", "Harga satuan (Rp)")}
          <input
            required
            type="number"
            min="0"
            max="999999999"
            value={p.price}
            onPaste={(e) => {
              const price = rupiah(e.clipboardData.getData("text/plain"));
              if (price) {
                e.preventDefault();
                change({ price });
              }
            }}
            placeholder="0"
            onChange={(e) => change({ price: e.target.value })}
          />
        </label>
        <label>
          {tr("Quantity", "Jumlah")}
          <div className="counter">
            <button
              type="button"
              aria-label={tr("Decrease quantity", "Kurangi jumlah")}
              onClick={() => change({ qty: Math.max(1, +p.qty - 1) })}
            >
              <Minus />
            </button>
            <input
              required
              type="number"
              min="1"
              max="99"
              value={p.qty}
              onChange={(e) => change({ qty: e.target.value })}
            />
            <button
              type="button"
              aria-label={tr("Increase quantity", "Tambah jumlah")}
              onClick={() => change({ qty: Math.min(99, +p.qty + 1) })}
            >
              <Plus />
            </button>
          </div>
        </label>
        {p.type === "RAM" && (
          <label className="full">
            {tr("RAM per unit (GB)", "Kapasitas RAM per unit (GB)")}
            <input
              required
              type="number"
              min="1"
              max="1024"
              value={p.gb}
              onChange={(e) => change({ gb: e.target.value })}
            />
          </label>
        )}
        <label className="full">
          {tr("Image URL (optional)", "URL gambar (opsional)")}
          <div className="line">
            {p.image && (
              <img
                className="preview"
                src={p.image}
                onError={(e) => (e.target.src = asset("logo.svg"))}
              />
            )}
            <input
              maxLength="750"
              type="url"
              placeholder="https://..."
              value={p.image}
              onPaste={(e) => {
                if (/<img\b/i.test(e.clipboardData.getData("text/plain")))
                  pasteProduct(e);
              }}
              onChange={(e) => change({ image: e.target.value })}
            />
          </div>
        </label>
        {/[?&]x-expires=/i.test(p.image) && (
          <small className="full">
            {tr(
              "This image link expires. Use a permanent URL to keep the photo visible when sharing.",
              "Tautan gambar ini bersifat sementara. Gunakan URL permanen agar foto tetap tampil saat rakitan dibagikan.",
            )}
          </small>
        )}
        <div className="between full">
          <small>Subtotal</small>
          <b>{money(p.qty * p.price)}</b>
        </div>
      </div>
    </fieldset>
  );
}
function Editor({ save, demo }) {
  const [parts, set] = useState(() => [fresh("CPU")]);
  const [cats, select] = useState(["Gaming"]);
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (busy || !parts.length || !cats.length) return;
    const data = Object.fromEntries(new FormData(e.target));
    data.wattlab = data.wattlab.trim();
    if (!validWattlab(data.wattlab)) {
      warn(
        tr(
          "Paste the link from WattLab’s Share button.",
          "Tempel tautan dari tombol Bagikan WattLab.",
        ),
      );
      return;
    }
    wait(true);
    warn("");
    try {
      const b = await api("builds", {
        ...data,
        categories: cats,
        watts: Number(data.watts),
        parts: parts.map((p) => ({
          ...p,
          price: +p.price,
          qty: +p.qty,
          gb: p.type === "RAM" ? +p.gb : 0,
        })),
      });
      save(b);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <Back />
      <h1>{tr("Create Build", "Buat Rakitan")}</h1>
      <form className="details editor" onSubmit={submit}>
        <div>
          <section className="box">
            <h2>{tr("Build details", "Informasi rakitan")}</h2>
            <div className="grid">
              <label>
                {tr("Build title", "Judul rakitan")}
                <input
                  name="title"
                  maxLength="65"
                  required
                  placeholder={tr("e.g. Midnight Build", "Mis. Midnight Build")}
                />
              </label>
              <label>
                {tr("Builder name", "Nama perakit")}
                <input
                  name="author"
                  maxLength="36"
                  required
                  placeholder={tr("Name or alias", "Nama atau alias")}
                />
              </label>
              <div className="full">
                <b>{tr("Category", "Kategori")}</b>
                <div className="cats">
                  {categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={cats.includes(c) ? "active" : ""}
                      onClick={() =>
                        select(
                          cats.includes(c)
                            ? cats.filter((t) => t !== c)
                            : [...cats, c],
                        )
                      }
                    >
                      {display(c)}
                    </button>
                  ))}
                </div>
              </div>
              <label>
                {tr("Games (optional)", "Game (opsional)")}
                <input
                  name="games"
                  maxLength="200"
                  placeholder="Valorant, GTA V"
                />
              </label>
              <label>
                {tr("Estimated power (W)", "Estimasi daya (W)")}
                <input
                  name="watts"
                  required
                  type="number"
                  min="1"
                  max="10000"
                  placeholder={tr("e.g. 350", "Mis. 350")}
                />
                <Watt />
              </label>
              <label className="full">
                {tr(
                  "WattLab share link (optional)",
                  "Tautan berbagi WattLab (opsional)",
                )}
                <input
                  name="wattlab"
                  type="url"
                  maxLength="16000"
                  placeholder="https://zoratech87.github.io/Wattlab/?build=…"
                />
                <small>
                  {tr(
                    "Shared settings, including your electricity tariff, will be public.",
                    "Pengaturan yang dibagikan, termasuk tarif listrik, akan terlihat publik.",
                  )}
                </small>
              </label>
              <label className="full">
                {tr(
                  "Build photo URL (optional)",
                  "URL foto rakitan (opsional)",
                )}
                <input
                  name="cover"
                  type="url"
                  maxLength="750"
                  placeholder="https://..."
                />
              </label>
            </div>
          </section>
          <div className="intro">
            <h2>{tr("Parts", "Komponen")}</h2>
            <p>
              <strong>
                {tr(
                  "Autofill is available only for Tokopedia, Shopee and Toco.",
                  "Isi otomatis hanya tersedia untuk Tokopedia, Shopee, dan Toco.",
                )}
              </strong>{" "}
              {tr(
                "Results depend on public listings. Enter other stores’ details manually.",
                "Hasil bergantung pada data publik toko. Untuk marketplace lain, masukkan data secara manual.",
              )}
            </p>
          </div>
          {parts.map((p, i) => (
            <ComponentRow
              key={p.key}
              p={p}
              index={i}
              publishing={busy}
              change={(diff) =>
                set((arr) =>
                  arr.map((x) =>
                    x.key !== p.key
                      ? x
                      : typeof diff === "function"
                        ? diff(x)
                        : { ...x, ...diff },
                  ),
                )
              }
              remove={() => set(parts.filter((x) => x.key !== p.key))}
            />
          ))}
          <button
            className="secondary add"
            type="button"
            disabled={parts.length >= 50}
            onClick={() =>
              set([
                ...parts,
                fresh(
                  types.find((t) => !parts.some((p) => p.type === t)) ||
                    "Lainnya",
                ),
              ])
            }
          >
            <Plus />
            {tr("Add part", "Tambah komponen")}
          </button>
        </div>
        <aside className="box">
          <h2>{tr("Summary", "Ringkasan")}</h2>
          {parts.map((p) => (
            <div className="between mini" key={p.key}>
              <span>
                {p.qty} × {p.name || display(p.type)}
              </span>
              <b>{money(p.qty * p.price)}</b>
            </div>
          ))}
          <div className="between grand">
            <b>Total</b>
            <h2>{money(total({ parts }))}</h2>
          </div>
          <p>
            {demo
              ? tr(
                  "Local demo. Builds are stored on this server.",
                  "Mode demo lokal. Rakitan tersimpan di server ini.",
                )
              : tr(
                  "Details and links will appear in the public gallery.",
                  "Informasi dan tautan rakitan akan tampil di galeri publik.",
                )}
          </p>
          {!!error && <p className="error">{error}</p>}
          {(!cats.length || !parts.length) && (
            <p>
              {tr(
                "Choose at least one category and one part.",
                "Pilih minimal satu kategori dan satu komponen.",
              )}
            </p>
          )}
          <button
            className="primary"
            disabled={busy || !cats.length || !parts.length}
          >
            {busy
              ? tr("Saving…", "Menyimpan...")
              : tr("Publish Build", "Terbitkan Rakitan")}
            <ArrowUpRight />
          </button>
        </aside>
      </form>
    </>
  );
}
function App() {
  const [, refresh] = useState(0);
  const [path, setPath] = useState(currentPath()),
    [data, setData] = useState(null),
    [error, warn] = useState("");
  const [saved, mark] = useState(() =>
    JSON.parse(localStorage.getItem("saved") || "[]"),
  );
  const [sharing, share] = useState(null),
    [f, set] = useState(empty),
    [sort, order] = useState("Terbaru");
  useEffect(() => {
    const controller = new AbortController();
    const move = () => {
      setPath(currentPath());
      share(null);
      if (currentPath() === "/tersimpan" || currentPath() === "/") {
        set(empty);
      }
    };
    window.addEventListener("popstate", move, { signal: controller.signal });
    window.addEventListener("hashchange", move, { signal: controller.signal });
    api("builds")
      .then(setData)
      .catch((e) => warn(e.message));
    return () => controller.abort();
  }, []);
  const toggle = (id) => {
    const list = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    mark(list);
    localStorage.setItem("saved", JSON.stringify(list));
  };
  const actions = { saved, toggle, share },
    bookmarks = path === "/tersimpan";
  return (
    <>
      <Header saved={bookmarks} refresh={refresh} />
      <main className="wrap">
        {error ? (
          <div className="empty">
            <p>{error}</p>
            <button className="secondary" onClick={() => location.reload()}>
              {tr("Try again", "Coba lagi")}
            </button>
          </div>
        ) : !data ? (
          <p>{tr("Loading builds…", "Memuat rakitan...")}</p>
        ) : path === "/admin" ? (
          <Admin
            builds={data.builds}
            removed={(id) => {
              setData((prev) => ({
                ...prev,
                builds: prev.builds.filter((x) => x.id !== id),
              }));
              if (saved.includes(id)) toggle(id);
            }}
          />
        ) : path === "/buat" ? (
          <Editor
            demo={data.demo}
            save={(b) => {
              setData({ ...data, builds: [b, ...data.builds] });
              set(empty);
              order("Terbaru");
              go("/r/" + b.id);
              share(b);
            }}
          />
        ) : path.startsWith("/r/") ? (
          <Details
            b={data.builds.find((b) => "/r/" + b.id === path)}
            {...actions}
          />
        ) : (
          <Gallery
            builds={data.builds.filter(
              (b) => !bookmarks || saved.includes(b.id),
            )}
            {...{ bookmarks, f, set, sort, order, ...actions }}
          />
        )}
        {sharing && <Sharing b={sharing} close={() => share(null)} />}
        <footer>
          {tr("Built by", "Dibuat oleh")} <strong>Zoratech &amp; Codex</strong>{" "}
          {data?.demo && tr(" · Local demo", " · Demo lokal")}
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
