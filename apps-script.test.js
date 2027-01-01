import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { demo } from "./demo.js";
import { total, ram } from "./model.js";

function fixture() {
  const rows = [],
    props = {},
    cache = new Map();
  const sheet = {
    getSheetId: () => 12,
    getLastRow: () => rows.length,
    getRange: (start, col, count) => ({
      getValues: () =>
        rows.slice(start - 1, start - 1 + count).map((r) => [...r]),
      isBlank: () => rows.every((row) => !row[col - 1]),
      setValue: (value) => {
        rows[start - 1][col - 1] = value;
      },
      setValues: (values) => {
        rows.push(...values);
        return { setFontWeight() {} };
      },
    }),
    appendRow: (row) => rows.push(row),
    deleteRow: (i) => rows.splice(i - 1, 1),
    setFrozenRows() {},
  };
  const file = {
    getId: () => "file",
    getSheetByName: (name) => (name === "BuildurPC" ? sheet : null),
  };
  const context = vm.createContext({
    SpreadsheetApp: {
      getActiveSpreadsheet: () => file,
      openById: (id) => (id === "file" ? file : null),
      flush() {},
    },
    PropertiesService: {
      getScriptProperties: () => ({
        setProperties: (p) => Object.assign(props, p),
        getProperties: () => props,
      }),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" },
      Charset: { UTF_8: "utf8" },
      computeDigest: (alg, s) => [...createHash(alg).update(s).digest()],
      getUuid: () => "fcb40d34-656a-4777-966c-c2e21528db51",
    },
    LockService: {
      getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
    },
    CacheService: {
      getScriptCache: () => ({
        remove: (k) => cache.delete(k),
        get: (k) => cache.get(k),
        put: (k, v) => cache.set(k, v),
      }),
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }),
    },
    console,
  });
  vm.runInContext(readFileSync("apps-script/Code.gs", "utf8"), context);
  context.setup();
  const post = (data, action = "builds") =>
    context.doPost({
      postData: { contents: JSON.stringify({ action, data }) },
    });
  return { rows, post, context, props };
}
const build = {
  ...demo[2],
  cover: "",
  title: "=SUM(1,2)",
  author: "001",
  id: "client",
  total: 0,
};
test("Apps Script public submission, literal text, computed totals, fresh read", () => {
  const { rows, post, context } = fixture();
  context.setup();
  assert.deepEqual(context.doGet(), { builds: [], demo: false, apiVersion: 2 });
  const result = post(build);
  assert.equal(result.id, "fcb40d34656a");
  assert.equal(rows[1][2], "'=SUM(1,2)");
  assert.equal(rows[1][8], total(build));
  assert.equal(rows[1][9], ram(build));
  // Sheets consumes the leading apostrophe when returning literal values.
  rows[1] = rows[1].map((x) =>
    typeof x === "string" ? x.replace(/^'/, "") : x,
  );
  assert.deepEqual(context.doGet().builds, [result]);
});
test("Apps Script rejects invalid rows, arbitrary actions, and off-site redirects", () => {
  const { post, rows, context } = fixture();
  assert(post(build, "delete").error);
  assert(post({ ...build, parts: [{ ...build.parts[0], qty: -1 }] }).error);
  assert(post({ ...build, cover: "javascript:alert(1)" }).error);
  assert.equal(rows.length, 1);
  let called = 0;
  context.UrlFetchApp = {
    fetch: () => {
      called++;
      return {
        getResponseCode: () => 302,
        getHeaders: () => ({ Location: "https://other.example/foo" }),
      };
    },
  };
  assert(post({ url: "https://toco.id/x" }, "product").error);
  assert.equal(called, 1);
});
test("Apps Script product metadata and submission burst limit", () => {
  const { post, context } = fixture();
  vm.runInContext("Date.now = () => 0", context);
  context.UrlFetchApp = {
    fetch: () => ({
      getResponseCode: () => 200,
      getContentText: () =>
        '<meta property="og:image" content="https://toco.id/p.jpg"><script type="application/ld+json">{"@type":"Product","name":"GPU","offers":{"price":1500000}}</script>',
    }),
  };
  assert.deepEqual(post({ url: "https://toco.id/gpu" }, "product"), {
    price: 1500000,
    name: "GPU",
    image: "https://toco.id/p.jpg",
  });
  for (let i = 0; i < 30; i++) assert(post(build).id);
  assert.match(post(build).error, /Terlalu banyak/);
});

import { extract } from "./product.js";
test("Tokopedia product HTML uses the main photo and unit price, preserving signed query parameters", () => {
  const { context } = fixture();
  const html =
    '<img src="https://example.com/logo.png"><span>Subtotal Rp2.430.000</span>' +
    '<img fetchpriority="high" width="100%" src="https://example.com/p.jpeg?lk3s=abc&amp;x-expires=1798824527&amp;x-signature=A%2BB%3D" alt="Gambar Processor Intel Core i3 12100F dari SidikShop23 Kota Bandung Tokopedia">' +
    '<div data-testid="lblPDPDetailProductPrice">Rp1.215.000</div>';
  const expected = {
    name: "Processor Intel Core i3 12100F",
    price: 1215000,
    image:
      "https://example.com/p.jpeg?lk3s=abc&x-expires=1798824527&x-signature=A%2BB%3D",
  };
  for (const read of [context.parseProduct_, extract]) {
    assert.deepEqual({ ...read(html) }, expected);
    assert.equal(read(html.replace("Rp1.215.000", "")).price, 0);
  }
});

test("Toco selects the signed main image or largest srcset and ignores the subtotal", () => {
  const { context, post } = fixture();
  const photo = (w) =>
    "https://pix.toco.id/resize/w:" +
    w +
    ",h:" +
    w +
    ",fit:cover,f:webp,q:85/toco/example.webp?s=test" +
    w;
  const tag =
    '<img src="' +
    photo(700) +
    '" srcset="' +
    photo(300) +
    " 300w, " +
    photo(700) +
    " 700w, " +
    photo(500) +
    ' 500w" alt="selected photo" loading="eager" fetchpriority="high">';
  const title = "Colorful RTX 3060 12 GB Garansi Resmi";
  const html =
    '<meta property="og:image" content="https://example.com/logo.png"><img src="' +
    photo(100) +
    '">' +
    tag +
    "<h1>" +
    title +
    "</h1><div>Rp5.600.000</div><span>Kondisi Bekas</span><div>Subtotal Rp11.200.000</div>";
  for (const parse of [context.parseProduct_, extract]) {
    for (const input of [html, html.replace('src="' + photo(700) + '"', "")]) {
      assert.deepEqual(
        { ...parse(input) },
        { price: 5600000, name: title, image: photo(700) },
      );
    }
    assert.deepEqual(
      { ...parse(tag) },
      { price: 0, name: "", image: photo(700) },
    );
    assert.equal(parse(html.replace("Rp5.600.000", "")).price, 0);
  }
  let calls = 0;
  context.UrlFetchApp = {
    fetch: () => {
      calls++;
      return { getResponseCode: () => 200, getContentText: () => html };
    },
  };
  assert(post({ url: "https://unknown.example/example" }, "product").error);
  assert.equal(calls, 0);
  assert.equal(
    post({ url: "https://toco.id/listing/example" }, "product").price,
    5600000,
  );
});

test("setup adds WattLab to legacy Sheets without overwriting builds or other data", () => {
  const { context, rows, post } = fixture();
  const old = post(build);
  rows[0] = rows[0].slice(0, 11);
  rows[1] = rows[1]
    .slice(0, 11)
    .map((x) => (typeof x === "string" ? x.replace(/^'/, "") : x));
  rows[1][11] = "other data";
  assert.throws(() => context.setup(), /tidak kosong/);
  rows[1][11] = "";
  context.setup();
  assert.equal(rows[0][11], "WattLab");
  assert.deepEqual(context.doGet().builds, [old]);
  const wattlab =
    "https://zoratech87.github.io/Wattlab/?build=eyJ2IjoxfQ%3D%3D";
  assert.equal(post({ ...build, wattlab }).wattlab, wattlab);
  assert.equal(rows[2][11], wattlab);
  assert(
    post({ ...build, wattlab: "https://example.com/Wattlab/?build=123" }).error,
  );
});
test("only the single admin session can delete a matching row, logout revokes it", () => {
  const { context, rows, post, props } = fixture();
  const { id } = post(build);
  rows[1][0] = id;
  rows.push(["other", ...rows[1].slice(1)]);
  const user = { username: "admin", password: randomUUID() };
  assert.equal(post(user, "login").error, "ADMIN_DISABLED");
  props.ADMIN_PASSWORD = user.password;
  assert.equal(post({ id }, "delete").error, "ADMIN_SESSION");
  assert.equal(
    post({ ...user, username: "other" }, "login").error,
    "ADMIN_DENIED",
  );
  assert.equal(
    post({ ...user, password: randomUUID() }, "login").error,
    "ADMIN_DENIED",
  );
  const { token } = post(user, "login");
  assert(token);
  assert(!JSON.stringify(context.doGet()).includes(token));
  assert.equal(post({ id, token: "invalid" }, "delete").error, "ADMIN_SESSION");
  assert.equal(
    post({ id: "absent", token }, "delete").error,
    "ADMIN_NOT_FOUND",
  );
  assert.equal(rows.length, 3);
  assert.deepEqual(post({ id, token }, "delete"), { deleted: id });
  assert.equal(rows[1][0], "other");
  assert(post({ token }, "logout").ok);
  assert.equal(post({ id: "other", token }, "delete").error, "ADMIN_SESSION");
  assert.equal(rows.length, 2);
});
test("repeated invalid logins are throttled", () => {
  const { post, props } = fixture();
  props.ADMIN_PASSWORD = randomUUID();
  for (let i = 0; i < 5; i++)
    assert.equal(
      post({ username: "admin", password: randomUUID() }, "login").error,
      "ADMIN_DENIED",
    );
  assert.equal(
    post({ username: "admin", password: props.ADMIN_PASSWORD }, "login").error,
    "ADMIN_LIMIT",
  );
});
test("Shopee preload and voucher price, Tokopedia magnifier and unit price", () => {
  const { context, post } = fixture();
  const image = "https://down-id.img.susercontent.com/file/id-123_tn";
  const name = "AISURIX VGA Card GT740 4GB";
  const html =
    '<link rel="preload" as="image" href="' +
    image +
    '"><img alt="Seller" src="https://down-id.img.susercontent.com/file/logo"><h1><span>Star</span>' +
    name +
    "</h1><div>4.6 · 13 Penilaian · 35 Terjual</div><div>Rp859.999</div>Dengan Voucher<div>Voucher Toko POTONGAN Rp10RB</div>Cicilan 24x Rp35.833";
  const tokImage =
    "https://p16-images-sign-sg.tokopedia-static.net/tos-alisg/abc.jpeg?lk3s=abc&x-signature=abc%3D";
  const tok =
    '<div class="magnifier" style="background-image: url(&quot;' +
    tokImage.replace("&", "&amp;") +
    '&quot;)"></div><h1>SSD KYO KAIZEN M.2 NVMe 512GB</h1>Terjual 3 rb+<div>Rp1.523.450</div>Subtotal Rp3.046.900';
  for (const parse of [context.parseProduct_, extract]) {
    assert.deepEqual({ ...parse(html) }, { image, name, price: 859999 });
    assert.equal(parse(html.replace("Rp859.999", "")).price, 0);
    assert.equal(
      parse(html.replace("Rp859.999", "Rp750.000 - Rp859.999")).price,
      0,
    );
    assert.deepEqual(
      { ...parse(tok) },
      {
        image: tokImage,
        name: "SSD KYO KAIZEN M.2 NVMe 512GB",
        price: 1523450,
      },
    );
  }
  const calls = [];
  context.UrlFetchApp = {
    fetch: (url) => {
      calls.push(url);
      return calls.length === 1
        ? {
            getResponseCode: () => 302,
            getHeaders: () => ({
              Location: "https://shopee.co.id/product/1/2",
            }),
          }
        : { getResponseCode: () => 200, getContentText: () => html };
    },
  };
  assert.deepEqual(post({ url: "https://s.shopee.co.id/sample" }, "product"), {
    name,
    image,
    price: 859999,
  });
  assert.equal(calls.length, 2);
});
