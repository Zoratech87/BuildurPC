const hosts = new Set([
  "tokopedia.com",
  "www.tokopedia.com",
  "m.tokopedia.com",
  "tokopedia.link",
  "tk.tokopedia.com",
  "toco.id",
  "www.toco.id",
]);
export function supportsAutofill(u) {
  if (typeof u === "string") {
    try {
      u = new URL(u);
    } catch {
      return false;
    }
  }
  return Boolean(
    u &&
    u.protocol === "https:" &&
    hosts.has(u.hostname) &&
    !u.port &&
    !u.username &&
    !u.password,
  );
}

// Toco resize URLs contain commas in their path. Match descriptors, not commas.
export function tocoPhoto(src = "", srcset = "") {
  if (/^https:\/\/pix\.toco\.id\//i.test(src)) return src;
  let best = "",
    width = 0;
  for (const match of srcset.matchAll(
    /(https:\/\/pix\.toco\.id\/[^\s"']+)\s+(\d+)w\b/gi,
  )) {
    if (Number(match[2]) > width) {
      best = match[1];
      width = Number(match[2]);
    }
  }
  return best;
}

export function tocoPrice(afterTitle) {
  const region = afterTitle
    .slice(0, 300)
    .split(/subtotal|ongkir|cicilan|kondisi|stok|deskripsi/i)[0];
  const values = region.match(/Rp\.?\s*[\d.]+(?:,00)?/gi) || [];
  return values.length === 1 ? rupiah(values[0]) : 0;
}

// Only consider the main product, never the cart subtotal or suggested items.
export function rupiah(text) {
  const match = text
    .trim()
    .match(/^Rp\.?\s*(\d{1,3}(?:\.\d{3})+|\d{1,9})(?:,00)?$/i);
  const amount = match && Number(match[1].replaceAll(".", ""));
  return amount && amount <= 999999999 ? amount : 0;
}

export const priceSelector =
  '[data-testid="lblPDPDetailProductPrice"], [itemprop="price"], .price';
export const imageSelector =
  'img[fetchpriority="high"][alt^="Gambar "], img[data-testid="PDPMainImage"], img[alt^="Gambar "][alt$="Tokopedia"]';

export function imageName(alt) {
  if (/^selected photo$/i.test(alt.trim())) return "";
  return alt
    .replace(/^Gambar\s+/i, "")
    .replace(/\s+dari\s+.+\s+Tokopedia$/i, "")
    .trim();
}

export function copiedProduct(plain, rich) {
  // A detached template keeps markup inert. Never display or upload the original clipboard.
  const template = document.createElement("template");
  const raw = /<(?:img|h1|div|span|p)\b/i.test(plain);
  template.innerHTML = (raw ? plain : rich || "").slice(0, 300000);
  const root = template.content;
  root
    .querySelectorAll("script,style,del,s,strike")
    .forEach((el) => el.remove());
  const selected = root.querySelector('img[alt="selected photo"]');
  const photo = tocoPhoto(
    selected?.getAttribute("src") || "",
    selected?.getAttribute("srcset") || "",
  );
  const pic =
    selected ||
    root.querySelector(imageSelector) ||
    (root.querySelectorAll("img").length === 1
      ? root.querySelector("img")
      : null);
  const lines = (raw ? "" : plain)
    .split(/[\r\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const prices = new Set(lines.map(rupiah).filter(Boolean));
  const main = root.querySelector(priceSelector);
  const heading = root
    .querySelector('h1,[data-testid="lblPDPDetailProductName"]')
    ?.textContent.trim();
  const price =
    rupiah(main?.textContent || "") ||
    rupiah(root.textContent || "") ||
    (photo && heading
      ? tocoPrice(root.textContent.split(heading).at(-1))
      : 0) ||
    (prices.size === 1 && !/subtotal|ongkir|cicilan/i.test(plain)
      ? [...prices][0]
      : 0);
  const title =
    heading ||
    imageName(pic?.getAttribute("alt") || "") ||
    (lines.length <= 4 &&
    price &&
    /[a-z]/i.test(lines[0]) &&
    !/^rp[.\s\d]/i.test(lines[0]) &&
    !/^https?:/i.test(lines[0])
      ? lines[0]
      : "");
  const image = photo || (pic?.getAttribute("src") || "").trim();
  return {
    price,
    name: title.slice(0, 130),
    image:
      /^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,63}\/[^\s\\]*$/i.test(image) &&
      image.length <= 750
        ? image
        : "",
  };
}
