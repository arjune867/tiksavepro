# TikSavePro

TikSavePro adalah aplikasi web downloader khusus TikTok dengan tampilan responsif, dukungan PWA, dashboard admin, dan backend Cloudflare Pages Functions.

## Fitur

- Unduh video TikTok MP4 tanpa watermark (kualitas mengikuti media yang disediakan provider).
- Ekstraksi audio MP3 jika tersedia dari provider.
- Unduh carousel / slide foto.
- Riwayat ekstraksi lokal di browser.
- Dashboard admin untuk brand, tab fitur, dan konfigurasi slot iklan.
- Statistik kunjungan dan jumlah proses ekstraksi melalui Cloudflare KV.
- API proxy same-origin dengan validasi URL TikTok dan rate limit.
- PWA installable dengan service worker.
- Halaman kebijakan privasi dan ketentuan layanan.

## Struktur utama

- `tiktok.html` — halaman downloader.
- `admin-tiktok.html` — dashboard admin.
- `functions/api/[[path]].js` — Cloudflare Pages Functions API.
- `manifest.json`, `sw.js`, `icon.svg` — dukungan PWA.
- `privacy.html`, `terms.html` — halaman kebijakan.
- `SETUP-CLOUDFLARE.md` — panduan deployment dan konfigurasi.

## Deploy

Cloudflare Pages project `tiksavepro` has been provisioned and linked to this GitHub repository. The temporary production address is `https://tiksavepro-44r.pages.dev`. A Cloudflare KV namespace is provisioned and bound as `TIKSAVE_KV` for production and preview.


Hubungkan repository ini ke Cloudflare Pages (Git integration), gunakan branch `main`, tanpa build command, dan root repository sebagai output directory. Tambahkan binding KV bernama `TIKSAVE_KV`, lalu buat secrets `ADMIN_PIN` dan `ADMIN_SESSION_SECRET`.

Ikuti panduan lengkap di [SETUP-CLOUDFLARE.md](SETUP-CLOUDFLARE.md).

## Catatan

- Provider ekstraksi pihak ketiga dapat berubah atau mengalami gangguan.
- Tidak ada PIN admin default; konfigurasi secret wajib dilakukan sebelum dashboard dapat digunakan.
- Riwayat hanya tersimpan pada browser pengguna, bukan sinkron lintas perangkat.
- Statistik KV bersifat agregat/perkiraan dan bukan sistem analitik real-time.
- Gunakan hanya media yang Anda miliki atau berhak unduh. TikSavePro tidak berafiliasi dengan TikTok.
