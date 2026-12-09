# PRD, Arsitektur Sistem, Workflow, & Desain UI/UX — Master Report Reskukar

Dokumen ini merangkum spesifikasi produk (**PRD**), **Arsitektur Teknis**, **Alur Kerja (Workflow)**, dan **Sistem Desain UI/UX** aplikasi **Master Report Reskukar** (Polres Kutai Kartanegara).

---

## 1. Product Requirements Document (PRD)

### 1.1 Latar Belakang & Tujuan
Unit operasional dan pimpinan Sat Reskrim Polres Kutai Kartanegara membutuhkan satu platform terpadu untuk:
1. Memantau sebaran objek vital dan usaha pada sektor **Pertambangan**, **Perkebunan**, dan **Objek Lainnya** secara spasial dan tabular.
2. Mengelola **Data Perkara / Laporan Polisi** beserta status penanganan (`Proses`, `P21`, `Henti Lidik`, `Henti Sidik`) dan penandaan **Atensi Pimpinan**.
3. Memetakan konsesi **Data IUP** (WIUP) dan **Data HGU** di Kalimantan secara interaktif dan cepat tanpa ketergantungan penuh pada kuota API peta berbayar.

### 1.2 Pengguna & Peran (User Personas)
| Peran | Tujuan Utama | Hak Akses |
| :--- | :--- | :--- |
| **Admin** | Mengelola user, memelihara seluruh data sektoral, perkara, IUP, dan HGU | Akses penuh seluruh rute termasuk `/users`, CRUD semua entitas, dan hapus data |
| **Pimpinan** *(Kapolres, Wakapolres, Kabag Ops, Kasat)* | Memantau ringkasan eksekutif, memberi atensi perkara/objek, meninjau konsesi IUP/HGU | Akses `/dashboard`, `/pertambangan`, `/perkebunan`, `/lainnya`, `/laporan-polisi`, `/data-iup`, `/data-hgu` |
| **Kanit / Staf / Lapangan** | Menginput laporan perkara & memperbarui progres penanganan di lapangan | Akses `/staf`, `/laporan-polisi`, `/profile`; unit `tipidter` juga dapat menambah objek sektoral (`/new`) |

### 1.3 Kebutuhan Fungsional Utama
1. **Autentikasi & RBAC:** Login berbasis Firebase Auth + session cookie (`/api/login`), proteksi rute otomatis di `AppBody`, dan redirect default sesuai role (`/dashboard` vs `/staf`).
2. **Dashboard Eksekutif (`/dashboard`):** KPI 6 kartu (Pertambangan, Perkebunan, Objek Lainnya, Perkara Proses, P21, Atensi), Peta GIS interaktif, filter daftar aktivitas terbaru, dan panel detail objek/perkara.
3. **Direktori Data IUP (`/data-iup`):** Filter multi-dimensi (Provinsi, Kabupaten, Jenis Izin, Komoditas, Pencarian), tabel 13 kolom, grafik analitik, dan sinkronisasi klik baris ↔ poligon peta.
4. **Direktori Data HGU (`/data-hgu`):** Indeks ringan (`hgu-index.json.gz`), filter Provinsi/Kabupaten/Skema/Kategori/Pencarian, viewport streaming poligon (`bbox`), dan lookup geometri satuan (`?id=`).
5. **Data Sektoral & Data Perkara:** Form tambah/ubah/hapus, penandaan atensi pimpinan, notifikasi realtime pada Header, dan ekspor laporan (Excel/PDF).

### 1.4 Kebutuhan Non-Fungsional
- **Performa Peta:** Peta Leaflet menggunakan renderer `preferCanvas: true` serta viewport filtering (`bbox`) agar tetap lancar saat menampilkan ribuan poligon.
- **Efisiensi Bandwidth:** Response `/api/wiup` di-cache dengan `ETag` (`304 Not Modified`) + `Cache-Control`, dataset HGU dikompresi `.json.gz`, dan font dimuat lokal (`src/app/fonts/`).
- **Resiliensi & Offline Fallback:** Peta default menggunakan OSM Dark Mode / Esri Satellite (tanpa bergantung pada kuota Google Maps) dan dukungan cache lokal (`data-cache.ts`, `sw.js`).
- **Siap Deploy Mandiri:** `output: 'standalone'` dengan entrypoint `start.js` yang mengikat `0.0.0.0` dan membaca `PORT` / `SERVER_PORT`.

