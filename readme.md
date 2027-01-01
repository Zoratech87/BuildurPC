# BuildurPC

Galeri rakitan PC komunitas berbahasa Indonesia. React dan Vite menangani antarmuka. Server Node.js menyajikan situs, menyimpan rakitan ke Google Sheets, dan membaca metadata publik produk.

## Menjalankan aplikasi

Gunakan Node.js 24.5+ dan npm dari folder proyek.

```sh
npm ci
npm test
npm run build
npm start
```

Server menggunakan port 3000 secara default. Gunakan `npm run dev` untuk pengembangan dengan Vite. Ubah `PORT` bila perlu. Jangan jalankan kedua perintah di port yang sama.

Tanpa `GOOGLE_SHEET_ID`, pengembangan menggunakan enam contoh ilustratif dan menyimpan tambahan di `.data/builds.jsonl`. Tautan pada contoh mengarah ke pencarian toko. Data ini terpisah dari Google Sheets dan tidak otomatis dipindahkan. Untuk produksi, tetapkan `NODE_ENV=production`. Dalam mode itu server memerlukan spreadsheet kecuali jika demo dipilih secara eksplisit dengan `DEMO_MODE=true`.

## Menghubungkan Google Sheets

1. Aktifkan **Google Sheets API** di proyek Google Cloud dan buat service account khusus BuildurPC.
2. Buat [spreadsheet baru](https://sheets.new) atau pilih file yang sudah ada. Berikan akses **Editor** kepada alamat email service account saja. File tidak perlu dibuka untuk publik.
3. Gunakan identitas server dengan Application Default Credentials dan izin Sheets. Alternatif lokal, pasang berkas JSON service account di luar repositori melalui penyimpanan rahasia server. Tetapkan `GOOGLE_APPLICATION_CREDENTIALS` ke lokasi berkas itu di proses server. Jangan tempel kunci ke chat, Git, atau kode frontend.
4. Salin ID di antara `/d/` dan `/edit` pada URL spreadsheet ke variabel server `GOOGLE_SHEET_ID`. Contoh konfigurasi lokal di `.env` berikut memakai nilai pengganti. Variabel yang sudah ada di lingkungan proses lebih diutamakan daripada berkas ini.

```dotenv
GOOGLE_SHEET_ID=ID_SPREADSHEET
GOOGLE_APPLICATION_CREDENTIALS=/lokasi/aman/service-account.json
```

5. Izinkan HTTPS ke `sheets.googleapis.com` dan `oauth2.googleapis.com` di lingkungan server. Mulai ulang server. Buka galeri dan periksa respons `GET /api/builds` memiliki `demo: false`. Terbitkan satu rakitan, cek baris baru di spreadsheet, lalu buka tautannya di browser lain.

Server membuat tab **BuildurPC** dan header saat akses pertama. Tab lain tidak dibaca atau diubah. Bila tab BuildurPC sudah berisi header yang berbeda, pindahkan atau ubah nama tab lama sebelum menghubungkan. Data lama dengan struktur lain membutuhkan pemetaan terpisah. Setiap baris menyimpan ID, waktu, judul, perakit, kategori, game, watt, foto, total Rp, RAM GB, dan daftar komponen JSON. Nilai disimpan dalam mode RAW. Situs menghitung ulang harga dan kapasitas dari komponen. Cache pembacaan berlaku 10 detik dan dihapus setelah penulisan di server yang sama. Bila koneksi gagal, aplikasi menampilkan galat.

## Cara pakai dan batasan

- Masukkan harga satuan dalam rupiah. Untuk dua keping RAM masing-masing 8 GB yang dijual satuan, pilih 8 GB dengan jumlah 2. Bila dijual satu kit, masukkan harga kit, 16 GB dan jumlah 1.
- Isi otomatis membaca JSON-LD dan Open Graph melalui HTTPS dari domain di `product.js`. Setiap pengalihan diperiksa. Toko yang memerlukan JavaScript, login, atau verifikasi dapat memblokirnya. Cek varian, harga, dan URL gambar sebelum terbit. Harga tidak diperbarui otomatis setelah publikasi.
- Pencarian menerima nama komponen seperti RTX 3060 12GB. Filter performa memakai urutan perkiraan di `model.js`, bukan hasil benchmark. Game dan estimasi daya diisi perakit. Gunakan [Wattlab](https://zoratech87.github.io/Wattlab/) untuk menghitung daya.
- Tautan pendek `/r/<id>` memakai domain situs. Agar dapat diakses publik, jalankan server Node.js di hosting HTTPS dengan alamat tetap. GitHub Pages saja tidak menjalankan API. Data rakitan beserta semua URL bersifat publik. Bookmark tersimpan di browser.
- Pengiriman tanpa akun dibatasi 30 permintaan per menit per IP bersama fitur isi otomatis. Sebelum peluncuran skala besar, sesuaikan pengaturan proxy tepercaya dengan hosting dan siapkan moderasi spam. Pengujian otomatis menggunakan simulasi Sheets dan metadata, tanpa kredensial asli.
