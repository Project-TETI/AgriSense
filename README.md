# AgriSense (`v0.1.0`)

Platform web **deteksi dini penyakit daun tanaman berbasis Computer Vision** dan **pemetaan spasial lahan**, dikembangkan oleh **Kelompok Gokils** (DTETI FT UGM) dengan integrasi penuh **AI, Jaringan Komputer, dan Komputasi Awan**.

- **Live Production (Azure VM):** [https://agrisense-teti.indonesiacentral.cloudapp.azure.com](https://agrisense-teti.indonesiacentral.cloudapp.azure.com)
- **Rilis Resmi:** [v0.1.0](https://github.com/Project-TETI/AgriSense/releases/tag/v0.1.0)
- **Dokumentasi:** [docs/index.md](docs/index.md) · [Arsitektur Azure & Jaringan](azure-architecture-plan.md) · [Panduan Deployment](steps.md)

![Halaman Utama AgriSense](docs/images/ui-landing.jpg)

---

## Fitur Utama

- **Deteksi Multi-Penyakit (*Bounding Box*):** Mendeteksi lebih dari satu bercak penyakit pada satu citra daun sekaligus menggunakan **RT-DETRv2-R18vd (FP32 ONNX)** untuk **3 komoditas (20 kelas)**: **Tomat** (7 kelas), **Jagung** (4 kelas), dan **Padi** (9 kelas).
- **Kamera *Viewfinder* & Validasi Input:** Panduan deteksi daun *real-time* + penolakan foto non-daun (`YOLOX-Nano ONNX`) serta pemeriksaan ketajaman foto (*Laplacian Variance*).
- **Peta Monitoring Spasial:** Pencatatan titik koordinat blok lahan dan pemantauan status kesehatan terbaru melalui peta interaktif **Leaflet**.
- **Riwayat & Katalog Penyakit:** Penyimpanan foto inspeksi secara privat di **Azure Blob Storage** (disajikan lewat *signed URL*) beserta ensiklopedia gejala, penyebab, dan langkah penanganan.
- **Autentikasi & Keamanan:** JWT + rotasi *Refresh Token* HttpOnly, verifikasi **Email OTP 6-digit** & reset password via SMTP, serta TLS 1.2/1.3 (Let's Encrypt).

![Detail Hasil Deteksi Penyakit](docs/images/ui-detection-detail.jpg)

---

## Arsitektur & Tech Stack

| Layer | Teknologi | Peran |
|---|---|---|
| **Frontend** | Next.js 14 (App Router, Standalone SSR), TypeScript, Tailwind CSS, Leaflet | Antarmuka responsif, kamera *viewfinder*, visualisasi *bounding box*, peta spasial |
| **Backend API** | Go 1.26, Gin, GORM, `pgx/v5` | REST API (26 endpoint), auth/OTP, *signed image URL*, adapter Azure Blob/GCS |
| **AI / ML** | Python 3.12, FastAPI, ONNX Runtime (CPU), OpenCV | Inferensi `RT-DETRv2` & `YOLOX-Nano` ringan tanpa runtime PyTorch |
| **Database** | PostgreSQL 16 | Skema relasional *multi-detection* (8 migrasi SQL) & *catalog seeder* |
| **Cloud & Jarkom** | Microsoft Azure VM, Blob Storage, NGINX, Docker Compose | Isolasi `edge_net` & `backend_net` (`internal: true`), NSG + UFW, HTTPS/TLS |
| **CI/CD** | GitHub Actions, GHCR | Uji otomatis (`go test -race` + PG16, `unittest`, `next build`), auto-deploy & rollback |

---

## Struktur Proyek & Menjalankan Secara Lokal

```text
AgriSense/
├── frontend/               # Next.js 14 App Router & UI komponen
├── backend/                # Go Gin API, migrasi SQL (001–008), seeder, & 20 file test
├── ml/                     # FastAPI service, validator citra, & bobot ONNX (tomato, maize, rice, leaf)
├── nginx/                  # Konfigurasi reverse proxy & template TLS produksi
├── scripts/                # Otomasi provisioning VM, deploy + rollback, & monitoring
├── docs/                   # Dokumentasi proyek (GitHub Pages)
├── docker-compose.yml      # Stack pengembangan lokal
└── docker-compose.prod.yml # Stack produksi terisolasi
```

Untuk menjalankan seluruh stack secara lokal:
```bash
cp .env.docker.example .env
docker compose up --build
```

---

## Pengujian & Kualitas Kode

Setiap *Pull Request* dan *push* ke `staging`/`main` divalidasi otomatis oleh GitHub Actions ([ci.yml](.github/workflows/ci.yml)):
- **Backend Go:** `go vet` & `go test -race ./...` pada 20 berkas uji terhadap **PostgreSQL 16** nyata.
- **Layanan ML:** `unittest` untuk validasi citra/blur, *post-processing* RT-DETR (`class-aware NMS`), dan ketersediaan model.
- **Frontend & Ops:** `npm run lint`, verifikasi *production SSR build*, validasi konfigurasi Compose, dan *post-deploy smoke test* (`scripts/monitor.sh smoke`).

---

## Tim Pengembang — Kelompok Gokils (DTETI FT UGM)

| Nama | NIM | Peran |
|---|---|---|
| **Zahra Elfatima** *(Ketua)* | `24/535709/TK/59448` | UI/UX Designer & Software Engineer |
| **Nathanael Satya Saputra** | `24/534424/TK/59236` | Cloud Engineer & AI Engineer |
| **Ninda Alifa Rachmayanti** | `24/545484/TK/60679` | Project Manager & QA/Documentation |
