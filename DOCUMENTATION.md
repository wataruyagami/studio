# Dokumentasi Aplikasi — Master Report Reskukar

Aplikasi sistem informasi geografis (GIS), manajemen data sektoral (Pertambangan, Perkebunan, Objek Lainnya), direktori konsesi **Data IUP** & **Data HGU**, serta manajemen perkara (**Laporan Polisi**) untuk Polres Kutai Kartanegara.

---

## 1. Tech Stack

- **Framework:** Next.js `16.3.0` (App Router, Turbopack dev, `output: 'standalone'`)
- **Bahasa & Runtime:** TypeScript `^5`, React `19.2.8`, Node.js
- **Styling & UI:** Tailwind CSS `^3.4.1`, Radix UI, Lucide React, Recharts, TanStack React Table (`@tanstack/react-table`)
- **Peta & GIS:**
  - **Leaflet (`1.9.4`)** dengan `preferCanvas: true` — engine default (`osm`), mendukung mode **OSM Dark Mode** dan **Satelit (Esri)** tanpa kuota API berbayar.
  - **Google Maps (`@vis.gl/react-google-maps`)** — engine opsional apabila `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` tersedia.
- **Database & Autentikasi:**
  - **Firebase** (Authentication & Cloud Firestore realtime `onSnapshot`)
  - **PostgreSQL (`pg`)** — endpoint REST `/api/db` & `/api/db/health` beserta skrip migrasi backup Firestore (`npm run db:migrate`).
- **Ekspor Dokumen:** `xlsx` (Excel), `jspdf` & `jspdf-autotable` (PDF), `html2canvas`
- **AI (Opsional):** Genkit (`@genkit-ai/next`, `@genkit-ai/googleai`)

---

## 2. Struktur Direktori Utama

```text
.
├── public/
│   ├── data/
│   │   ├── WIUP_Indonesia.geojson        # Dataset GeoJSON IUP (15 MB)
│   │   └── hgu/                          # Dataset HGU terindeks & terkompresi (.json.gz)
│   │       ├── hgu-index.json.gz         # Indeks ringan tabel & filter HGU
│   │       └── <provinsi>.json.gz        # Geometri HGU per provinsi Kalimantan
│   └── sw.js                             # Service Worker PWA
├── scripts/
│   └── migrate-firestore-to-postgres.mjs # Skrip migrasi backup Firestore -> PostgreSQL
├── src/
│   ├── app/
│   │   ├── (app)/                        # Rute terautentikasi (layout dengan Header)
│   │   │   ├── dashboard/page.tsx        # Dashboard utama Admin & Pimpinan
│   │   │   ├── staf/page.tsx             # Laman kerja peran Staf/Kanit/Lapangan
│   │   │   ├── pertambangan/             # CRUD & analitik objek Pertambangan
│   │   │   ├── perkebunan/               # CRUD & analitik objek Perkebunan
│   │   │   ├── lainnya/                  # CRUD & analitik Objek Lainnya
│   │   │   ├── laporan-polisi/           # Manajemen Data Perkara / Laporan Polisi
│   │   │   ├── data-iup/page.tsx         # Direktori & Peta GIS Data IUP (WIUP)
│   │   │   ├── data-hgu/page.tsx         # Direktori & Peta GIS Data HGU Kalimantan
│   │   │   ├── users/                    # Manajemen pengguna (khusus Admin)
│   │   │   └── profile/page.tsx          # Profil pengguna
│   │   ├── api/
│   │   │   ├── db/route.ts               # CRUD JSONB PostgreSQL
│   │   │   ├── db/health/route.ts        # Cek status koneksi & jumlah baris PostgreSQL
│   │   │   ├── hgu/route.ts              # API indeks, detail ID, dan viewport bbox HGU
│   │   │   ├── wiup/route.ts             # API GeoJSON WIUP dengan cache ETag & bbox
│   │   │   ├── reverse-geocode/route.ts  # Reverse geocoding (Google / OSM Nominatim)
│   │   │   ├── login/route.ts            # Session cookie login
│   │   │   └── logout/route.ts           # Session cookie logout
│   │   ├── fonts/                        # Font lokal self-hosted (Inter, Montserrat, Orbitron)
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── components/
│   │   ├── header.tsx                    # Navigasi utama, notifikasi realtime, fullscreen
│   │   ├── map.tsx                       # Wrapper peta (OSM/Leaflet & Google Maps)
│   │   ├── leaflet-gis-map.tsx           # Implementasi Leaflet GIS (Dark OSM, Satelit, IUP, HGU)
│   │   ├── wiup-layer.tsx                # Layer WIUP untuk Google Maps
│   │   ├── protected-area-layer.tsx      # Layer Kawasan Lindung
│   │   ├── data-iup/                     # Kolom tabel & panel detail/radar IUP
│   │   └── data-hgu/                     # Kolom tabel & panel detail/chart HGU
│   ├── firebase/                         # Provider, konfigurasi, hook useCollection & useDoc
│   ├── hooks/                            # use-user, use-online-status, use-toast, use-mobile
│   └── lib/
│       ├── postgres.ts                   # Pool PostgreSQL & inisialisasi tabel JSONB
│       ├── iup-geojson.ts                # Normalisasi GeoJSON IUP, bbox, & ekstraksi tabel
│       ├── data-cache.ts                 # Client-side SWR & ETag cache (localStorage)
│       ├── role-permissions.ts           # Kontrol akses berbasis role & unit
│       └── types.ts                      # Definisi tipe TypeScript domain aplikasi
├── next.config.ts
├── start.js                              # Entrypoint produksi (auto-build, static copy, bind 0.0.0.0)
└── package.json
```

