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
  const pic =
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
  const price =
    rupiah(main?.textContent || "") ||
    rupiah(root.textContent || "") ||
    (prices.size === 1 && !/subtotal|ongkir|cicilan/i.test(plain)
      ? [...prices][0]
      : 0);
  const title =
    root
      .querySelector('h1,[data-testid="lblPDPDetailProductName"]')
      ?.textContent.trim() ||
    imageName(pic?.getAttribute("alt") || "") ||
    (lines.length <= 4 &&
    price &&
    /[a-z]/i.test(lines[0]) &&
    !/^rp[.\s\d]/i.test(lines[0]) &&
    !/^https?:/i.test(lines[0])
      ? lines[0]
      : "");
  const image = (pic?.getAttribute("src") || "").trim();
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
