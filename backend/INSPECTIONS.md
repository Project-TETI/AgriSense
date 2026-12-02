# Pemeriksaan foto dan integrasi ML

`POST /api/v1/inspections` memerlukan access token Bearer dan `multipart/form-data` dengan tepat satu `plant` (kode tanaman katalog) dan satu `file` (JPEG atau PNG, maksimal 5 MiB). `location_id` opsional dapat disertakan untuk menghubungkan pemeriksaan ke lokasi milik pengguna dengan tanaman yang sama. Isi gambar diperiksa, termasuk batas 20 juta piksel. Batas awal adalah 20 request per menit per IP per proses; beberapa replika memerlukan pembatasan bersama di gateway.

Respons 201 berisi `inspection_id`, `location_id` (null jika tidak diberikan), `plant`, `predicted_class`, `confidence_score`, `status`, `disease_info`, `catalog_available`, `image_url`, dan `created_at`. Hasil sehat dan `UNCERTAIN` tidak memiliki informasi penyakit; `UNCERTAIN` disimpan dengan kelas `unknown`. Jika kelas tidak ada di katalog, `catalog_available` bernilai false. Hasil gagal, gambar buram, dan error ML tidak disimpan sebagai pemeriksaan.

Contoh dari direktori `backend/`, setelah API dan ML berjalan dan `ACCESS_TOKEN` diisi:

```sh
curl -X POST http://localhost:8080/api/v1/inspections \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -F 'plant=tomato' -F 'file=@/path/daun.jpg'
```

`GET /api/v1/inspections/:id/image` memerlukan token pemilik. Jangan membuat folder foto menjadi static/public. Daftar dan detail tersedia melalui `GET /api/v1/inspections` dan `GET /api/v1/inspections/:id`; penghapusan histori tersedia melalui `DELETE /api/v1/inspections/:id`.

## Lokasi pemantauan

`POST /api/v1/locations` membuat lokasi milik pengguna login. Kirim JSON berisi `name`, kode `plant`, `latitude`, dan `longitude`. Nama wajib berisi 1–100 karakter; kode tanaman harus cocok dengan tanaman di katalog; koordinat wajib berpasangan dan berada dalam rentang latitude `-90..90` dan longitude `-180..180`.

`GET /api/v1/locations` hanya mengembalikan lokasi milik pengguna login. Respons lokasi berisi `id`, `name`, `plant`, `plant_display_name`, `latitude`, `longitude`, dan `created_at`.

`inspections.location_id` nullable; pemeriksaan lama tetap tidak terhubung ke lokasi setelah migration `005_monitoring_locations.sql`, tanpa backfill atau perubahan pada foto dan hasil pemeriksaan.

`GET /api/v1/locations/map` hanya mengembalikan lokasi milik pengguna login yang memiliki pemeriksaan. Maksimal satu marker dikembalikan per lokasi. Pemeriksaan terbaru dipilih menurut `created_at DESC, id DESC`, sebelum kondisi diperhitungkan; koordinat marker berasal dari lokasi. Mendukung filter `plant`, bounding box (`min_lat`, `max_lat`, `min_lng`, `max_lng`), dan `limit` (default 200, rentang 1–500).

Respons berbentuk `{"points":[...]}`. Setiap elemen `points` memiliki field berikut:

| Field | Tipe JSON | Arti |
|---|---|---|
| `id` | string (UUID) | ID lokasi pemantauan. |
| `latest_inspection_id` | string (UUID) | ID pemeriksaan terbaru di lokasi tersebut. |
| `name` | string | Nama lokasi. |
| `plant` | string | Kode tanaman pada lokasi. |
| `latitude` | number | Latitude lokasi. |
| `longitude` | number | Longitude lokasi. |
| `status` | string | Status pemeriksaan terbaru. |
| `predicted_class` | string atau `null` | Kelas prediksi pemeriksaan terbaru. |
| `confidence` | number atau `null` | Confidence pemeriksaan terbaru. |
| `created_at` | string (timestamp RFC 3339) | Waktu pembuatan pemeriksaan terbaru. |
| `condition` | string atau `null` | Kondisi turunan: `healthy`, `sick`, atau `uncertain`; `null` untuk kelas/status null atau kombinasi tidak valid. |

