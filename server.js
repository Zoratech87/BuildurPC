import express from "express";
import { rateLimit } from "express-rate-limit";
import { randomBytes } from "node:crypto";
import { build, local, sheets } from "./storage.js";
import { lookup } from "./product.js";

const dev = process.argv.includes("--dev");
const id = process.env.GOOGLE_SHEET_ID;
if (
  !id &&
  process.env.NODE_ENV === "production" &&
  process.env.DEMO_MODE !== "true"
)
  throw Error("Isi GOOGLE_SHEET_ID atau pilih DEMO_MODE=true");
const db = id ? sheets(id) : local(process.env.DATA_DIR);
const app = express();
app.disable("x-powered-by");
app.use("/api", express.json({ limit: "140kb" }), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method === "POST" &&
    (!req.is("application/json") || req.get("sec-fetch-site") === "cross-site")
  )
    return res.sendStatus(403);
  next();
});
const limit = rateLimit({
  windowMs: 60000,
  limit: 30,
  message: { error: "Terlalu banyak permintaan. Coba lagi dalam satu menit." },
});
app.get("/api/builds", async (req, res) =>
  res.json({ demo: !id, builds: await db.list() }),
);
app.post("/api/builds", limit, async (req, res) => {
  const result = build.safeParse(req.body);
  if (!result.success)
    return res
      .status(400)
      .json({
        error:
          "Periksa data rakitan, kapasitas RAM, dan panjang URL (maks. 750 karakter).",
      });
  const b = {
    ...result.data,
    id: randomBytes(7).toString("base64url"),
    date: new Date().toISOString(),
  };
  await db.add(b);
  res.status(201).json(b);
});
app.post("/api/product", limit, async (req, res) => {
  try {
    res.json(await lookup(req.body.url));
  } catch (e) {
    res
      .status(422)
      .json({
        error:
          e.message === "unsupported"
            ? "Toko ini belum mendukung isi otomatis. Masukkan data manual."
            : "Metadata tidak tersedia. Isi harga dan gambar secara manual.",
      });
  }
});
app.use("/api", (err, req, res, next) => {
  console.error("API error", err.code, err.status);
  res
    .status(err.status === 400 ? 400 : 503)
    .json({
      error:
        "Gagal mengakses data. Periksa koneksi dan konfigurasi penyimpanan.",
    });
});
if (dev) {
  const vite = await import("vite");
  app.use(
    (
      await vite.createServer({
        server: {
          middlewareMode: true,
          fs: {
            deny: [
              ".data/**",
              "**/.data/**",
              "**/.env*",
              "**/*.pem",
              "**/*.jsonl",
              "**/service-account*.json",
              "**/*credentials*.json",
            ],
          },
        },
      })
    ).middlewares,
  );
} else {
  app.use(express.static("dist"));
  app.get("/{*path}", (req, res) =>
    res.sendFile("dist/index.html", { root: process.cwd() }),
  );
}
app.listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log(
    "BuildurPC",
    id ? "Google Sheets" : "Demo lokal",
    process.env.PORT || 3000,
  ),
);
