import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "./demo.js";
import { matches, total, ram } from "./model.js";
import { allowed, extract } from "./product.js";
import { build, sheets } from "./storage.js";
const b = { ...demo[2], cover: "", date: new Date().toISOString() };
test("price and RAM respect quantities", () => {
  assert.equal(total(b), 11250000);
  assert.equal(ram(b), 16);
  assert.equal(total({ parts: [{ price: 199000, qty: 3 }] }), 597000);
});
test("combined filters and search", () => {
  const f = {
    min: "9000000",
    max: "12000000",
    q: "rtx 3060 12 gb",
    game: "valorant",
    low: 300,
    high: 320,
    GPU: "RTX 3060",
    CPU: "Ryzen 5 5600",
    ram: 16,
  };
  assert.deepEqual(
    demo.filter((x) => matches(x, f)),
    [demo[2]],
  );
  assert.deepEqual(
    demo.filter((x) =>
      matches(x, {
        q: "saya mau rakit pc dengan yang penting ada komponen rtx 3060 12gb misal",
      }),
    ),
    [demo[2]],
  );
  for (const [key, value] of Object.entries({
    min: 12000000,
    max: 10000000,
    game: "elden ring",
    low: 400,
    high: 319,
    ram: 32,
    GPU: "RTX 4070",
    CPU: "Ryzen 7 7800X3D",
    category: "Editing",
  }))
    assert(!matches(b, { ...f, [key]: value }));
});
test("metadata parser", () => {
  assert.deepEqual(
    extract(
      '<script type="application/ld+json">{"@type":"Product","name":"GPU","offers":[{"price":"3400000.00"}],"image":["/card.jpg"]}</script>',
      "https://toco.id/p",
    ),
    { name: "GPU", price: 3400000, image: "https://toco.id/card.jpg" },
  );
  assert.equal(
    extract('<meta property="product:price:amount" content="Rp 1.250.000">')
      .price,
    1250000,
  );
});
test("restrict product fetch host and validate submissions", () => {
  for (const u of [
    "https://toco.id/listing/test",
    "https://shopee.co.id/item",
    "https://s.shopee.co.id/abc",
    "https://www.toco.id/listing/x",
    "https://tk.tokopedia.com/abc",
    "https://www.tokopedia.com/shop/product",
  ])
    assert(allowed(new URL(u)));
  for (const u of [
    "https://127.0.0.1",
    "https://toco.id.evil.com",
    "https://toco.id@localhost",
    "https://shopee.co.id.example.com/item",
    "https://www.blibli.com",
    "http://toco.id",
  ])
    assert(!allowed(new URL(u)));
  assert(build.safeParse(b).success);
  for (const diff of [
    { price: -1 },
    { qty: 0 },
    { qty: 1.2 },
    { url: "javascript:alert(1)" },
    { type: "RAM", gb: 0 },
  ])
    assert(
      !build.safeParse({ ...b, parts: [{ ...b.parts[0], ...diff }] }).success,
    );
});
test("Sheets creates an isolated tab, writes RAW values and reads the build", async () => {
  const rows = [];
  const db = sheets("test", {
    request: async ({ url, data }) => {
      if (url.includes("fields=")) return { data: { sheets: [] } };
      if (url.includes("batchUpdate")) {
        assert.equal(data.requests[0].addSheet.properties.title, "BuildurPC");
        return {};
      }
      if (data) {
        assert(url.includes("valueInputOption=RAW"));
        rows.push(...data.values);
        return {};
      }
      return {
        data: { values: url.includes("A2:L") ? rows.slice(1) : undefined },
      };
    },
  });
  await db.add({ ...b, title: "=1+1" });
  const [read] = await db.list();
  assert.equal(rows.length, 2);
  assert.equal(read.title, "=1+1");
  assert.equal(total(read), total(b));
  assert.deepEqual(read.parts, b.parts);
});

import { validWattlab, rank, tiers } from "./model.js";
import { listingTitle, productLink } from "./product-fields.js";
test("public WattLab report must use the official share URL", () => {
  assert(validWattlab(""));
  assert(validWattlab("https://zoratech87.github.io/Wattlab/?build=YWJj%3D"));
  for (const v of [
    "https://zoratech87.github.io/Wattlab/",
    "https://zoratech87.github.io/Wattlab/?build=",
    "https://zoratech87.github.io.example.com/Wattlab/?build=x",
    "javascript:alert(1)",
  ])
    assert(!validWattlab(v));
});
test("CPU and GPU tiers include legacy cards, compact spellings and newer models", () => {
  for (const [type, models] of Object.entries(tiers)) {
    assert.equal(new Set(models).size, models.length);
    for (const name of models) assert(rank(type, name) >= 0, name);
  }
  assert(rank("CPU", "Intel Celeron G1840") >= 0);
  assert(rank("CPU", "AMD FX8350") > rank("CPU", "Celeron G1840"));
  assert(rank("GPU", "NVIDIA GTS450") >= 0);
  assert(rank("GPU", "Radeon HD 7970") > rank("GPU", "GTS 450"));
  assert(rank("GPU", "RTX3060 Ti") > rank("GPU", "RTX 3060 12GB"));
  assert(matches(b, { GPU: "Radeon HD 7970", CPU: "FX-8350" }));
  assert(!matches(b, { GPU: "RTX 4090" }));
  assert(!matches({ ...b, parts: [] }, { GPU: "GTS 450" }));
});
test("shared product links retain variants and suggest names without tracking IDs", () => {
  const shopee =
    "https://shopee.co.id/AISURIX-VGA-Card-GT740-4GB-i.935357185.48205402345";
  assert.equal(
    productLink("Lihat " + shopee + "?sp_atk=abc&variant=2 di sini"),
    shopee + "?variant=2",
  );
  assert.equal(listingTitle(shopee), "AISURIX VGA Card GT740 4GB");
  const tok = "https://www.tokopedia.com/kyo-official/ssd-kyo-kaizen";
  assert.equal(productLink(tok + "?t_id=123&t_st=123&t_pp=home"), tok);
  assert.equal(listingTitle(tok), "SSD kyo kaizen");
  assert.equal(productLink("https://shopee.co.id.example.com/invalid"), "");
  assert.equal(listingTitle("https://s.shopee.co.id/abc"), "");
});
