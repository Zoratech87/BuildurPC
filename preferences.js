export function preferences(language, theme) {
  document.documentElement.lang = language;
  document.documentElement.dataset.theme = theme;
  document.title = tr(
    "BuildurPC — Community PC Builds",
    "BuildurPC — Rakitan PC Komunitas",
  );
}
export const tr = (english, indonesian) =>
  document.documentElement.lang === "id" ? indonesian : english;
const names = {
  Produktivitas: "Productivity",
  Semua: "All",
  Pendingin: "Cooler",
  Kipas: "Fan",
  Lainnya: "Other",
  Casing: "Case",
  Terbaru: "Newest",
  Termurah: "Lowest price",
  Termahal: "Highest price",
  "Daya terendah": "Lowest power",
};
export const display = (name) => tr(names[name] || name, name);
preferences(
  localStorage.getItem("language") === "id" ? "id" : "en",
  localStorage.getItem("theme") === "dark" ? "dark" : "light",
);