---

## 3. Hak Akses & Peran Pengguna (RBAC)

Aturan akses dikelola di [role-permissions.ts](file:///Users/gustiroby/Pictures/APPS%20DEV/Master%20report%20reskukar/src/lib/role-permissions.ts) dengan normalisasi `role`, `subRole`, dan `unit` (case-insensitive):

| Role | Default Route | Akses Halaman | Hak Khusus |
| :--- | :--- | :--- | :--- |
| **Admin** | `/dashboard` | Semua halaman termasuk `/users`, `/data-iup`, `/data-hgu` | CRUD seluruh data, manajemen user, hapus dokumen |
| **Pimpinan** | `/dashboard` | Semua halaman kecuali `/users` dan `/staf` | Melihat seluruh data sektoral, perkara, Data IUP, Data HGU |
| **Kanit / Staf / Lapangan** | `/staf` | `/staf`, `/laporan-polisi`, `/profile` | Unit `tipidter` juga dapat mengakses `/pertambangan/new`, `/perkebunan/new`, `/lainnya/new` |

---

## 4. Fitur Utama Aplikasi

### A. Dashboard Eksekutif (`/dashboard`)
- Menampilkan ringkasan jumlah objek **Pertambangan**, **Perkebunan**, **Objek Lainnya**, serta statistik status **Data Perkara** (`Proses`, `P21`, `Atensi`, `Henti Lidik/Sidik`).
- **Peta GIS Interaktif:** Menampilkan marker objek sektoral, toggle layer **Kawasan Lindung**, mode Fullscreen (`Esc` untuk keluar), serta panel detail objek di sebelah kanan.
- **Daftar Aktivitas Terbaru:** Filter berdasarkan kategori & urutan waktu (terbaru/terlama), terhubung langsung dengan klik marker pada peta.

### B. Data IUP (`/data-iup`)
- Mengambil dataset GeoJSON dari `/api/wiup` (fallback ke `/data/WIUP_Indonesia.geojson`) dan menyimpannya di memori klien (`__WIUP_MAP_GEOJSON_CACHE__`).
- **Filter Terhubung:** Provinsi, Kabupaten, Jenis Izin, Komoditas, dan Pencarian teks (menggunakan `useDeferredValue` agar mengetik tetap ringan).
- **Sinkronisasi Tabel & Peta:**
  - Klik baris pada tabel langsung menyorot poligon IUP terkait, melakukan `fitBounds`, dan membuka popup detail IUP beserta tombol salin koordinat & rute Google Maps.
  - Panel kanan menampilkan grafik ringkasan atau detail lengkap IUP terpilih.

### C. Data HGU (`/data-hgu`)
- Mengambil indeks tabel ringan dari `/api/hgu?mode=index` (terkompresi gzip di `public/data/hgu/hgu-index.json.gz`).
- **Viewport Streaming Geometri:** Peta hanya meminta poligon HGU yang berada di dalam viewport aktif (`bbox`) melalui `/api/hgu?bbox=...` dengan batas maksimal `1200` fitur per viewport agar RAM dan FPS browser tetap terjaga.
- **Filter Terhubung:** Provinsi, Kabupaten, Skema, Kategori, dan Pencarian teks.
- **Klik Baris Tabel:** Jika poligon HGU berada di luar viewport saat ini, peta mengambil geometri spesifik melalui `/api/hgu?id=...`, melakukan zoom ke lokasi, dan menampilkan popup detail HGU.

### D. Manajemen Data Sektoral & Perkara
- **Pertambangan (`/pertambangan`), Perkebunan (`/perkebunan`), Objek Lainnya (`/lainnya`):** Tabel data lengkap, grafik analitik (`Recharts`), form tambah/ubah data, penandaan atensi pimpinan, serta ekspor data.
- **Data Perkara / Laporan Polisi (`/laporan-polisi`):** Pencatatan perkara, filter per unit, pembaruan status (`P21`, `Henti Lidik`, `Henti Sidik`, dll.), dan notifikasi realtime pada header.

---

## 5. Spesifikasi API Backend

| Endpoint | Method | Fungsi |
| :--- | :--- | :--- |
| `/api/wiup` | `GET` | Menyajikan GeoJSON WIUP ternormalisasi dengan `ETag` (`304 Not Modified`), dukungan filter `?bbox=swLng,swLat,neLng,neLat`, dan cache memori server. |
| `/api/wiup` | `POST` | Mengunggah/memperbarui GeoJSON IUP kustom (`public/data/wiup-custom.geojson`). |
| `/api/wiup` | `DELETE` | Menghapus GeoJSON kustom dan kembali ke dataset bawaan. |
| `/api/hgu` | `GET` | `?mode=index` untuk indeks tabel; `?id=<id>` untuk 1 fitur poligon; `?bbox=...&provinsi=...&kabupaten=...&skema=...&kategori=...&search=...` untuk fitur viewport peta. |
| `/api/db` | `GET` | Membaca item berdasarkan `?collection=<tabel>&id=<id>` atau daftar terbaru `?collection=<tabel>&limit=100` (maks `5000`). |
| `/api/db` | `POST` | Upsert dokumen JSONB ke tabel PostgreSQL (`{ collection, id, data }`). |
| `/api/db` | `DELETE` | Menghapus dokumen berdasarkan `?collection=<tabel>&id=<id>`. |
| `/api/db/health` | `GET` | Mengembalikan status koneksi PostgreSQL, nama database, user, waktu server, dan jumlah baris tiap tabel. |
| `/api/reverse-geocode` | `GET` | Mengubah `?lat=...&lng=...` menjadi Desa, Kecamatan, Kabupaten, Provinsi (Google Geocoding dengan fallback otomatis ke OpenStreetMap Nominatim + cache memori). |
| `/api/login` / `/api/logout` | `POST` | Mengelola cookie sesi login aplikasi. |

### Daftar Tabel PostgreSQL (`ALLOWED_PG_TABLES`)
`users`, `minings`, `plantations`, `others`, `criminal_cases`, `validated_hotspots`, `audit_logs`, `map_sync_logs`, `system_meta`.

Setiap tabel menggunakan skema seragam:
```sql
id TEXT PRIMARY KEY,
data JSONB NOT NULL,
created_at TIMESTAMPTZ,
updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

---

## 6. Variabel Lingkungan (`.env`)

Lihat template pada [.env.example](file:///Users/gustiroby/Pictures/APPS%20DEV/Master%20report%20reskukar/.env.example):

```env
# Firebase Client Config (opsional, fallback default ada di src/firebase/config.ts)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_DATABASE_URL=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Google Maps & Gemini (opsional; peta otomatis memakai OSM/Leaflet jika kosong)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
GEMINI_API_KEY=

# Port server (start.js membaca PORT atau SERVER_PORT, default 3000)
PORT=3000

# PostgreSQL Database URL
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require
```

> **Keamanan:** Jangan pernah melakukan commit file `.env` atau file kredensial service account ke repositori Git.

---

## 7. Panduan Menjalankan & Deployment

### Pengembangan Lokal
```bash
npm install
npm run dev          # Menjalankan Next.js Turbopack pada port 9002
npm run typecheck    # Pemeriksaan tipe TypeScript (tsc --noEmit)
npm run lint         # Pemeriksaan ESLint
```

### Build & Produksi (Standalone / Altare / Docker)
```bash
npm run build        # Menghasilkan build produksi di .next/standalone
npm start            # Menjalankan node start.js
```

Perilaku [start.js](file:///Users/gustiroby/Pictures/APPS%20DEV/Master%20report%20reskukar/start.js):
1. Membaca port dari `process.env.PORT || process.env.SERVER_PORT || 3000`.
2. Mengikat host ke `process.env.BIND_HOST || '0.0.0.0'` (mengabaikan `HOSTNAME` container agar dapat diakses dari luar container).
3. Jika `.next/BUILD_ID` belum ada, otomatis menjalankan `next build`.
4. Menyalin `.next/static` dan `public/` ke `.next/standalone` bila belum ada, lalu menjalankan `.next/standalone/server.js`.

### Migrasi Data Backup Firestore ke PostgreSQL
```bash
npm run db:migrate
```
Menjalankan `scripts/migrate-firestore-to-postgres.mjs` untuk memindahkan data JSON backup ke tabel PostgreSQL sesuai `DATABASE_URL`.
