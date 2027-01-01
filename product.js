import {
  supportsAutofill,
  tocoPhoto,
  listingPrice,
  backgroundPhoto,
  rupiah,
  priceSelector,
  imageSelector,
  imageName,
} from "./product-fields.js";
import { load } from "cheerio";
export { supportsAutofill as allowed };
export function extract(html, base) {
  const $ = load(html);
  const meta = (k) =>
    $('meta[property="' + k + '"],meta[name="' + k + '"]').attr("content");
  const nodes = [];
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      const v = JSON.parse($(s).text());
      nodes.push(...[v].flat(), ...[v["@graph"] || []].flat());
    } catch {}
  });
  const p = nodes.find((n) => [n?.["@type"]].flat().includes("Product")) || {};
  const offer = [p.offers].flat()[0] || {};
  const currency =
    offer.priceCurrency || meta("product:price:currency") || "IDR";
  let amount = String(
    offer.price ??
      offer.lowPrice ??
      meta("product:price:amount") ??
      meta("og:price:amount") ??
      $("[itemprop=price]").attr("content") ??
      "",
  );
  amount = amount
    .replace(/^(rp\.?|idr)\s*/i, "")
    .replace(/[.,]0{1,2}$/, "")
    .replace(/[.,\s]/g, "");
  const selected = $('img[alt="selected photo"]').first();
  const photo = tocoPhoto(selected.attr("src"), selected.attr("srcset"));
  $("script,style,del,s,strike").remove();
  const heading = $("h1").first().text().trim();
  const price =
    currency !== "IDR"
      ? 0
      : /^\d{1,9}$/.test(amount)
        ? Number(amount)
        : rupiah($(priceSelector).first().text()) ||
          (heading
            ? listingPrice($("body").text().split(heading)[1] || "")
            : 0);
  const mainImage = $(imageSelector).first();
  const src =
    photo ||
    [p.image].flat()[0] ||
    backgroundPhoto(
      $('.magnifier,[style*="susercontent.com/file/"]').first().attr("style"),
    ) ||
    $('link[as="image"][href*=".susercontent.com/file/"]')
      .first()
      .attr("href") ||
    mainImage.attr("src") ||
    meta("og:image");
  let image = "";
  if (src)
    try {
      const url = new URL(src.url || src, base);
      if (url.protocol === "https:" && url.href.length <= 750) image = url.href;
    } catch {}
  const name = String(
    p.name ||
      meta("og:title") ||
      heading.replace(/^Star(?=\s|[A-Z]{2})\s*/, "") ||
      imageName(mainImage.attr("alt") || ""),
  ).slice(0, 130);
  return { name, price, image };
}
export async function lookup(link) {
  let u = new URL(link);
  const signal = AbortSignal.timeout(7500);
  for (let i = 0; i < 5; i++) {
    if (!supportsAutofill(u)) throw Error("unsupported");
    const r = await fetch(u, {
      redirect: "manual",
      signal,
      headers: { Accept: "text/html", "Accept-Language": "id-ID" },
    });
    if (r.status >= 300 && r.status < 400 && r.headers.has("location")) {
      await r.body?.cancel();
      u = new URL(r.headers.get("location"), u);
      continue;
    }
    if (!r.ok || !r.headers.get("content-type")?.includes("text/html"))
      throw Error();
    let size = 0;
    const data = [];
    for await (const chunk of r.body) {
      if ((size += chunk.length) > 3000000) break;
      data.push(chunk);
    }
    const info = extract(Buffer.concat(data).toString(), u);
    if (!info.price && !info.image) throw Error();
    return info;
  }
  throw Error();
}
