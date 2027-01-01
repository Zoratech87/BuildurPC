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
      getValues: () => rows.slice(start - 1, start - 1 + count),
      setValues: (values) => {
        rows.push(...values);
        return { setFontWeight() {} };
      },
    }),
    appendRow: (row) => rows.push(row),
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
    Utilities: { getUuid: () => "fcb40d34-656a-4777-966c-c2e21528db51" },
    LockService: {
      getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
    },
    CacheService: {
      getScriptCache: () => ({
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
  return { rows, post, context };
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
  assert.deepEqual(context.doGet(), { builds: [], demo: false });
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
