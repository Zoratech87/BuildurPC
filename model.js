export const categories = ["Gaming", "Produktivitas", "Editing", "Streaming"];
export const types = [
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
export function total(b) {
  return b.parts.reduce((sum, p) => sum + p.qty * p.price, 0);
}
export const part = (b, type) =>
  b.parts.find((p) => p.type === type)?.name || "";
export const ram = (b) =>
  b.parts.filter((p) => p.type === "RAM").reduce((n, p) => n + p.gb * p.qty, 0);
export const money = (n) => "Rp" + Number(n).toLocaleString("id-ID");
export const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
// Approximate tiers for common desktop models, never infer a rank for an unknown model.
export const tiers = {
  CPU: [
    "Ryzen 3 3200G",
    "i3-10100F",
    "Ryzen 5 3600",
    "i3-12100F",
    "Ryzen 5 5500",
    "Ryzen 5 5600",
    "i5-12400F",
    "Ryzen 7 5700X",
    "i5-13400F",
    "Ryzen 5 7500F",
    "Ryzen 5 7600",
    "Ryzen 5 7600X",
    "i5-13600K",
    "i5-14600K",
    "Ryzen 7 7700",
    "Ryzen 7 7700X",
    "i7-13700K",
    "i7-14700K",
    "Ryzen 7 7800X3D",
    "Ryzen 7 9800X3D",
  ],
  GPU: [
    "GTX 1050 Ti",
    "GTX 1650",
    "GTX 1660 Super",
    "RTX 3050",
    "RTX 2060",
    "RX 6600",
    "RTX 3060",
    "RX 6600 XT",
    "RTX 4060",
    "RX 7600",
    "RTX 3060 Ti",
    "RTX 3070",
    "RTX 4060 Ti",
    "RX 7700 XT",
    "RTX 4070",
    "RX 7800 XT",
    "RTX 4070 Super",
    "RTX 4070 Ti",
    "RTX 5070",
    "RTX 4080",
    "RTX 4080 Super",
    "RTX 5080",
    "RTX 4090",
    "RTX 5090",
  ],
};
export function rank(type, name) {
  const s = clean(name);
  return tiers[type].findLastIndex((item) => s.includes(clean(item)));
}
export function matches(b, f) {
  const cost = total(b);
  if (
    (f.category && !b.categories.includes(f.category)) ||
    cost < +f.min ||
    (f.max && cost > +f.max) ||
    ram(b) < +f.ram ||
    b.watts < +f.low ||
    (f.high && b.watts > +f.high)
  )
    return false;
  if (f.game && !clean(b.games).includes(clean(f.game))) return false;
  for (const t of ["CPU", "GPU"])
    if (
      f[t] &&
      !b.parts.some((p) => p.type === t && rank(t, p.name) >= rank(t, f[t]))
    )
      return false;
  const hay = clean(
    [
      b.title,
      b.author,
      b.games,
      ...b.categories,
      ...b.parts.flatMap((p) => [p.type, p.name]),
      ram(b) + "GB",
    ].join(" "),
  );
  const query = (f.q || "")
    .toLowerCase()
    .replace(
      /\b(saya|mau|rakit|rakitan|pc|dengan|yang|penting|ada|komponen|misal|cari|pakai|punya)\b/g,
      " ",
    );
  return query.split(/\s+/).every((word) => hay.includes(clean(word)));
}
