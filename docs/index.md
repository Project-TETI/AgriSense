# AgriSense

**AgriSense** (`v0.1.0`) adalah aplikasi web berbasis *computer vision* dan pemetaan spasial untuk membantu petani maupun pengelola lahan mendeteksi penyakit tanaman secara cepat melalui foto daun.

- **Aplikasi Live (Azure VM):** [https://agrisense-teti.indonesiacentral.cloudapp.azure.com](https://agrisense-teti.indonesiacentral.cloudapp.azure.com)
- **Repositori GitHub:** [https://github.com/Project-TETI/AgriSense](https://github.com/Project-TETI/AgriSense)
- **Rilis Terbaru:** [v0.1.0](https://github.com/Project-TETI/AgriSense/releases/tag/v0.1.0)
- **Video Demo (YouTube):** *Akan ditambahkan setelah presentasi*

---

## 1. Tentang Produk

### Masalah yang Diselesaikan
Menurut data **FAO**, hingga **40% produksi tanaman pangan global** hilang setiap tahun akibat hama dan penyakit, sementara di Indonesia (**Kementerian Pertanian RI**) masih terdapat kekurangan sekitar **37.000–45.000 penyuluh pertanian** sehingga satu penyuluh kerap harus melayani 3–5 desa sekaligus. Akibatnya, identifikasi penyakit tanaman di lapangan sering terlambat dan subjektif—apalagi satu helai daun bisa memiliki lebih dari satu jenis bercak penyakit sekaligus, sedangkan foto kamera ponsel di kebun sering buram atau tidak terarah.

### Fitur Utama
- **Deteksi Multi-Penyakit (*Bounding Box*):** Menandai lebih dari satu bercak penyakit pada satu foto daun sekaligus lengkap dengan tingkat keyakinan (*confidence score*) dan rekomendasi penanganan.
- **Kamera *Viewfinder* & Validasi Input:** Mendeteksi keberadaan daun secara *real-time* saat memotret, menolak foto non-daun (`NOT_LEAF`), dan memberi peringatan jika foto buram (*blur check*).
- **Peta Monitoring Lahan:** Menyimpan lokasi titik lahan beserta koordinatnya di peta interaktif **Leaflet** untuk memantau kondisi kesehatan terbaru tiap blok tanaman.
- **Riwayat & Katalog Penyakit:** Menyimpan hasil pemeriksaan lengkap dengan foto privat di cloud, serta menyediakan ensiklopedia penyakit (gejala, penyebab, dan penanganan).
- **Autentikasi Aman dengan OTP Email:** Pendaftaran dan pemulihan kata sandi dilengkapi verifikasi kode OTP 6-digit melalui email.

### Komoditas & Kelas yang Didukung (3 Tanaman, 20 Kelas)

| Komoditas | Jumlah Kelas | Daftar Kelas Terdeteksi |
|---|---:|---|
| **Tomat** (`tomato`) | 7 | `bacterial_spot`, `early_blight`, `healthy`, `late_blight`, `leaf_mold`, `target_spot`, `black_spot` |
| **Jagung** (`maize`) | 4 | `common_rust`, `gray_leaf_spot`, `healthy`, `northern_leaf_blight` |
| **Padi** (`rice`) | 9 | `bacterial_leaf_blight`, `brown_spot`, `healthy`, `hispa`, `leaf_blast`, `leaf_scald`, `leaf_smut`, `narrow_brown_leaf_spot`, `neck_blast` |

---

## 2. Panduan Penggunaan & Skenario Demo

Aplikasi dapat langsung dicoba melalui [https://agrisense-teti.indonesiacentral.cloudapp.azure.com](https://agrisense-teti.indonesiacentral.cloudapp.azure.com):

1. **Registrasi & Verifikasi OTP:** Daftar akun baru di `/registrasi`, masukkan kode OTP 6-digit yang dikirim ke email, lalu masuk melalui `/login`.
2. **Pindai Daun (`/periksa`):** Pilih jenis tanaman (**Tomat**, **Jagung**, atau **Padi**) dan lokasi lahan (opsional). Ambil foto langsung menggunakan kamera *viewfinder* atau unggah dari galeri, lalu lihat hasil *bounding box* dan rekomendasi penanganannya.
3. **Pantau Peta (`/peta-monitoring`):** Tambahkan titik koordinat lahan dan lihat status kesehatan terbaru masing-masing lokasi pada peta interaktif.
4. **Cek Riwayat & Katalog (`/riwayat` & `/penyakit`):** Tinjau kembali riwayat pemeriksaan sebelumnya atau jelajahi katalog referensi penyakit tanaman.

### Tampilan Aplikasi

![Halaman Utama AgriSense](./images/ui-landing.jpg)
*Halaman depan AgriSense pada domain produksi Azure.*

![Detail Hasil Deteksi Penyakit Daun](./images/ui-detection-detail.jpg)
*Hasil deteksi penyakit lengkap dengan bounding box, skor keyakinan, gejala, penyebab, dan langkah penanganan.*

---

## 3. Ringkasan Teknologi & Arsitektur

AgriSense dibangun dengan arsitektur *3-Tier* berbasis kontainer Docker agar ringan, terisolasi, dan mudah dikelola:

- **Frontend:** Next.js 14 (App Router, *Standalone SSR*), TypeScript, Tailwind CSS, dan Leaflet.
- **Backend API:** Go 1.26 (Gin & GORM), autentikasi JWT + *Refresh Token* HttpOnly, pengiriman OTP via Gmail SMTP, serta *signed URL* untuk akses foto privat.
- **Database & Storage:** PostgreSQL 16 (8 migrasi skema relasional *multi-detection*) dan **Azure Blob Storage** untuk penyimpanan foto inspeksi.
- **Arsitektur AI (ONNX Runtime CPU):**
  - *Pre-validation* ukuran/resolusi (maks. 5 MB, 20 MP) dan ketajaman citra (*Laplacian Variance*).
  - **RT-DETRv2-R18vd (FP32 ONNX):** Deteksi multi-penyakit (`640×640`, *confidence threshold* `0.60`, *class-aware NMS* `IoU 0.70`).
  - **YOLOX-Nano (ONNX):** Deteksi daun *real-time* di kamera dan *fallback gate* untuk menolak foto non-daun.
- **Cloud, Jaringan, & CI/CD:**
  - Berjalan di **Azure Linux VM** (`Indonesia Central`) di balik **NGINX** dengan **HTTPS/TLS Let's Encrypt** dan HTTP/2.
  - Keamanan jaringan berlapis menggunakan **Azure NSG**, **UFW** (hanya membuka port `22`, `80`, `443`), serta isolasi dua jaringan Docker (`edge_net` dan `backend_net` berstatus `internal: true` untuk database dan ML).
  - Otomasi pengujian (`go test -race` + PostgreSQL 16, `unittest` ML, `npm run build`), publikasi image ke **GHCR**, dan deployment ke VM melalui **GitHub Actions** dengan *smoke test* serta *auto-rollback*.

---

## 4. Pengujian & Dokumentasi Teknis

Seluruh perubahan kode divalidasi otomatis sebelum rilis melalui pipeline **GitHub Actions**:
- **Backend Go (`go test -race ./...`):** 20 berkas uji unit dan integrasi terhadap PostgreSQL 16 nyata (autentikasi JWT/OTP, katalog, inspeksi multi-deteksi, lokasi peta, dan adapter penyimpanan).
- **Layanan ML (`unittest`):** 3 rangkaian uji untuk validasi citra/blur, *post-processing* RT-DETRv2 + *class-aware NMS*, dan ketersediaan model 3 komoditas.
- **Frontend & Infrastruktur:** Pemeriksaan `npm run lint`, *production SSR build*, validasi Docker Compose, serta *post-deploy smoke test* (`monitor.sh smoke`).

Dokumentasi teknis lengkap tersedia di repositori:
- [Rancangan Arsitektur Cloud & Jaringan (`azure-architecture-plan.md`)](https://github.com/Project-TETI/AgriSense/blob/main/azure-architecture-plan.md)
- [Panduan Deployment Produksi (`steps.md`)](https://github.com/Project-TETI/AgriSense/blob/main/steps.md)

---

## 5. Identitas Kelompok

**Kelompok Gokils** — Project Senior Project TI  
Departemen Teknik Elektro dan Teknologi Informasi (DTETI), Fakultas Teknik, Universitas Gadjah Mada

| Nama | NIM | Peran |
|---|---|---|
| **Nathanael Satya Putra** | `24/534424/TK/59236` | Cloud Engineer & AI Engineer |
| **Zahra Elfatima** | `24/535709/TK/59448` | UI/UX Designer & Software Engineer |
| **Ninda Alifa Rachmayanti** | `24/545484/TK/60679` | Project Manager|
