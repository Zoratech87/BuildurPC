# BuildurPC

Galeri rakitan PC komunitas dengan bahasa Inggris dan tema terang sebagai bawaan. Bahasa Indonesia dan tema gelap dapat dipilih di header. Harga selalu dalam rupiah. GitHub Pages menyajikan antarmuka statis. Google Apps Script menerima kiriman publik, menghitung harga serta RAM, dan menyimpan data di spreadsheet pribadi pemilik. Pengunjung tidak perlu login.

## Memperbarui instalasi Google Sheets

1. Buka **Ekstensi → Apps Script** dari spreadsheet yang sudah terhubung. Ganti isi Code.gs dengan [skrip terbaru](apps-script/Code.gs), lalu simpan.
2. Jalankan **setup** dari editor. Fungsi ini menambah header WattLab di kolom L yang kosong dan mempertahankan data lama. Bila kolom itu sudah berisi data lain, pindahkan dahulu ke tempat aman.
3. Untuk mengaktifkan moderasi, buka **Project Settings → Script Properties**. Simpan kata sandi unik sebagai `ADMIN_PASSWORD`. Hanya pemilik tepercaya yang boleh punya akses editor ke proyek dan spreadsheet. Jangan menulis kata sandi di GitHub, Code.gs, atau config.js. Akun tunggal `admin` memakai sesi maksimal 15 menit. Penghapusan permanen memerlukan konfirmasi dan sesi aktif.
4. Gunakan **Deploy → Manage deployments → Edit → New version → Deploy** pada deployment yang sama. Buka kembali URL `/exec` tanpa login dan pastikan respons memuat `"apiVersion":2`. Muat ulang situs setelah deployment.

