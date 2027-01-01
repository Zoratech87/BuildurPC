const pages = import.meta.env.MODE === "pages";
const endpoint = window.BUILDURPC_API?.trim();
export const currentPath = () =>
  pages ? location.hash.slice(1) || "/" : location.pathname;
export const hrefFor = (path) => (pages ? "#" + path : path);
export const asset = (path) =>
  import.meta.env.BASE_URL + path.replace(/^\//, "");

export async function api(path, data, signal) {
  if (pages && !endpoint) {
    throw Error("Alamat Apps Script belum diatur di config.js.");
  }
  if (
    endpoint &&
    !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)
  ) {
    throw Error("Gunakan URL Web App Apps Script yang diakhiri /exec.");
  }
  const options = {
    signal,
    credentials: "omit",
    redirect: "follow",
    cache: "no-store",
  };
  if (data) {
    // Apps Script ContentService redirects the response and does not implement OPTIONS.
    options.method = "POST";
    options.headers = {
      "Content-Type": endpoint
        ? "text/plain;charset=UTF-8"
        : "application/json",
    };
    options.body = JSON.stringify(endpoint ? { action: path, data } : data);
  }
  const res = await fetch(endpoint || "/api/" + path, options).catch(() => {
    throw Error(
      endpoint
        ? "Tidak bisa mengakses Apps Script. Periksa koneksi, URL /exec dan izin Anyone."
        : "Tidak dapat menghubungi server.",
    );
  });
  const body = await res.json().catch(() => ({
    error: "Respons tidak valid. Periksa URL dan izin akses aplikasi.",
  }));
  if (!res.ok || body?.error) throw Error(body?.error || "Permintaan gagal.");
  if (path === "builds" && (data ? !body?.id : !Array.isArray(body?.builds)))
    throw Error("Format respons rakitan tidak sesuai.");
  return body;
}
