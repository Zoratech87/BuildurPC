import { rank } from "./hardware.js";
export { tiers, rank } from "./hardware.js";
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
      (rank(t, f[t]) < 0 ||
        !b.parts.some((p) => p.type === t && rank(t, p.name) >= rank(t, f[t])))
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

export function validWattlab(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (
      value.length <= 16000 &&
      /^https:\/\/zoratech87\.github\.io\/Wattlab\/(?:index\.html)?\?[^\s\\]+$/.test(
        value,
      ) &&
      Boolean(url.searchParams.get("build"))
    );
  } catch {
    return false;
  }
}