Galeri dan daftar tersimpan menampilkan 10 rakitan per halaman. Ketik model di filter CPU atau GPU lalu pilih saran. Urutan performa di [hardware.js](hardware.js) adalah perkiraan. Untuk membagikan rincian daya, salin tautan **Share** dari [WattLab](https://zoratech87.github.io/Wattlab/) ke formulir rakitan. Pengaturan di dalam tautan tersebut akan terlihat publik.

## Menghubungkan Google Sheets tanpa API key

1. Buat [spreadsheet kosong](https://sheets.new) khusus untuk BuildurPC. Pertahankan akses **Restricted**. Hindari menyimpan data pribadi di tab aplikasi.
2. Dari spreadsheet, buka **Ekstensi → Apps Script**. Di proyek baru, ganti contoh fungsi di editor dengan seluruh isi [apps-script/Code.gs](apps-script/Code.gs), lalu simpan.
3. Pilih fungsi **setup** di bagian atas editor dan klik **Run**. Tinjau dan berikan izin dengan akun pemilik spreadsheet. Pastikan tab **BuildurPC** sudah muncul. Skrip mengingat ID spreadsheet dan tab secara otomatis. Jangan menjalankan doPost dari editor.
4. Pilih **Deploy → New deployment → Select type → Web app**. Pilih **Execute as → Me** dan **Who has access → Anyone**. Klik **Deploy** dan salin **Web app URL** yang berakhiran `/exec`. Jika hanya ada pilihan yang mewajibkan login, gunakan akun yang mengizinkan akses anonim atau hubungi admin Workspace.
5. Buka URL itu di jendela samaran tanpa login. Pada spreadsheet baru hasilnya seharusnya `{"demo":false,"builds":[],"apiVersion":2}`. Bila diminta login, periksa pengaturan akses dan pastikan URL bukan `/dev`.
6. Masukkan URL publik tersebut di [public/config.js](public/config.js). Jika memakai paket statis yang sudah diekstrak, edit `config.js` di samping `index.html`. Contoh format berikut memerlukan ID deployment asli.

```js
window.BUILDURPC_API = "https://script.google.com/macros/s/ID_DEPLOYMENT/exec";
```

Tidak perlu API key, JSON service account, ID spreadsheet di browser, atau akses editor untuk publik. URL ini memang dapat dilihat dan dipanggil oleh siapa saja. Semua kiriman langsung tampil. Aplikasi membatasi lonjakan kiriman melalui cache bersama (30 per aksi per menit, bukan per IP). Ini bukan perlindungan spam lengkap. Pemilik dapat memoderasi dengan menghapus baris dari tab. Jangan mengubah kolom dan header. Pengambilan metadata marketplace memakai UrlFetchApp dan bergantung pada akses publik toko. Data dapat diisi manual. Kuota Apps Script berlaku bagi akun pemilik. Untuk memperbarui skrip, gunakan **Deploy → Manage deployments → Edit → New version → Deploy** agar URL tetap sama.

## Menerbitkan di GitHub Pages

Pilih satu cara berikut.

- **Kode sumber**. Di repositori GitHub, buka **Settings → Pages → Build and deployment → Source → GitHub Actions**. Push kode sumber termasuk konfigurasi ke branch `main`. [Workflow](.github/workflows/pages.yml) menjalankan tes dan build lalu mengunggah hanya `dist-pages/`. Workflow menolak URL kosong. Untuk menjalankan ulang, pilih **Actions → Deploy BuildurPC → Run workflow**.
- **Paket statis**. Ekstrak ZIP hasil build. Setelah mengisi `config.js`, unggah isi folder hasil ekstrak termasuk `assets/` dan `index.html` ke root branch publikasi yang kosong. Pilih **Settings → Pages → Deploy from a branch** lalu pilih branch tersebut dan **/(root)**. Jangan unggah file ZIP mentah atau menimpa kode sumber. Untuk membuat ulang paket, jalankan `npm ci` dan `npm run build:pages` lalu gunakan isi `dist-pages/`.

Alamat target adalah `https://zoratech87.github.io/BuildurPC/`. Uji tanpa login dengan menerbitkan satu rakitan, memeriksa baris baru, lalu membuka tautan `#/r/<id>` dari jendela samaran lain. Rute hash mencegah kesalahan 404 saat halaman detail dimuat ulang. Bookmark tetap lokal di perangkat. GitHub Pages tidak menjalankan server Node.js.

## Alternatif lokal dengan server Node.js

Bagian berikut hanya untuk penggunaan server terpisah dengan `window.BUILDURPC_API` kosong. Lewati bagian ini jika menggunakan GitHub Pages.

### Menjalankan aplikasi

Gunakan Node.js 24.5+ dan npm dari folder proyek.

```sh
npm ci
npm test
npm run build
npm start
```

Server menggunakan port 3000 secara default. Gunakan `npm run dev` untuk pengembangan dengan Vite. Ubah `PORT` bila perlu. Jangan jalankan kedua perintah di port yang sama.

Tanpa `GOOGLE_SHEET_ID`, pengembangan menggunakan enam contoh ilustratif dan menyimpan tambahan di `.data/builds.jsonl`. Tautan pada contoh mengarah ke pencarian toko. Data ini terpisah dari Google Sheets dan tidak otomatis dipindahkan. Untuk produksi, tetapkan `NODE_ENV=production`. Dalam mode itu server memerlukan spreadsheet kecuali jika demo dipilih secara eksplisit dengan `DEMO_MODE=true`.

### Google Sheets melalui service account di server Node.js

1. Aktifkan **Google Sheets API** di proyek Google Cloud dan buat service account khusus BuildurPC.
2. Buat [spreadsheet baru](https://sheets.new) atau pilih file yang sudah ada. Berikan akses **Editor** kepada alamat email service account saja. File tidak perlu dibuka untuk publik.
3. Gunakan identitas server dengan Application Default Credentials dan izin Sheets. Alternatif lokal, pasang berkas JSON service account di luar repositori melalui penyimpanan rahasia server. Tetapkan `GOOGLE_APPLICATION_CREDENTIALS` ke lokasi berkas itu di proses server. Jangan tempel kunci ke chat, Git, atau kode frontend.
4. Salin ID di antara `/d/` dan `/edit` pada URL spreadsheet ke variabel server `GOOGLE_SHEET_ID`. Contoh konfigurasi lokal di `.env` berikut memakai nilai pengganti. Variabel yang sudah ada di lingkungan proses lebih diutamakan daripada berkas ini.

```dotenv
GOOGLE_SHEET_ID=ID_SPREADSHEET
GOOGLE_APPLICATION_CREDENTIALS=/lokasi/aman/service-account.json
```

5. Izinkan HTTPS ke `sheets.googleapis.com` dan `oauth2.googleapis.com` di lingkungan server. Mulai ulang server. Buka galeri dan periksa respons `GET /api/builds` memiliki `demo: false`. Terbitkan satu rakitan, cek baris baru di spreadsheet, lalu buka tautannya di browser lain.

Server membuat tab **BuildurPC** dan header saat akses pertama. Tab lain tidak dibaca atau diubah. Bila tab BuildurPC sudah berisi header yang berbeda, pindahkan atau ubah nama tab lama sebelum menghubungkan. Data lama dengan struktur lain membutuhkan pemetaan terpisah. Setiap baris menyimpan ID, waktu, judul, perakit, kategori, game, watt, foto, total Rp, RAM GB, daftar komponen JSON, dan tautan WattLab opsional. Nilai disimpan dalam mode RAW. Situs menghitung ulang harga dan kapasitas dari komponen. Cache pembacaan berlaku 10 detik dan dihapus setelah penulisan di server yang sama. Bila koneksi gagal, aplikasi menampilkan galat.

### Cara pakai dan batasan

- Masukkan harga satuan dalam rupiah. Untuk dua keping RAM masing-masing 8 GB yang dijual satuan, pilih 8 GB dengan jumlah 2. Bila dijual satu kit, masukkan harga kit, 16 GB dan jumlah 1.
- Isi otomatis membaca JSON-LD dan Open Graph melalui HTTPS dari domain di `product-fields.js`. Setiap pengalihan diperiksa. Toko yang memerlukan JavaScript, login, atau verifikasi dapat memblokirnya. Cek varian, harga, dan URL gambar sebelum terbit. Harga tidak diperbarui otomatis setelah publikasi.
- Pencarian menerima nama komponen seperti RTX 3060 12GB. Filter performa memakai urutan perkiraan di `hardware.js`. Game dan estimasi daya diisi perakit. Gunakan [Wattlab](https://zoratech87.github.io/Wattlab/) untuk menghitung daya.
- Tautan pendek `/r/<id>` memakai domain situs. Agar dapat diakses publik, jalankan server Node.js di hosting HTTPS dengan alamat tetap. GitHub Pages saja tidak menjalankan API. Data rakitan beserta semua URL bersifat publik. Bookmark tersimpan di browser.
- Pengiriman tanpa akun dibatasi 30 permintaan per menit per IP bersama fitur isi otomatis. Sebelum peluncuran skala besar, sesuaikan pengaturan proxy tepercaya dengan hosting dan siapkan moderasi spam. Pengujian otomatis menggunakan simulasi Sheets dan metadata, tanpa kredensial asli.

## Mengambil data produk Tokopedia, Shopee, dan Toco

**Isi otomatis hanya tersedia untuk Tokopedia, Shopee, dan Toco.** Tautan marketplace lain tetap dapat disimpan secara manual. Di bagian Komponen, masukkan URL produk lalu klik **Autofill** atau **Isi otomatis**. Pastikan varian dan harga sesuai, terutama jika toko menampilkan harga dengan voucher. Jika metadata tidak lengkap, skrip terbaru juga mencari gambar utama dan elemen harga produk pada HTML yang dikirim toko. Hasil bisa berbeda dari tampilan browser jika toko memerlukan JavaScript atau membatasi akses.

Untuk memperbarui deployment lama, ganti isi Code.gs di editor Apps Script dengan [versi terbaru](apps-script/Code.gs), simpan, jalankan **setup**, lalu pilih **Deploy → Manage deployments → Edit → New version → Deploy** pada deployment yang sama. URL dan pengaturan spreadsheet tetap berlaku.

zoratech

Tanpa memperbarui skrip, kamu juga bisa membuka **Tempel data produk dari toko** di bawah tautan marketplace. Salin dan tempel bagian produk dari browser, atau tempel tag gambar dan teks harga secara terpisah. Hanya kolom kosong yang diisi. Teks seperti Rp1.215.000 juga bisa ditempel langsung di kolom harga. Salinan HTML diproses di browser dan tidak dikirim ke spreadsheet. Saat diterbitkan, nama, harga, dan URL yang tercantum pada formulir menjadi publik. Gambar dengan parameter x-expires dapat kedaluwarsa. Gunakan alamat gambar permanen yang kamu punya izin untuk tampilkan.
