// Read only. Never print the content of public submissions or Google redirects.
globalThis.window = {};
await import("../dist-pages/config.js");
const response = await fetch(window.BUILDURPC_API, {
  credentials: "omit",
  signal: AbortSignal.timeout(30000),
  headers: { Origin: "https://zoratech87.github.io" },
});
const data = await response.json().catch(() => null);
if (!response.ok || data?.demo !== false || !Array.isArray(data.builds)) {
  throw Error("Periksa URL /exec, akses Anyone, dan setup spreadsheet.");
}
const origin = response.headers.get("access-control-allow-origin");
if (origin !== "*" && origin !== "https://zoratech87.github.io") {
  throw Error("Respons Google belum mengizinkan akses dari GitHub Pages.");
}
console.log("Google Apps Script dapat dibaca tanpa login.");
