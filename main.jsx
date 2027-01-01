import { copiedProduct, rupiah, supportsAutofill } from "./product-fields.js";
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
  tiers,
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
function Watt() {
  return (
    <a
      className="watt"
      href={wattlab}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Zap size={17} /> Kalkulator Daya <ArrowUpRight size={15} />
    </a>
  );
}
function Header({ saved }) {
  return (
    <header>
      <div className="wrap bar">
        <Link className="brand" href="/">
          <img src={asset("logo.svg")} />
          BuildurPC
        </Link>
        <nav>
          <Link className={!saved ? "current" : ""} href="/">
            Jelajahi
          </Link>
          <Link className={saved ? "current" : ""} href="/tersimpan">
            <Bookmark size={17} />
            Tersimpan
          </Link>
          <Watt />
        </nav>
        <Link href="/buat" className="primary">
          <Plus /> Buat Rakitan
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
      aria-label={on ? "Hapus dari tersimpan" : "Simpan rakitan"}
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
            aria-label="Bagikan"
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
          <button className="square" onClick={close} aria-label="Tutup">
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
    <Modal title="Bagikan rakitan" close={close}>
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
              Tersalin
            </>
          ) : (
            <>
              <Copy />
              Salin
            </>
          )}
        </button>
      </div>
    </Modal>
  );
}
function Filters({ f, set, close, builds }) {
  const [draft, update] = useState(f);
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
    <Modal title="Filter rakitan" close={close}>
      <form
        className="grid"
        onSubmit={(e) => {
          e.preventDefault();
          set(draft);
          close();
        }}
      >
        <label>
          Harga minimum (Rp)
          <input type="number" min="0" placeholder="0" {...field("min")} />
        </label>
        <label>
          Harga maksimum (Rp)
          <input
            type="number"
            min="0"
            placeholder="Tanpa batas"
            {...field("max")}
          />
        </label>
        <label>
          Game
          <input placeholder="Mis. Valorant" list="games" {...field("game")} />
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
          RAM minimum (GB)
          <input
            type="number"
            min="0"
            placeholder="Mis. 16"
            {...field("ram")}
          />
        </label>
        {["CPU", "GPU"].map((t) => (
          <label key={t}>
            {t} minimum
            <select {...field(t)}>
              <option value="">Semua</option>
              {tiers[t].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ))}
        <small className="full">
          Urutan performa CPU dan GPU bersifat perkiraan. Model yang belum
          terdaftar tidak muncul saat filter minimum terkait aktif.
        </small>
        <label>
          Daya minimum (W)
          <input type="number" min="0" placeholder="0" {...field("low")} />
        </label>
        <label>
          Daya maksimum (W)
          <input
            type="number"
            min="0"
            placeholder="Tanpa batas"
            {...field("high")}
          />
        </label>
        <div className="full">
          <Watt />
        </div>
        {invalid ? (
          <small className="full error">
            Maksimum harus lebih besar atau sama dengan minimum.
          </small>
        ) : null}
        <div className="between full">
          <button
            type="button"
            className="secondary"
            onClick={() => update({ ...empty, q: f.q, category: f.category })}
          >
            Reset
          </button>
          <button disabled={!!invalid} className="primary">
            Tampilkan {builds.filter((b) => matches(b, draft)).length} rakitan
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Gallery({ builds, bookmarks, f, set, sort, order, ...actions }) {
  const [filters, open] = useState(false);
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
          <h1>{bookmarks ? "Rakitan Tersimpan" : "Jelajahi Rakitan PC"}</h1>
          <p>
            {bookmarks
              ? "Koleksi rakitan yang kamu simpan di perangkat ini."
              : "Temukan inspirasi dan bagikan rakitan PC kamu bersama komunitas."}
          </p>
          <div className="search">
            <Search />
            <input
              aria-label="Cari rakitan"
              ref={input}
              value={f.q}
              onChange={(e) => set({ ...f, q: e.target.value })}
              placeholder="Cari rakitan, komponen, atau game..."
            />
            {f.q ? (
              <button
                className="square"
                aria-label="Hapus pencarian"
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
      <div className="tools">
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
                {c}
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
            {sort}
            <ChevronDown />
            <select
              aria-label="Urutkan"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {["Terbaru", "Termurah", "Termahal", "Daya terendah"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {(count > 0 || f.q) && (
        <div className="between results">
          <b>{list.length} rakitan ditemukan</b>
          <button onClick={() => set(empty)}>
            <RotateCcw />
            Reset semua
          </button>
        </div>
      )}
      {list.length ? (
        <section className="cards">
          {list.map((b) => (
            <Card key={b.id} b={b} {...actions} />
          ))}
        </section>
      ) : (
        <div className="empty">
          <Monitor />
          <h2>
            {builds.length
              ? "Tidak ada rakitan yang cocok"
              : bookmarks
                ? "Belum ada rakitan tersimpan"
                : "Belum ada rakitan komunitas"}
          </h2>
          {!bookmarks && !builds.length ? (
            <Link className="primary" href="/buat">
              <Plus />
              Buat rakitan pertama
            </Link>
          ) : bookmarks && !builds.length ? (
            <Link className="secondary" href="/">
              Jelajahi rakitan
            </Link>
          ) : (
            <button className="secondary" onClick={() => set(empty)}>
              Reset pencarian
            </button>
          )}
        </div>
      )}
      {filters && (
        <Filters f={f} builds={builds} set={set} close={() => open(false)} />
      )}
    </>
  );
}
function Back() {
  return (
    <Link className="back" href="/">
      <ArrowLeft /> Kembali ke galeri
    </Link>
  );
}
function Details({ b, ...actions }) {
  if (!b)
    return (
      <>
        <Back />
        <h2>Rakitan tidak ditemukan</h2>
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
            <p>{b.categories.join(" · ")}</p>
            {b.games && (
              <p>
                <Gamepad2 /> {b.games}
              </p>
            )}
            <p>
              <Zap /> {b.watts} W {ram(b) > 0 && " · " + ram(b) + " GB RAM"}
            </p>
            <Watt />
            <div className="line">
              <button className="primary" onClick={() => actions.share(b)}>
                <Share2 />
                Bagikan rakitan
              </button>
              <Save b={b} {...actions} />
            </div>
          </div>
        </div>
        <div className="box">
          <h2>Daftar komponen</h2>
          {b.example && (
            <p>
              Contoh rakitan dengan harga ilustratif. Tautan membuka pencarian
              produk.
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
                  {p.type}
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
            <b>Total harga</b>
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
    const fields = [
      ["name", "nama"],
      ["price", "harga"],
      ["image", "gambar"],
    ]
      .filter(([key]) => info[key] && p[key] === "")
      .map(([, label]) => label);
    if (!fields.length) {
      show(
        "Tidak ada data baru. Salin harga seperti Rp1.215.000 atau tag <img> produk. Kolom yang sudah terisi dipertahankan.",
      );
      return;
    }
    stop(
      "Berhasil mengisi " +
        fields.join(", ") +
        ". Periksa kembali varian dan harga satuan.",
    );
    applyInfo(info);
  }

  async function fill() {
    const controller = new AbortController();
    pending.current = controller;
    wait(true);
    show("Sedang membaca produk. Kamu tetap bisa mengisi kolom di bawah.");
    const timer = setTimeout(() => {
      if (pending.current === controller)
        stop("Toko belum merespons dalam 8 detik. Isi manual atau coba lagi.");
    }, 8000);
    try {
      const info = await api("product", { url: p.url }, controller.signal);
      if (controller.signal.aborted) return;
      applyInfo(info);
      show(
        "Periksa harga, gambar, dan varian produk. Lengkapi data yang kosong.",
      );
    } catch (e) {
      if (!controller.signal.aborted) show(e.message);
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
        <b>Komponen {index + 1}</b>
        <button
          type="button"
          className="square"
          aria-label="Hapus komponen"
          onClick={remove}
        >
          <Trash2 />
        </button>
      </div>
      <div className="grid">
        <label className="full">
          Link marketplace (opsional)
          <div className="line">
            <input
              type="url"
              placeholder="https://tokopedia.com/..."
              value={p.url}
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
                  ? () => stop("Pembacaan dibatalkan. Silakan isi manual.")
                  : fill
              }
            >
              {busy ? <X /> : <WandSparkles />}
              {busy ? "Batalkan" : "Isi otomatis"}
            </button>
          </div>
        </label>
        {p.url && !supported && (
          <small className="full" role="status">
            Gunakan tautan HTTPS Tokopedia atau Toco untuk isi otomatis. Tautan
            lain tetap bisa disimpan dengan data manual.
          </small>
        )}
        <details className="full product-paste">
          <summary>Tempel data produk dari toko</summary>
          <small>
            Salin bagian nama, harga dan gambar di halaman produk, lalu tempel
            di sini. Bisa juga tempel tag &lt;img&gt; atau harga saja. Hanya
            kolom kosong yang diisi.
          </small>
          <input
            aria-label="Tempel data produk"
            placeholder="Tempel di sini (Ctrl+V)"
            value=""
            onChange={() => {}}
            onPaste={pasteProduct}
          />
        </details>
        <small role="status" className="full" hidden={!msg}>
          {msg}
        </small>
        <label>
          Jenis
          <select
            value={p.type}
            onChange={(e) => change({ type: e.target.value })}
          >
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Nama komponen
          <input
            required
            maxLength="130"
            value={p.name}
            placeholder="Merek dan model"
            onChange={(e) => change({ name: e.target.value })}
          />
        </label>
        <label>
          Harga satuan (Rp)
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
          Jumlah
          <div className="counter">
            <button
              type="button"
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
              onClick={() => change({ qty: Math.min(99, +p.qty + 1) })}
            >
              <Plus />
            </button>
          </div>
        </label>
        {p.type === "RAM" && (
          <label className="full">
            Kapasitas RAM per unit (GB)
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
          URL gambar (opsional)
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
            Tautan gambar ini bersifat sementara. Gunakan URL permanen agar foto
            tetap tampil saat rakitan dibagikan.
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
      <h1>Buat Rakitan</h1>
      <form className="details editor" onSubmit={submit}>
        <div>
          <section className="box">
            <h2>Informasi rakitan</h2>
            <div className="grid">
              <label>
                Judul rakitan
                <input
                  name="title"
                  maxLength="65"
                  required
                  placeholder="Mis. Midnight Build"
                />
              </label>
              <label>
                Nama perakit
                <input
                  name="author"
                  maxLength="36"
                  required
                  placeholder="Nama atau alias"
                />
              </label>
              <div className="full">
                <b>Kategori</b>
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
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <label>
                Game (opsional)
                <input
                  name="games"
                  maxLength="200"
                  placeholder="Valorant, GTA V"
                />
              </label>
              <label>
                Estimasi daya (W)
                <input
                  name="watts"
                  required
                  type="number"
                  min="1"
                  max="10000"
                  placeholder="Mis. 350"
                />
                <Watt />
              </label>
              <label className="full">
                URL foto rakitan (opsional)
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
            <h2>Komponen</h2>
            <p>
              <strong>
                Isi otomatis hanya tersedia untuk Tokopedia dan Toco.
              </strong>{" "}
              Hasil bergantung pada data publik toko. Untuk marketplace lain,
              masukkan data secara manual.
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
            Tambah komponen
          </button>
        </div>
        <aside className="box">
          <h2>Ringkasan</h2>
          {parts.map((p) => (
            <div className="between mini" key={p.key}>
              <span>
                {p.qty} × {p.name || p.type}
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
              ? "Mode demo lokal. Rakitan tersimpan di server ini."
              : "Informasi dan tautan rakitan akan tampil di galeri publik."}
          </p>
          {!!error && <p className="error">{error}</p>}
          {(!cats.length || !parts.length) && (
            <p>Pilih minimal satu kategori dan satu komponen.</p>
          )}
          <button
            className="primary"
            disabled={busy || !cats.length || !parts.length}
          >
            {busy ? "Menyimpan..." : "Terbitkan Rakitan"}
            <ArrowUpRight />
          </button>
        </aside>
      </form>
    </>
  );
}
function App() {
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
      <Header saved={bookmarks} />
      <main className="wrap">
        {error ? (
          <div className="empty">
            <p>{error}</p>
            <button className="secondary" onClick={() => location.reload()}>
              Coba lagi
            </button>
          </div>
        ) : !data ? (
          <p>Memuat rakitan...</p>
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
          BuildurPC {data?.demo && " · Mode demo lokal dengan contoh rakitan"}
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