---

## 2. Arsitektur Sistem

### 2.1 Diagram Arsitektur

```mermaid
flowchart TD
    User["Pengguna (Browser / Smart TV / Mobile)"] --> NextUI["Next.js 16 App Router (React 19 + Tailwind)"]

    subgraph Frontend["Lapisan Frontend"]
        NextUI --> RBAC["AppBody & role-permissions.ts"]
        NextUI --> Header["Header (5 Listener Notifikasi Realtime)"]
        NextUI --> MapWrap["MapComponent (map.tsx)"]
        MapWrap --> Leaflet["LeafletGisMap (OSM Dark / Esri Satellite, Canvas)"]
        MapWrap --> GMaps["Google Maps API (Opsional jika API Key aktif)"]
    end

    subgraph DataLayer["Lapisan Data & Cache Klien"]
        NextUI --> FBHooks["useCollection / useDoc (Firebase SDK)"]
        NextUI --> LocalCache["data-cache.ts (localStorage + ETag)"]
    end

    subgraph Backend["Next.js API Routes (Server)"]
        WiupAPI["/api/wiup (ETag + BBox + Mem Cache)"]
        HguAPI["/api/hgu (Gzip Index + LRU Slug Cache)"]
        DbAPI["/api/db & /api/db/health"]
        GeoAPI["/api/reverse-geocode (Google -> Nominatim)"]
        AuthAPI["/api/login & /api/logout"]
    end

    FBHooks <--> Firestore["Cloud Firestore & Firebase Auth"]
    Leaflet --> WiupAPI
    Leaflet --> HguAPI
    DbAPI <--> Postgres["PostgreSQL (Tabel JSONB)"]
    WiupAPI --> WiupFile["public/data/WIUP_Indonesia.geojson"]
    HguAPI --> HguFiles["public/data/hgu/*.json.gz"]
```

### 2.2 Keputusan Arsitektur Kunci
1. **Dual-Engine Peta (`osm` default, `google` opsional):** Peta langsung siap pakai tanpa biaya kuota Google Maps; pengguna dapat berpindah engine lewat tombol di pojok kanan atas peta jika `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` terkonfigurasi.
2. **Strategi GeoJSON Besar (IUP vs HGU):**
   - **IUP (15 MB):** Dinormalisasi dan di-serialize sekali di memori server (`/api/wiup`), dikirim dengan `ETag` + `Cache-Control`, lalu di-cache di memori klien (`__WIUP_MAP_GEOJSON_CACHE__`) dan di-render per viewport pada Leaflet Canvas.
   - **HGU (terkompresi per provinsi):** Indeks atribut dipisah (`hgu-index.json.gz`, ~1.3 MB) untuk tabel/filter, sedangkan geometri poligon dimuat dinamis per `bbox` viewport (`MAX_VIEWPORT_FEATURES = 1200`) dengan cache LRU maksimal 2 provinsi di memori server.
3. **Skema JSONB PostgreSQL:** Seluruh 9 tabel di `src/lib/postgres.ts` memakai struktur seragam `(id TEXT PRIMARY KEY, data JSONB, created_at, updated_at)` agar kompatibel 1:1 dengan dokumen Firestore hasil migrasi.

---

## 3. Workflow Utama Aplikasi

### 3.1 Alur Autentikasi & Routing RBAC

```mermaid
sequenceDiagram
    participant U as User
    participant A as AppBody (layout.tsx)
    participant F as Firebase Auth + Firestore
    participant R as role-permissions.ts

    U->>A: Buka rute aplikasi
    A->>F: Cek status user & dokumen users/{uid}
    alt Belum login
        A-->>U: Redirect ke /login
    else Sudah login
        A->>R: isRouteAllowedForUser(pathname, user)
        alt Rute diizinkan
            A-->>U: Render Header + Konten Halaman + Footer
        else Rute ditolak
            A->>R: getDefaultRouteForUser(user)
            A-->>U: Redirect ke /dashboard atau /staf
        end
    end
```

### 3.2 Alur Interaksi Data IUP & Data HGU (Tabel ↔ Peta)

