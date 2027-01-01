import { GoogleAuth } from "google-auth-library";
import { mkdir, readFile, appendFile } from "node:fs/promises";
import { z } from "zod";
import { types, categories, total, ram, validWattlab } from "./model.js";
import { demo } from "./demo.js";
const label = z.string().trim().min(1);
const link = z
  .union([z.literal(""), z.url({ protocol: /^https?$/ }).max(750)])
  .default("");
const item = z
  .object({
    type: z.enum(types),
    name: label.max(130),
    url: link,
    image: link,
    qty: z.int().min(1).max(99),
    price: z.int().min(0).max(999999999),
    gb: z.int().min(0).max(1024).default(0),
  })
  .refine((p) => p.type !== "RAM" || p.gb > 0);
export const build = z
  .object({
    wattlab: z.string().max(16000).refine(validWattlab).default(""),
    title: label.max(65),
    author: label.max(36),
    games: z.string().trim().max(200),
    watts: z.int().min(1).max(10000),
    categories: z.array(z.enum(categories)).min(1).max(categories.length),
    cover: link,
    parts: z.array(item).min(1).max(50),
  })
  .refine((b) => JSON.stringify(b.parts).length < 49000);
const columns = [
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
const toRow = (b) => [
  b.id,
  b.date,
  b.title,
  b.author,
  b.categories.join(","),
  b.games,
  b.watts,
  b.cover,
  total(b),
  ram(b),
  JSON.stringify(b.parts),
  b.wattlab || "",
];
function fromRow([
  id,
  date,
  title,
  author,
  tags,
  games,
  watts,
  cover,
  ,
  ,
  parts,
  wattlab,
]) {
  const b = build.parse({
    title,
    author,
    categories: tags.split(","),
    games,
    watts: Number(watts),
    cover,
    parts: JSON.parse(parts),
    wattlab,
  });
  return { ...b, id, date };
}
export function sheets(
  id,
  auth = new GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  }),
) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error("ID spreadsheet tidak valid");
  const base = "https://sheets.googleapis.com/v4/spreadsheets/" + id;
  const request = async (path, data, method = data ? "POST" : "GET") =>
    (
      await auth.request({
        url: base + path,
        method,
        data,
        retry: false,
        timeout: 15000,
      })
    ).data;
  const range = "/values/BuildurPC!A1:L";
  async function init() {
    const { sheets } = await request("?fields=sheets(properties(title))");
    if (!sheets.some((s) => s.properties.title === "BuildurPC")) {
      await request(":batchUpdate", {
        requests: [{ addSheet: { properties: { title: "BuildurPC" } } }],
      });
    }
    const { values } = await request(range + "1");
    if (!values)
      await request(
        range + "1?valueInputOption=RAW",
        { values: [columns] },
        "PUT",
      );
    else if (
      JSON.stringify(values[0]) === JSON.stringify(columns.slice(0, -1))
    ) {
      const existing = await request("/values/BuildurPC!L:L");
      if (existing.values?.length) throw Error("Kolom L tidak kosong");
      await request(
        "/values/BuildurPC!L1?valueInputOption=RAW",
        { values: [["WattLab"]] },
        "PUT",
      );
    } else if (JSON.stringify(values[0]) !== JSON.stringify(columns))
      throw Error("Format header BuildurPC tidak sesuai");
  }
  let ready,
    cache,
    expires = 0;
  const ensure = () =>
    (ready ??= init().catch((e) => {
      ready = null;
      throw e;
    }));
  return {
    async list() {
      await ensure();
      if (Date.now() >= expires) {
        const { values = [] } = await request(
          "/values/BuildurPC!A2:L?valueRenderOption=UNFORMATTED_VALUE",
        );
        cache = values
          .filter((row) => row[0])
          .map(fromRow)
          .reverse();
        expires = Date.now() + 10000;
      }
      return cache;
    },
    async add(b) {
      await ensure();
      await request(
        range + ":append?valueInputOption=RAW&insertDataOption=INSERT_ROWS",
        { values: [toRow(b)] },
      );
      expires = 0;
    },
  };
}
export function local(directory = ".data") {
  const path = directory + "/builds.jsonl";
  return {
    async list() {
      const data = await readFile(path, "utf8").catch((e) => {
        if (e.code === "ENOENT") return "";
        throw e;
      });
      return [
        ...data
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line))
          .reverse(),
        ...demo,
      ];
    },
    async add(b) {
      await mkdir(directory, { recursive: true });
      await appendFile(path, JSON.stringify(b) + "\n");
    },
  };
}
