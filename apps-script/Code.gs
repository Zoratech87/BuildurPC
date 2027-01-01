// Tempel seluruh berkas ini di Apps Script yang dibuka dari Google Sheets.
// Jalankan setup satu kali dari editor, lalu deploy sebagai Web app.
const HEAD = [
  "ID",
  "Waktu",
  "Judul",
  "Perakit",
  "Kategori",
  "Game",
  "Watt",
  "Foto",
  "Total Rp",
  "RAM GB",
  "Komponen JSON",
];
const CATEGORIES = ["Gaming", "Produktivitas", "Editing", "Streaming"];
const TYPES = [
  "CPU",
  "GPU",
  "RAM",
  "Motherboard",
  "SSD",
  "HDD",
  "PSU",
  "Casing",
  "Pendingin",
  "Kipas",
  "Monitor",
  "Lainnya",
];

function setup() {
  const file = SpreadsheetApp.getActiveSpreadsheet();
  if (!file) throw Error("Buka Apps Script dari menu Ekstensi spreadsheet.");
  const tab = file.getSheetByName("BuildurPC") || file.insertSheet("BuildurPC");
  if (!tab.getLastRow()) {
    tab.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold");
    tab.setFrozenRows(1);
  }
  checkHeader_(tab);
  PropertiesService.getScriptProperties().setProperties({
    spreadsheet: file.getId(),
    grid: String(tab.getSheetId()),
  });
}

function checkHeader_(tab) {
  if (
    !tab ||
    JSON.stringify(tab.getRange(1, 1, 1, HEAD.length).getValues()[0]) !==
      JSON.stringify(HEAD)
  )
    throw Error("Periksa tab BuildurPC. Header tidak cocok.");
}