```mermaid
flowchart LR
    A["User ubah Filter / Pencarian"] --> B["useDeferredValue menunda komputasi berat"]
    B --> C["Filter baris DataTable secara instan"]
    B --> D["Perbarui layer poligon di Leaflet Canvas"]
    E["User klik baris di Tabel"] --> F["Set selectedFeatureId"]
    F --> G{"Geometri ada di viewport?"}
    G -- Ya --> H["Sorot poligon (#00ffff) & fitBounds"]
    G -- Tidak (HGU) --> I["Fetch /api/hgu?id=..."]
    I --> H
    H --> J["Buka popup detail & tampilkan panel grafik/detail kanan"]
```

### 3.3 Alur Notifikasi Realtime Header
1. Saat `Header` mount, timestamp awal sesi disimpan tetap pada `sessionStartRef`.
2. Lima query `onSnapshot` (`limit(5)`) memantau `attentionGivenAt` & `statusUpdatedAt` pada `criminal_cases` serta `atensiUpdatedAt` pada `minings`, `plantations`, `others`.
3. Notifikasi baru dide-duplikasi melalui `seenNotifIdsRef` sehingga listener tidak pernah diputus/disambung ulang saat notifikasi masuk.

---

## 4. Desain UI/UX

### 4.1 Identitas Visual & Color Palette (`globals.css`)
Aplikasi mengusung tema **Dark-First Tactical Navy & Amber** yang nyaman dipantau di ruang komando maupun layar mobile:

| Token CSS | Nilai HSL | Fungsi Visual |
| :--- | :--- | :--- |
| `--background` | `217 56% 9%` | Latar utama biru dongker gelap |
| `--card` / `--popover` | `215 33% 13%` | Permukaan panel, kartu KPI, dan modal |
| `--primary` | `226 65% 32%` | Aksi primer & elemen identitas |
| `--accent` / `--ring` | `38 92% 51%` | Sorotan emas/amber untuk fokus, badge penting, & kontrol aktif |
| `--destructive` | `0 63% 31%` | Peringatan, hapus data, & status kritis |
| `--border` / `--input` | `215 33% 20%` | Garis pemisah tipis berlatar gelap |

### 4.2 Tipografi (`src/app/layout.tsx`)
Seluruh font di-host lokal (`src/app/fonts/*.woff2`) agar tampil konsisten bahkan saat offline:
- **Body & Tabel:** `Inter` (`--font-inter`)
- **Heading & Judul Halaman:** `Montserrat` (`--font-montserrat`, weight `600–800`)
- **Aksen Taktis / Telemetry:** `Orbitron` (`--font-orbitron`)

### 4.3 Struktur Layout & Pola Interaksi
1. **Single-Viewport App Shell (`html, body { height: 100%; overflow: hidden; }`):**
   - Header tetap di atas (`Header`), konten mengisi sisa tinggi layar dengan scroll terkontrol di dalam panel/tabel, dan `Footer` ringkas di bawah.
2. **Grid Dashboard & Direktori GIS (IUP / HGU):**
   - **Desktop (`lg`):** Tata letak 2 baris dengan rasio **3 : 2** (`grid-rows-5`). Baris atas dibagi **2 : 1** (Peta GIS di kiri, Panel Detail/Grafik di kanan); baris bawah menampilkan `DataTable` (`pageSize={5}`) agar peta, detail, dan tabel terlihat bersamaan tanpa scroll halaman.
   - **Mobile:** Menggunakan tab switcher (`Peta`, `Daftar Objek`, `Detail`) agar ruang layar kecil tetap fokus.
3. **Simbologi Peta & Kontrol Mengambang:**
   - Kontrol mengambang semi-transparan (`bg-background/65 backdrop-blur-md`) untuk switch **Kawasan Lindung**, **OSM Dark / Satelit**, **Lock Pan**, **Zoom**, dan **Fullscreen**.
   - Legenda poligon IUP & HGU diletakkan di sudut kiri bawah peta dengan warna kontras tinggi (batubara `#1e293b`, mineral `#2563eb`, eksplorasi `#ef4444`, HGU sawit `#10b981`, HGU non-sawit `#0ea5e9`).
4. **Aksesibilitas & Dukungan Smart TV:**
   - Navigasi keyboard & D-Pad Smart TV didukung melalui `tabIndex`, `role="button"`, handler `Enter`/`Space`, serta gaya spatial focus di `globals.css`.
