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
  "WattLab",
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
  const header = tab.getRange(1, 1, 1, HEAD.length).getValues()[0];
  if (
    !header[11] &&
    JSON.stringify(header.slice(0, 11)) === JSON.stringify(HEAD.slice(0, 11))
  ) {
    if (!tab.getRange(1, 12, tab.getLastRow(), 1).isBlank())
      throw Error("Kolom L tidak kosong.");
    tab.getRange(1, 12).setValue("WattLab");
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
    wattlab: wattlab_(b.wattlab),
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
          wattlab: r[11],
        });
        builds.push({ ...b, id: String(r[0]), date: r[1] });
      } catch (e) {
        console.warn("Baris tidak valid pada tab BuildurPC.");
      }
    });
    return json_({ demo: false, builds, apiVersion: 2 });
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
    b.wattlab,
  ];
  tab.appendRow(row);
  SpreadsheetApp.flush();
  return { ...b, id, date };
}

// Private server-side configuration only. Set ADMIN_PASSWORD in Script Properties.
// Tokens live only in the script cache and the current admin tab's memory.
function admin_(action, data, cache) {
  const props = PropertiesService.getScriptProperties().getProperties();
  const password = props.ADMIN_PASSWORD;
  if (!password) return json_({ error: "ADMIN_DISABLED" });
  if (action === "login") {
    const attempts = Number(cache.get("loginFailures") || 0);
    if (attempts >= 5) return json_({ error: "ADMIN_LIMIT" });
    const candidate = typeof data.password === "string" ? data.password : "";
    const expected = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      password,
      Utilities.Charset.UTF_8,
    );
    const received = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      candidate,
      Utilities.Charset.UTF_8,
    );
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++)
      mismatch |= expected[i] ^ received[i];
    if (data.username !== "admin" || mismatch !== 0) {
      cache.put("loginFailures", String(attempts + 1), 300);
      return json_({ error: "ADMIN_DENIED" });
    }
    cache.remove("loginFailures");
    const token = Utilities.getUuid() + Utilities.getUuid();
    cache.put("adminSession", token, 900);
    return json_({ token });
  }
  const active = cache.get("adminSession");
  if (!active || typeof data.token !== "string" || active !== data.token)
    return json_({ error: "ADMIN_SESSION" });
  if (action === "logout") {
    cache.remove("adminSession");
    return json_({ ok: true });
  }
  if (
    action !== "delete" ||
    typeof data.id !== "string" ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(data.id)
  )
    return json_({ error: "ADMIN_DENIED" });
  const tab = sheet_();
  const n = tab.getLastRow() - 1;
  const ids = n > 0 ? tab.getRange(2, 1, n, 1).getValues() : [];
  const index = ids.findIndex((r) => String(r[0]) === data.id);
  if (index < 0) return json_({ error: "ADMIN_NOT_FOUND" });
  tab.deleteRow(index + 2);
  SpreadsheetApp.flush();
  return json_({ deleted: data.id });
}

