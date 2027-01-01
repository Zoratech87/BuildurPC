import React, { useState, useEffect, useRef } from "react";
import {
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
  LogOut,
} from "lucide-react";
import { tr, preferences } from "./preferences.js";
import { tiers, normalize, modelQuery } from "./hardware.js";
import { api } from "./client.js";
import { money, total } from "./model.js";

export function Preferences({ refresh }) {
  const { lang, dataset } = document.documentElement;
  const dark = dataset.theme === "dark";
  function apply(language, theme) {
    preferences(language, theme);
    localStorage.setItem("language", language);
    localStorage.setItem("theme", theme);
    refresh((x) => x + 1);
  }
  return (
    <div className="preferences">
      <button
        className="lang"
        title={tr("Bahasa Indonesia", "English")}
        onClick={() => apply(lang === "id" ? "en" : "id", dataset.theme)}
        aria-label={tr("Switch to Indonesian", "Ganti ke bahasa Inggris")}
      >
        <span className={lang === "en" ? "chosen" : ""}>EN</span>
        <span className={lang === "id" ? "chosen" : ""}>ID</span>
      </button>
      <button
        className="square"
        aria-label={
          dark ? tr("Light mode", "Mode terang") : tr("Dark mode", "Mode gelap")
        }
        onClick={() => apply(lang, dark ? "light" : "dark")}
      >
        {dark ? <Sun /> : <Moon />}
      </button>
    </div>
  );
}

export function HardwareSearch({ type, value, select }) {
  const [input, set] = useState(value);
  const [open, show] = useState(false);
  const [index, highlight] = useState(0);
  const ref = useRef(null);
  const list = type + "-results";
  const query = modelQuery(input);
  const options = tiers[type].filter((x) => normalize(x).includes(query));
  useEffect(() => {
    if (open)
      ref.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index, open]);
  function choose(x) {
    set(x);
    select(x);
    show(false);
  }
  const label = tr("Minimum " + type, type + " minimum");
  return (
    <div className="combo">
      <label htmlFor={type}>{label}</label>
      <div className="combo-field">
        <Search />
        <input
          type="search"
          id={type}
          role="combobox"
          placeholder={tr("Search ", "Cari ") + type}
          value={input}
          autoComplete="off"
          aria-expanded={open}
          aria-controls={open ? list : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            open && options[index] ? list + index : undefined
          }
          onFocus={(e) => {
            show(true);
            highlight(0);
            e.target.select();
          }}
          onBlur={() => {
            show(false);
            if (input && !value) set("");
          }}
          onChange={(e) => {
            const text = e.target.value;
            set(text);
            show(true);
            highlight(0);
            select(
              text
                ? tiers[type].find((x) => normalize(x) === modelQuery(text)) ||
                    ""
                : "",
            );
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && open) {
              e.preventDefault();
              e.stopPropagation();
              show(false);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              show(true);
              highlight(
                Math.max(
                  0,
                  Math.min(
                    options.length - 1,
                    index + (e.key === "ArrowUp" ? -1 : 1),
                  ),
                ),
              );
            }
            if (e.key === "Enter" && open) {
              e.preventDefault();
              if (options[index]) choose(options[index]);
            }
          }}
        />
      </div>
      {open && (
        <div role="listbox" id={list} ref={ref} className="suggestions">
          {options.map((name, i) => (
            <button
              type="button"
              tabIndex={-1}
              key={name}
              role="option"
              aria-selected={index === i}
              id={list + i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(name)}
            >
              {name}
            </button>
          ))}
          {!options.length && (
            <small>{tr("No matching model", "Model tidak ditemukan")}</small>
          )}
        </div>
      )}
    </div>
  );
}

export function Pagination({ page, pages, move }) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button
        className="secondary"
        aria-label={tr("Previous page", "Halaman sebelumnya")}
        disabled={page === 1}
        onClick={() => move(page - 1)}
      >
        <ChevronLeft />
      </button>
      <span>
        {tr("Page", "Halaman")} {page} / {pages}
      </span>
      <button
        className="secondary"
        aria-label={tr("Next page", "Halaman berikutnya")}
        disabled={page === pages}
        onClick={() => move(page + 1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
}

export function Admin({ builds, removed }) {
  const [token, session] = useState("");
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  const [query, search] = useState("");
  useEffect(() => {
    if (!token) return;
    const timer = setTimeout(() => {
      session("");
      warn(
        tr("Session expired. Sign in again.", "Sesi berakhir. Masuk kembali."),
      );
    }, 900000);
    return () => clearTimeout(timer);
  }, [token]);
  async function request(action, data) {
    wait(true);
    warn("");
    try {
      const result = await api(action, data);
      if (action === "login") {
        if (!result.token)
          throw Error(
            tr(
              "Update Apps Script first.",
              "Perbarui Apps Script terlebih dahulu.",
            ),
          );
        session(result.token);
      } else if (action === "delete" && result.deleted === data.id)
        removed(data.id);
    } catch (e) {
      warn(e.message);
      if (action === "delete") session("");
    } finally {
      if (action === "logout") session("");
      wait(false);
    }
  }
  return (
    <section className={"box admin " + (token ? "" : "login")}>
      <div className="between">
        <h2>
          {token
            ? tr("Manage builds", "Kelola rakitan")
            : tr("Admin sign in", "Masuk admin")}
        </h2>
        {token && (
          <button disabled={busy} onClick={() => request("logout", { token })}>
            <LogOut />
            {tr("Sign out", "Keluar")}
          </button>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {token ? (
        <>
          <input
            type="search"
            placeholder={tr(
              "Search by title or builder",
              "Cari judul atau perakit",
            )}
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {builds
            .filter((b) =>
              (b.title + " " + b.author)
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
            .map((b) => (
              <div key={b.id} className="between mini">
                <div>
                  <h3>{b.title}</h3>
                  <small>
                    {b.author} · {money(total(b))} · {b.id}
                  </small>
                </div>
                <button
                  className="secondary error"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        tr("Permanently delete", "Hapus permanen") +
                          " “" +
                          b.title +
                          "” (" +
                          b.id +
                          ")?",
                      )
                    )
                      request("delete", { id: b.id, token });
                  }}
                >
                  <Trash2 />
                  {tr("Delete", "Hapus")}
                </button>
              </div>
            ))}
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = Object.fromEntries(new FormData(form));
            form.reset();
            request("login", data);
          }}
        >
          <label>
            {tr("Username", "Nama pengguna")}
            <input required name="username" autoComplete="username" />
          </label>
          <label>
            {tr("Password", "Kata sandi")}
            <input
              required
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </label>
          <button disabled={busy} className="primary">
            {tr("Sign in", "Masuk")}
          </button>
        </form>
      )}
    </section>
  );
}
