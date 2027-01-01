import { tr } from "./preferences.js";
const pages = import.meta.env.MODE === "pages";
const endpoint = window.BUILDURPC_API?.trim();
export const currentPath = () =>
  pages ? location.hash.slice(1) || "/" : location.pathname;
export const hrefFor = (path) => (pages ? "#" + path : path);
export const asset = (path) =>
  import.meta.env.BASE_URL + path.replace(/^\//, "");
let version = 0;
function message(code, path) {
  const admin = {
    ADMIN_DISABLED: tr(
      "Set ADMIN_PASSWORD in Apps Script properties first.",
      "Atur ADMIN_PASSWORD di properti Apps Script terlebih dahulu.",
    ),
    ADMIN_LIMIT: tr(
      "Try again in five minutes.",
      "Coba lagi dalam lima menit.",
    ),
    ADMIN_DENIED: tr(
      "Invalid username or password.",
      "Nama pengguna atau kata sandi salah.",
    ),
    ADMIN_SESSION: tr(
      "Session expired. Sign in again.",
      "Sesi berakhir. Masuk kembali.",
    ),
    ADMIN_NOT_FOUND: tr(
      "Build no longer exists. Refresh the page.",
      "Rakitan sudah tidak ada. Muat ulang halaman.",
    ),
  };
  if (Object.hasOwn(admin, code)) return admin[code];
  if (path === "product")
    return tr(
      "Product data unavailable. Paste the store details or fill in manually.",
      "Data produk tidak tersedia. Tempel data dari toko atau isi manual.",
    );
  if (/Terlalu banyak/.test(code))
    return tr("Too many requests. Try again in one minute.", code);
  if (/Server sibuk/.test(code))
    return tr("Server busy. Please try again.", code);
  if (/Periksa kembali/.test(code))
    return tr(
      "Check build details and URLs (750 characters per product URL).",
      code,
    );
  return tr(
    "Unable to access build data. Check the Apps Script deployment.",
    "Gagal mengakses data rakitan. Periksa deployment Apps Script.",
  );
}
export async function api(path, data, signal) {
  if (
    (pages || endpoint) &&
    !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(
      endpoint || "",
    )
  )
    throw Error(
      tr(
        "Configure a valid Apps Script /exec URL.",
        "Atur URL /exec Apps Script yang valid.",
      ),
    );
  if (
    (["login", "delete", "logout"].includes(path) ||
      (endpoint && data?.wattlab)) &&
    version < 2
  )
    throw Error(
      tr(
        "This feature needs the updated Apps Script deployment.",
        "Fitur ini memerlukan deployment Apps Script terbaru.",
      ),
    );
  const options = {
    signal,
    credentials: "omit",
    redirect: "follow",
    cache: "no-store",
  };
  if (data) {
    options.method = "POST";
    // text/plain avoids CORS preflight on Apps Script ContentService.
    options.headers = {
      "Content-Type": endpoint
        ? "text/plain;charset=UTF-8"
        : "application/json",
    };
    options.body = JSON.stringify(endpoint ? { action: path, data } : data);
  }
  const res = await fetch(endpoint || "/api/" + path, options).catch(() => {
    throw Error(
      tr(
        "Connection failed. Check the network and Apps Script access.",
        "Koneksi gagal. Periksa jaringan dan akses Apps Script.",
      ),
    );
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || body.error)
    throw Error(message(body?.error || "", path));
  if (path === "builds") {
    if (data ? !body.id : !Array.isArray(body.builds))
      throw Error(message("", path));
    if (!data) version = body.apiVersion || 0;
  }
  return body;
}
