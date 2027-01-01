const hosts = new Set([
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

export function listingPrice(afterTitle) {
  const region = afterTitle
    .slice(0, 300)
    .split(
      /subtotal|ongkir|cicilan|kondisi|stok|deskripsi|voucher|potongan|pengiriman|installment|shipping|\d+x\s*Rp/i,
    )[0];
  const values =
    region.match(/Rp\.?\s*[\d.]+(?:,00)?(?![\d.]|rb|jt|k\b)/gi) || [];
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
  '#pdp_comp-product_media img[fetchpriority="high"], img[src*=".susercontent.com/file/"][alt], img[fetchpriority="high"][alt^="Gambar "], img[data-testid="PDPMainImage"], img[alt^="Gambar "][alt$="Tokopedia"]';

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
  const raw = /<(?:img|h1|div|span|p|link)\b/i.test(plain);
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
  const prices = new Set(
    lines
      .map((line) => rupiah(line.split(/dengan voucher/i)[0]))
      .filter(Boolean),
  );
  const firstLine = lines[0]?.replace(/^Star\s+/, "") || "";
  const hasTitle =
    /[a-z]/i.test(firstLine) &&
    !/^(?:rp[.\s\d]|https?:|subtotal|ongkir|cicilan|voucher|potongan|pengiriman|diskon)/i.test(
      firstLine,
    );
  const textPrice = hasTitle ? listingPrice(lines.slice(1).join(" ")) : 0;
  const main = root.querySelector(priceSelector);
  const heading = root
    .querySelector('h1,[data-testid="lblPDPDetailProductName"]')
    ?.textContent.trim();
  const price =
    rupiah(main?.textContent || "") ||
    rupiah(root.textContent || "") ||
    (heading ? listingPrice(root.textContent.split(heading)[1] || "") : 0) ||
    textPrice ||
    (prices.size === 1 && !/subtotal|ongkir|cicilan/i.test(plain)
      ? [...prices][0]
      : 0);
  const title =
    heading?.replace(/^Star(?=\s|[A-Z]{2})\s*/, "") ||
    imageName(pic?.getAttribute("alt") || "") ||
    (hasTitle && price ? firstLine : "");
  const image =
    photo ||
    backgroundPhoto(
      root
        .querySelector('.magnifier,[style*="susercontent.com/file/"]')
        ?.getAttribute("style"),
    ) ||
    root
      .querySelector('link[as="image"][href*=".susercontent.com/file/"]')
      ?.getAttribute("href") ||
    (pic?.getAttribute("src") || "").trim();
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

export function listingTitle(link) {
  if (!supportsAutofill(link)) return "";
  const url = new URL(link);
  let slug = "";
  if (/^(www\.|m\.)?tokopedia\.com$/.test(url.hostname))
    slug = url.pathname.match(/^\/[^/]+\/([^/]+)\/?$/)?.[1] || "";
  if (/^(www\.)?shopee\.co\.id$/.test(url.hostname))
    slug = url.pathname.match(/^\/(.+)-i\.\d+\.\d+\/?$/)?.[1] || "";
  if (/^(www\.)?toco\.id$/.test(url.hostname))
    slug =
      url.pathname.match(/^\/listing\/([^/]+?)(?:-\d{10,}-\w+)?\/?$/)?.[1] ||
      "";
  try {
    return decodeURIComponent(slug)
      .replace(/[-_+]+/g, " ")
      .trim()
      .replace(/\b(?:rtx|gtx|rx|ssd|gb|pcie|nvidia|ddr\d|nvme)\b/gi, (w) =>
        w.toUpperCase(),
      )
      .slice(0, 130);
  } catch {
    return "";
  }
}
export function productLink(text) {
  const link = text.match(/https:\/\/[^\s<>"']+/i)?.[0];
  if (!link || !supportsAutofill(link)) return "";
  const url = new URL(link);
  if (/^(?:www\.|m\.)?(?:tokopedia\.com|shopee\.co\.id)$/.test(url.hostname)) {
    for (const key of [...url.searchParams.keys()]) {
      if (
        /^(?:utm_|extParam$|spm$|sp_atk$|xptdk$|t_id$|t_st$|t_pp$|uls_trackid$|share_channel$)/i.test(
          key,
        )
      )
        url.searchParams.delete(key);
    }
  }
  return url.href;
}
export function backgroundPhoto(style) {
  return (
    style?.match(
      /background-image:\s*url\(["']?(https:\/\/[a-z0-9.-]+\.(?:tokopedia-static\.net|susercontent\.com)\/[^'")\s]+)/i,
    )?.[1] || ""
  );
}