function sheet_() {
  const props = PropertiesService.getScriptProperties().getProperties();
  const tab = SpreadsheetApp.openById(props.spreadsheet).getSheetByName(
    "BuildurPC",
  );
  checkHeader_(tab);
  if (String(tab.getSheetId()) !== props.grid)
    throw Error("Tab berubah. Jalankan setup lagi.");
  return tab;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function text_(v, limit, optional) {
  if (typeof v !== "string" || v.length > limit || (!optional && !v.trim()))
    throw Error("Teks tidak valid.");
  return v.trim();
}
function number_(v, min, max) {
  if (!Number.isInteger(v) || v < min || v > max)
    throw Error("Angka tidak valid.");
  return v;
}
function link_(value) {
  const s = text_(value, 750, true);
  if (
    s &&
    !/^https?:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,63}(?:[/?#][^\s\\]*)?$/i.test(s)
  )
    throw Error("URL tidak valid.");
  return s;
}
function validate_(b) {
  if (
    !Array.isArray(b.categories) ||
    !b.categories.length ||
    b.categories.length > 4 ||
    !b.categories.every((c) => CATEGORIES.includes(c)) ||
    !Array.isArray(b.parts) ||
    !b.parts.length ||
    b.parts.length > 50
  )
    throw Error("Kategori atau komponen tidak valid.");
  const parts = b.parts.map((p) => {
    if (!TYPES.includes(p.type)) throw Error("Jenis komponen tidak valid.");
    return {
      type: p.type,
      name: text_(p.name, 130),
      url: link_(p.url),
      image: link_(p.image),
      qty: number_(p.qty, 1, 99),
      price: number_(p.price, 0, 999999999),
      gb: p.type === "RAM" ? number_(p.gb, 1, 1024) : 0,
    };
  });
  if (JSON.stringify(parts).length >= 49000)
    throw Error("Data terlalu panjang.");
  return {
    title: text_(b.title, 65),
    author: text_(b.author, 36),
    categories: b.categories,
    games: text_(b.games, 200, true),
    watts: number_(b.watts, 1, 10000),
    cover: link_(b.cover),
    parts,
  };
}

function doGet() {
  try {
    const tab = sheet_();
    const n = tab.getLastRow() - 1;
    const rows = n > 0 ? tab.getRange(2, 1, n, HEAD.length).getValues() : [];
    const builds = [];
    rows.reverse().forEach((r) => {
      if (!r[0]) return;
      try {
        const b = validate_({
          title: r[2],
          author: r[3],
          categories: r[4].split(","),
          games: r[5],
          watts: r[6],
          cover: r[7],
          parts: JSON.parse(r[10]),
        });
        builds.push({ ...b, id: String(r[0]), date: r[1] });
      } catch (e) {
        console.warn("Baris tidak valid pada tab BuildurPC.");
      }
    });
    return json_({ demo: false, builds });
  } catch (e) {
    return json_({
      error:
        "Tidak bisa membaca tab BuildurPC. Periksa izin dan jalankan setup.",
    });
  }
}

// A leading apostrophe keeps user text literal, including formulas and numeric titles.
function literal_(s) {
  return s ? "'" + s : "";
}
function append_(b) {
  const tab = sheet_();
  const id = Utilities.getUuid().replace(/-/g, "").slice(0, 12);
  const date = new Date().toISOString();
  const cost = b.parts.reduce((n, p) => n + p.qty * p.price, 0);
  const ram = b.parts.reduce((n, p) => n + p.qty * p.gb, 0);
  const row = [
    literal_(id),
    literal_(date),
    literal_(b.title),
    literal_(b.author),
    b.categories.join(","),
    literal_(b.games),
    b.watts,
    b.cover,
    cost,
    ram,
    JSON.stringify(b.parts),
  ];
  tab.appendRow(row);
  SpreadsheetApp.flush();
  return { ...b, id, date };
}

function doPost(e) {
  let request;
  try {
    if (e.postData.contents.length > 80000) throw Error();
    request = JSON.parse(e.postData.contents);
    if (request.action === "builds") request.data = validate_(request.data);
    else if (request.action !== "product") throw Error();
  } catch (err) {
    return json_({ error: "Periksa kembali data rakitan dan URL produk." });
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000))
    return json_({ error: "Server sibuk. Coba lagi sebentar." });
  try {
    // Apps Script does not expose a reliable caller IP. Limit bursts across the app.
    const cache = CacheService.getScriptCache();
    const key = request.action + Math.floor(Date.now() / 60000);
    const count = Number(cache.get(key) || 0);
    if (count >= 30)
      return json_({
        error: "Terlalu banyak permintaan. Coba lagi dalam satu menit.",
      });
    cache.put(key, String(count + 1), 120);
    if (request.action === "builds") return json_(append_(request.data));
  } catch (err) {
    return json_({ error: "Penyimpanan gagal. Periksa akses spreadsheet." });
  } finally {
    lock.releaseLock();
  }
  try {
    return json_(product_(request.data.url));
  } catch (err) {
    return json_({
      error:
        "Metadata toko tidak tersedia. Isi harga dan gambar secara manual.",
    });
  }
}

function product_(url) {
  const shops = [
    "tokopedia.com",
    "www.tokopedia.com",
    "m.tokopedia.com",
    "tokopedia.link",
    "tk.tokopedia.com",
    "toco.id",
    "www.toco.id",
  ];
  for (let i = 0; i < 5; i++) {
    const host = /^https:\/\/([a-z0-9.-]+)(?:[/?#]|$)/i.exec(link_(url));
    if (!host || !shops.includes(host[1].toLowerCase())) throw Error();
    const res = UrlFetchApp.fetch(url, {
      followRedirects: false,
      muteHttpExceptions: true,
      headers: { Accept: "text/html" },
    });
    const status = res.getResponseCode();
    if (status >= 300 && status < 400) {
      const h = res.getHeaders();
      const dest = h.Location || h.location;
      url = /^\/(?!\/)/.test(dest) ? "https://" + host[1] + dest : dest;
      continue;
    }
    if (status !== 200) throw Error();
    return parseProduct_(res.getContentText().slice(0, 3000000));
  }
  throw Error();
}

// Fallback for product details rendered in the HTML returned by the store.
function mainFields_(html) {
  const page = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const decode = (s) =>
    (s || "")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&");
  let image = "",
    alt = "";
  for (const tag of page.match(/<img\b[^>]*>/gi) || []) {
    const label = decode((tag.match(/\salt\s*=\s*(["'])(.*?)\1/i) || [])[2]);
    if (/^selected photo$/i.test(label)) {
      const src = decode((tag.match(/\ssrc\s*=\s*(["'])(.*?)\1/i) || [])[2]);
      const srcset = decode(
        (tag.match(/\ssrcset\s*=\s*(["'])(.*?)\1/i) || [])[2],
      );
      let best = /^https:\/\/pix\.toco\.id\//i.test(src) ? src : "";
      if (!best) {
        // Commas inside Toco resize paths are part of the signed URL.
        const candidates = /(https:\/\/pix\.toco\.id\/[^\s"']+)\s+(\d+)w\b/gi;
        let candidate,
          width = 0;
        while ((candidate = candidates.exec(srcset))) {
          if (Number(candidate[2]) > width) {
            best = candidate[1];
            width = Number(candidate[2]);
          }
        }
      }
      if (best && best.length <= 750) {
        image = link_(best);
        break;
      }
      continue;
    }
    if (!(
      /\sdata-testid=["']PDPMainImage["']/i.test(tag) ||
      (/^Gambar /i.test(label) &&
        (/\sfetchpriority=["']high["']/i.test(tag) ||
          / Tokopedia$/i.test(label)))
    ))
      continue;
    const source = decode((tag.match(/\ssrc\s*=\s*(["'])(.*?)\1/i) || [])[2]);
    if (!/^https:\/\//i.test(source)) continue;
    try {
      image = link_(source);
    } catch (e) {
      continue;
    }
    alt = label
      .replace(/^Gambar\s+/i, "")
      .replace(/\s+dari\s+.+\s+Tokopedia$/i, "");
    break;
  }
  const title = page.match(/<h1\b[^>]*>([^<]{1,250})<\/h1>/i);
  const isToco = /^https:\/\/pix\.toco\.id\//i.test(image);
  let tocoAmount = "";
  if (isToco && title) {
    const offset = title.index + title[0].length;
    const region = decode(
      page.slice(offset, offset + 4000).replace(/<[^>]*>/g, " "),
    )
      .trim()
      .slice(0, 300)
      .split(/subtotal|ongkir|cicilan|kondisi|stok|deskripsi/i)[0];
    const values = region.match(/Rp\.?\s*[\d.]+(?:,00)?/gi) || [];
    if (
      values.length === 1 &&
      /^Rp\.?\s*(\d{1,3}(?:\.\d{3})+|\d{1,9})(?:,00)?$/i.test(values[0])
    )
      tocoAmount = values[0];
  }
  const priceTag = page.match(
    /<(?:div|span|p|strong|b)\b[^>]*\s(?:data-testid=["']lblPDPDetailProductPrice["']|itemprop=["']price["']|class=["']price["'])[^>]*>(?:\s*<span\b[^>]*>)?\s*(Rp\.?(?:\s|&nbsp;)*[\d.]+(?:,00)?)\s*</i,
  );
  return {
    name: title ? decode(title[1]).trim() : alt,
    image,
    amount: priceTag ? decode(priceTag[1]) : tocoAmount,
    isToco,
  };
}

function parseProduct_(html) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const key = tag.match(
      /\b(?:name|property|itemprop)\s*=\s*["']([^"']+)["']/i,
    );
    const content = tag.match(/\bcontent\s*=\s*(["'])(.*?)\1/i);
    if (key && content)
      meta[key[1].toLowerCase()] = content[2].replace(/&amp;/g, "&");
  }
  let product = {};
  const pattern =
    /<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(html))) {
    try {
      const value = JSON.parse(match[1]);
      const hit = []
        .concat(value, value["@graph"] || [])
        .find((x) => x && [].concat(x["@type"]).includes("Product"));
      if (hit) {
        product = hit;
        break;
      }
    } catch (e) {}
  }
  const offer = [].concat(product.offers)[0] || {};
  const currency =
    offer.priceCurrency || meta["product:price:currency"] || "IDR";
  const fields = mainFields_(html);
  const raw = String(
    offer.price ||
      offer.lowPrice ||
      meta["product:price:amount"] ||
      meta["og:price:amount"] ||
      meta.price ||
      fields.amount ||
      "",
  )
    .replace(/^(rp\.?|idr)\s*/i, "")
    .replace(/[.,]0{1,2}$/, "")
    .replace(/[.,\s]/g, "");
  const price = currency === "IDR" && /^\d{1,9}$/.test(raw) ? Number(raw) : 0;
  const src = fields.isToco
    ? fields.image
    : [].concat(product.image)[0] || meta["og:image"] || "";
  let image = "";
  try {
    image = link_(src.url || src);
  } catch (e) {}
  if (!image) image = fields.image;
  if (!price && !image) throw Error();
  return {
    price,
    image,
    name: String(product.name || meta["og:title"] || fields.name || "").slice(
      0,
      130,
    ),
  };
}