Kondisi berasal dari pasangan status/kelas yang valid: `SUCCESS` + `healthy` menjadi `healthy`, `SUCCESS` + kode kelas valid selain `healthy`/`unknown` menjadi `sick`, dan `UNCERTAIN` + `unknown` menjadi `uncertain`. Pasangan tidak valid tetap memakai pemeriksaan terbaru sebagai marker, tetapi `condition` bernilai JSON `null`.

`GET /api/v1/locations/:id/inspections` hanya mengembalikan pemeriksaan pada lokasi milik pengguna login, urutan terbaru dahulu (`created_at DESC, id DESC`). Respons berbentuk `{"inspections":[...],"total":0,"limit":10,"offset":0}`. Setiap item menggunakan DTO pemeriksaan yang sama seperti `GET /api/v1/inspections`: `inspection_id` (UUID string), `plant`, `plant_display_name`, `predicted_class`, `confidence_score`, `status`, `image_url`, dan `created_at`; `disease_info` adalah objek atau `null`, `catalog_available` adalah boolean atau `null`, `location_id` adalah UUID string atau `null`, dan `latitude`/`longitude` adalah number atau `null`. `disease_info` memuat `class_name`, `display_name`, `cause`, `description`, `symptoms` (string atau `null`), dan `recommendation`. `message` berupa string dan hanya disertakan jika tersedia. `total` adalah jumlah semua pemeriksaan pada lokasi, sedangkan `limit` dan `offset` menunjukkan halaman yang diminta. `limit` default 10, rentang 1–50; `offset` default 0, rentang 0–1.000.000. Array kosong dikembalikan sebagai `[]`.

Error menggunakan `{"error":{"code":"...","message":"..."}}`: input salah 400, foto terlalu besar 413, buram 422 `BLURRY_IMAGE`, ML tidak tersedia 503, timeout ML 504, dan respons ML tidak valid 502. ML belum menyediakan deteksi non-leaf khusus; `UNCERTAIN` tidak menjamin foto bukan daun.

## Konfigurasi

- `ML_SERVICE_URL`: origin ML, default `http://127.0.0.1:8000`; timeout 15 detik. Dari root repository, jalankan ML dengan `Env/bin/python -m uvicorn ml.api.main:app --host 127.0.0.1 --port 8000` jika dependency tersedia.
- `INSPECTION_STORAGE_DIR`: folder privat lokal, default `data/inspections` relatif terhadap direktori kerja backend. Folder default diabaikan Git. Penyimpanan lokal untuk development satu mesin; backup file dan database bersama-sama.
- `AZURE_BLOB_CONTAINER_SAS_URL`: URL HTTPS container Blob privat beserta SAS dengan izin read, create/write, dan delete. Jangan masukkan nilainya ke Git atau log. Saat disetel, gambar disimpan di Azure. Nilai ini wajib saat `GIN_MODE=release`. Batasi izin dan masa berlaku SAS; pastikan container tidak terbuka untuk publik. Integrasi Azure diuji dengan mock, belum dengan akun Azure nyata.

Seed katalog tomat saat ini data dummy dan belum ditinjau untuk digunakan sebagai panduan bagi petani. `go run ./cmd/seed` dari `backend/` menjalankan AutoMigrate sebelum mengisi data.

## Skema dan keterbatasan

Kolom `predicted_class` nullable menyimpan kelas meskipun data katalog belum ada. `image_url` di database menyimpan key internal, bukan URL publik. Untuk database lama tersedia `migrations/003_inspection_predicted_class.sql`; server juga menjalankan AutoMigrate saat startup. Backup dan uji perubahan pada salinan database terlebih dahulu.

Kegagalan insert yang teridentifikasi akan membersihkan foto. Jika hasil penulisan database atau upload Azure tidak dapat dipastikan, file dipertahankan untuk menghindari kehilangan foto dari record yang mungkin sudah tersimpan. Log mencatat key yang perlu diperiksa. Gangguan proses atau kegagalan cleanup dapat meninggalkan file yatim; rekonsiliasi diperlukan sebelum production. Hindari retry otomatis jika respons pemeriksaan hilang karena request belum idempoten.

Tes integrasi pemeriksaan memakai `INSPECTION_TEST_DATABASE_DSN` untuk PostgreSQL khusus tes. Tanpa variabel tersebut tes integrasi dilewati; jangan gunakan database development atau production.
