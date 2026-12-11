# TikSavePro — Setup Cloudflare Pages

Repository: https://github.com/arjune867/tiksavepro

## Arsitektur

- Cloudflare Pages menyajikan HTML/CSS/JS dari repository.
- Pages Functions di `functions/api/[[path]].js` menyediakan API same-origin.
- Endpoint `POST /api/extract` memvalidasi URL TikTok dan meneruskan permintaan ke TikWM. URL provider tidak diekspos di browser.
- Cloudflare KV menyimpan konfigurasi admin dan counter statistik.
- Riwayat unduhan disimpan lokal pada browser pengunjung.
- PWA memakai `manifest.json`, `sw.js`, dan `icon.svg`.

## 1. Hubungkan repository ke Cloudflare Pages

1. Masuk ke Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. Pilih repository `arjune867/tiksavepro`, branch produksi `main`.
3. Framework preset: None.
4. Build command: kosongkan (tidak ada proses build).
5. Build output directory: `.` (root repository).
6. Simpan dan tunggu deployment selesai. URL `*.pages.dev` akan diberikan Cloudflare.

Folder `functions/` akan diproses sebagai Pages Functions secara otomatis.

## 2. Buat KV dan pasang binding

1. Dashboard → Workers & Pages → KV → Create namespace, beri nama misalnya `TIKSAVEPRO_DATA`.
2. Buka Pages project → Settings → Functions → KV namespace bindings.
3. Tambahkan binding dengan variable name **TIKSAVE_KV** dan pilih namespace tadi.
4. Pasang binding untuk Production. Ulangi untuk Preview bila Preview dipakai.
5. Redeploy project setelah binding ditambahkan.

KV menyimpan konfigurasi dan penghitung sederhana. Counter bersifat perkiraan pada trafik bersamaan karena KV eventually consistent.

## 3. Tambahkan secrets admin

Pages project → Settings → Variables and Secrets → Production:

- **ADMIN_PIN**: PIN admin kuat, minimal 12 karakter disarankan.
- **ADMIN_SESSION_SECRET**: string acak rahasia minimal 32 byte. Jangan masukkan ke repository atau chat.

Buat keduanya sebagai Secrets, bukan plain text variables. Atur secrets yang sama untuk Preview hanya jika Preview memang akan dipakai. Redeploy setelah konfigurasi.

**Tidak ada PIN default.** Dashboard admin tidak dapat dibuka sebelum kedua secret tersedia.

## 4. Uji endpoint

Setelah deployment:
- `https://NAMA-PROJECT.pages.dev/api/health` → status API.
- `https://NAMA-PROJECT.pages.dev/` → halaman TikSavePro.
- `https://NAMA-PROJECT.pages.dev/admin-tiktok.html` → dashboard admin.

Login menggunakan nilai `ADMIN_PIN` yang Anda buat di Cloudflare. Pengaturan admin tersimpan di KV.

## 5. Google AdSense

1. Pastikan situs memiliki kebijakan privasi, ketentuan layanan, kontak pengelola, dan konten yang mematuhi kebijakan Google.
2. Setelah akun dan situs disetujui, tempel script AdSense yang diberikan Google pada bagian Global Head Script di dashboard TikSavePro.
3. Tempel kode unit iklan pada slot yang sesuai. Jangan klik iklan sendiri, jangan mendorong klik, dan jangan menampilkan iklan dengan cara yang mengganggu.
4. Jangan menganggap pemasangan kode sama dengan persetujuan AdSense.

## 6. Domain sendiri

Domain belum dibutuhkan untuk pengembangan. Setelah Pages aktif, buka Custom Domains pada Pages project dan tambahkan domain ketika sudah diputuskan.

## Catatan penting

- Provider TikWM merupakan layanan pihak ketiga; ketersediaan dan format respons dapat berubah.
- Worker membatasi input ke URL HTTPS dari domain TikTok dan menerapkan pembatasan permintaan berbasis KV.
- MP4, MP3, dan gambar disajikan dari URL provider; file tidak disimpan permanen di server TikSavePro.
- Gunakan hanya konten yang Anda miliki atau berhak unduh. TikSavePro tidak berafiliasi dengan TikTok.
- Riwayat unduhan hanya ada pada browser/perangkat pengguna; statistik kunjungan disimpan secara agregat di KV.