function wattlab_(value) {
  if (value == null || value === "") return "";
  const url = text_(value, 16000, false);
  if (
    !/^https:\/\/zoratech87\.github\.io\/Wattlab\/(?:index\.html)?\?(?:[^#\s\\]*&)?build=[^&#\s\\]+(?:[&#][^\s\\]*)?$/.test(
      url,
    )
  )
    throw Error("Invalid WattLab URL");
  return url;
}

function doPost(e) {
  let request;
  try {
    if (e.postData.contents.length > 80000) throw Error();
    request = JSON.parse(e.postData.contents);
    if (request.action === "builds") request.data = validate_(request.data);
    else if (
      !["product", "login", "logout", "delete"].includes(request.action) ||
      !request.data
    )
      throw Error();
  } catch (err) {
    return json_({ error: "Periksa kembali data rakitan dan URL produk." });
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000))
    return json_({ error: "Server sibuk. Coba lagi sebentar." });
  try {
    // Apps Script does not expose a reliable caller IP. Limit bursts across the app.
    const cache = CacheService.getScriptCache();
    if (["login", "logout", "delete"].includes(request.action))
      return admin_(request.action, request.data, cache);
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
    "shopee.co.id",
    "www.shopee.co.id",
    "s.shopee.co.id",
    "shope.ee",
    "toco.id",
    "www.toco.id",
  ];
  for (let i = 0; i < 5; i++) {
    const host = /^https:\/\/([a-z0-9.-]+)(?:[/?#]|$)/i.exec(link_(url));
    if (!host || !shops.includes(host[1].toLowerCase())) throw Error();
    const res = UrlFetchApp.fetch(url, {
      followRedirects: false,
      muteHttpExceptions: true,
      headers: { Accept: "text/html", "Accept-Language": "id-ID" },
    });
    const status = res.getResponseCode();
    if (status >= 300 && status < 400) {
      const h = res.getHeaders();
      const dest = h.Location || h.location;
      url = /^\/\//.test(dest)
        ? "https:" + dest
        : /^\//.test(dest)
          ? "https://" + host[1] + dest
          : dest;
      continue;
    }
    if (status !== 200) throw Error();
    return parseProduct_(res.getContentText().slice(0, 3000000));
  }
  throw Error();
}

// Fallback for product details rendered in the HTML returned by the store.
function mainFields_(html) {
  const page = html.replace(
    /<(script|style|s|del|strike)\b[^>]*>[\s\S]*?<\/\1>/gi,
    "",
  );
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
  if (!image) {
    const css = decode(
      page.match(/background-image:\s*url\(([^)]{1,1024})\)/i)?.[1],
    ).replace(/['"]/g, "");
    const shopeeImg = page.match(
      /<img\b[^>]*\ssrc=["'](https:\/\/[\w.-]+\.susercontent\.com\/file\/[^"']+)["']/i,
    )?.[1];
    const shopee = page.match(
      /<link\b(?=[^>]*\bas=["']image["'])[^>]*\shref=["'](https:\/\/[\w.-]+\.susercontent\.com\/file\/[^"']+)["']/i,
    )?.[1];
    const fallback =
      /^https:\/\/[\w.-]+\.(?:tokopedia-static\.net|susercontent\.com)\//i.test(
        css,
      )
        ? css
        : decode(shopee || shopeeImg);
    if (fallback && fallback.length <= 750) image = link_(fallback);
  }
  const title = page.match(/<h1\b[^>]*>([\s\S]{1,1500}?)<\/h1>/i);
  const isToco = /^https:\/\/pix\.toco\.id\//i.test(image);
  let listingAmount = "";
  if (title) {
    const offset = title.index + title[0].length;
    const region = decode(
      page.slice(offset, offset + 4000).replace(/<[^>]*>/g, " "),
    )
      .trim()
      .slice(0, 300)
      .split(
        /subtotal|ongkir|cicilan|kondisi|stok|deskripsi|voucher|potongan|pengiriman|installment|shipping|\d+x\s*Rp/i,
      )[0];
    const values =
      region.match(/Rp\.?\s*[\d.]+(?:,00)?(?![\d.]|rb|jt|k\b)/gi) || [];
    if (
      values.length === 1 &&
      /^Rp\.?\s*(\d{1,3}(?:\.\d{3})+|\d{1,9})(?:,00)?$/i.test(values[0])
    )
      listingAmount = values[0];
  }
  const priceTag = page.match(
    /<(?:div|span|p|strong|b)\b[^>]*\s(?:data-testid=["']lblPDPDetailProductPrice["']|itemprop=["']price["']|class=["']price["'])[^>]*>(?:\s*<span\b[^>]*>)?\s*(Rp\.?(?:\s|&nbsp;)*[\d.]+(?:,00)?)\s*</i,
  );
  return {
    name: title
      ? decode(title[1].replace(/<[^>]*>/g, " "))
          .replace(/\s+/g, " ")
          .trim()
          .replace(/^Star(?=\s|[A-Z]{2})\s*/, "")
      : alt,
    image,
    amount: priceTag ? decode(priceTag[1]) : listingAmount,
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
    : [].concat(product.image)[0] || fields.image || meta["og:image"] || "";
  let image = "";
  try {
    image = link_(src.url || src);
  } catch (e) {}
  if (!image) image = fields.image;
  if (!price && !image && !product.name) throw Error();
  return {
    price,
    image,
    name: String(product.name || meta["og:title"] || fields.name || "").slice(
      0,
      130,
    ),
  };
}
