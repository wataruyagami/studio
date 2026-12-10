# PRD, Arsitektur Sistem, Workflow, & Desain UI/UX — Master Report Reskukar

Dokumen ini merangkum spesifikasi produk (**PRD**), **Arsitektur Teknis**, **Alur Kerja (Workflow)**, dan **Sistem Desain UI/UX** aplikasi **Master Report Reskukar** (Polres Kutai Kartanegara) sesuai kondisi terkini aplikasi.

---

## 1. Product Requirements Document (PRD)

### 1.1 Latar Belakang & Tujuan
Unit operasional dan pimpinan Sat Reskrim Polres Kutai Kartanegara membutuhkan satu platform terpadu untuk:
1. Memantau sebaran objek vital dan usaha pada sektor **Pertambangan**, **Perkebunan**, dan **Objek Lainnya** secara spasial dan tabular.
2. Mengelola **Data Perkara / Laporan Polisi** beserta status penanganan (`Proses`, `P21`, `Henti Lidik`, `Henti Sidik`) dan penandaan **Atensi Pimpinan**.
3. Memetakan konsesi **Data IUP** (WIUP) dan **Data HGU** di Kalimantan di atas **basemap OpenStreetMap (OSM)** yang ringan, bebas ketergantungan Google Maps, serta diperkaya overlay kehutanan, batas provinsi, geolokasi Opnavi, dan analisis berita terkini **Gemini AI**.

### 1.2 Pengguna & Peran (User Personas)
| Peran | Tujuan Utama | Hak Akses |
| :--- | :--- | :--- |
| **Admin** | Mengelola user, memelihara seluruh data sektoral, perkara, IUP, dan HGU | Akses penuh seluruh rute termasuk `/users`, CRUD semua entitas, dan hapus data |
| **Pimpinan** *(Kapolres, Wakapolres, Kabag Ops, Kasat)* | Memantau ringkasan eksekutif, memberi atensi perkara/objek, meninjau irisan kawasan hutan & konsesi IUP/HGU | Akses `/dashboard`, `/pertambangan`, `/perkebunan`, `/lainnya`, `/laporan-polisi`, `/data-iup`, `/data-hgu` |
| **Kanit / Staf / Lapangan** | Menginput laporan perkara & memperbarui progres penanganan di lapangan | Akses `/staf`, `/laporan-polisi`, `/profile`; unit `tipidter` juga dapat menambah objek sektoral (`/new`) |

### 1.3 Kebutuhan Fungsional Utama
1. **Autentikasi & RBAC:** Login berbasis Firebase Auth + session cookie (`/api/login`), proteksi rute otomatis di `AppBody`, dan redirect default sesuai role (`/dashboard` vs `/staf`).
2. **Dashboard Eksekutif (`/dashboard`):**
   - KPI 6 kartu (Pertambangan, Perkebunan, Objek Lainnya, Perkara Proses, Perkara Selesai/P21, Perkara Atensi).
   - Peta GIS OSM interaktif + daftar aktivitas terbaru + panel detail objek/perkara.
   - **Widget Rolling Line Irisan IUP & HGU — Kawasan Hutan:** Menampilkan ringkasan 23 IUP dan 176 HGU yang beririsan/berada di kawasan hutan (`HL`, `HP`, `HPT`, `HPK`) beserta estimasi luas (Ha). Klik baris otomatis mengarahkan ke halaman menu terkait (`/data-iup` atau `/data-hgu`), memfokuskan peta pada poligon, menyalakan overlay arsir kawasan hutan, dan menampilkan analisis detail.
3. **Peta GIS OSM & Layanan Pendukung (`LeafletGisMap`):**
   - **Basemap Terfokus OSM Gelap / Terang:** Menggunakan Leaflet (`preferCanvas: true`) + MapLibre GL (`@maplibre/maplibre-gl-leaflet`) dengan tema **OSM Gelap** (CARTO Dark Matter) dan **OSM Terang** (CARTO Voyager Vector `gl/voyager-gl-style`).
   - **Overlay & Fokus Wilayah (Toggleable):**
     - **Batas Provinsi (OSM XML):** Kalimantan Timur (`5449459`), Kalimantan Selatan (`2388615`), Kalimantan Tengah (`2388613`) lengkap dengan tombol fokus perbatasan wilayah (`Semua`, `Kaltim`, `Kalsel`, `Kalteng`).
     - **Arsir Kawasan Hutan:** Pola arsir diagonal 45° (`CanvasPattern`) untuk poligon kawasan hutan (`kawasan-hutan-arsir.geojson`) dipadukan dengan layer Kehutanan BIG.
     - **Kehutanan (BIG) & SDA & Lingkungan (BIG):** Layer ArcGIS MapServer Export dari Satu Peta BIG (`PUBLIK_KEHUTANAN.kmz` & `PUBLIK_SUMBER_DAYA_ALAM_DAN_LINGKUNGAN.kmz`).
     - **Citra Satelit (Overlay):** Layer citra satelit transparan (`opacity: 0.55`) di atas basemap OSM.
     - **Pencarian & Info Alamat Klik (Opnavi):** Pencarian lokasi (`/api/opnavi-search`) dan inspeksi alamat administratif klik peta (`/api/reverse-geocode` dengan Opnavi Web Service + fallback OSM Nominatim).
     - **Rute Peta:** Mengarah ke **OpenStreetMap Directions** (`openstreetmap.org/directions`).
4. **Direktori Data IUP (`/data-iup`) & Data HGU (`/data-hgu`):**
   - Filter multi-dimensi + `useDeferredValue`, sinkronisasi tabel ↔ poligon peta, serta panel detail kanan yang terintegrasi dengan **`<ForestOverlapAiBox />`** untuk menampilkan **luas irisan kawasan hutan (Ha & %)** dan **Recent News + Analisis Hukum/Lingkungan Gemini AI** (`/api/forest-overlap-ai`).

### 1.4 Kebutuhan Non-Fungsional
- **Performa Peta:** Renderer `preferCanvas: true` + custom `HatchedCanvas` untuk arsir kawasan hutan dan `WeakMap` $O(1)$ bbox filtering.
- **Efisiensi Bandwidth:** `/api/wiup` menggunakan cache string JSON + `ETag` (`304 Not Modified`), `/api/hgu` menggunakan indeks gzip (`hgu-index.json.gz`) + streaming viewport `bbox`, dan font dimuat lokal (`src/app/fonts/`).
- **Bebas Google Maps:** Seluruh SDK dan API Google Maps/Google Geocoding telah dihapus; peta berjalan murni di atas stack OSM, CARTO, Opnavi, BIG Satu Peta, dan Esri overlay.

---

## 2. Arsitektur Sistem

### 2.1 Diagram Arsitektur

```mermaid
flowchart TD
    User["Pengguna (Browser / Smart TV / Mobile)"] --> NextUI["Next.js 16 App Router (React 19 + Tailwind)"]

    subgraph Frontend["Lapisan Frontend"]
        NextUI --> RBAC["AppBody & role-permissions.ts"]
        NextUI --> Header["Header (5 Listener Notifikasi Stabil)"]
        NextUI --> Rolling["ForestOverlapRollingWidget (Dashboard)"]
        NextUI --> MapWrap["MapComponent -> LeafletGisMap (OSM Gelap / Terang)"]
        NextUI --> DetailAI["Detail Panel + ForestOverlapAiBox"]
    end

    subgraph MapLayers["Basemap OSM & Overlay Toggleable"]
        MapWrap --> CartoGL["CARTO Vector GL / Raster (OSM Gelap & Terang)"]
        MapWrap --> ProvOSM["Batas Provinsi OSM XML (5449459, 2388615, 2388613)"]
        MapWrap --> ForestHatch["Arsir Kawasan Hutan (CanvasPattern 45°)"]
        MapWrap --> BIG["BIG Satu Peta (Kehutanan & SDA Lingkungan)"]
        MapWrap --> SatOverlay["Citra Satelit Overlay (Esri)"]
    end

    subgraph Backend["Next.js API Routes (Server)"]
        WiupAPI["/api/wiup (ETag + BBox + Mem Cache)"]
        HguAPI["/api/hgu (Gzip Index + LRU Slug Cache)"]
        OverlapAI["/api/forest-overlap-ai (Gemini 2.5 Flash + Search Grounding)"]
        OpnaviSearch["/api/opnavi-search (Opnavi Place Text)"]
        GeoAPI["/api/reverse-geocode (Opnavi Regeo -> OSM Nominatim)"]
        DbAPI["/api/db & /api/db/health"]
    end

    MapWrap --> WiupAPI
    MapWrap --> HguAPI
    MapWrap --> OpnaviSearch
    MapWrap --> GeoAPI
    DetailAI --> OverlapAI
    OverlapAI --> Gemini["Gemini 2.5 Flash API"]
    DbAPI <--> Postgres["PostgreSQL (Tabel JSONB)"]
    NextUI <--> Firestore["Cloud Firestore & Firebase Auth"]
```

### 2.2 Keputusan Arsitektur Kunci
1. **Basemap Tunggal OSM + Overlay Modular:** Basemap dikunci pada **OSM Gelap** dan **OSM Terang** agar identitas visual konsisten; fitur tambahan (Batas Provinsi, Arsir Kawasan Hutan, BIG Kehutanan/SDA, Citra Satelit, Opnavi Klik Info) berdiri sebagai overlay independen.
2. **Pra-komputasi Irisan Hutan (`forest-overlap-summary.json` & `kawasan-hutan-arsir.geojson`):** Memungkinkan deteksi cepat 23 IUP + 176 HGU kawasan hutan lengkap dengan estimasi luas (Ha) tanpa membebani CPU browser saat runtime.
3. **Integrasi Gemini AI dengan Caching:** `/api/forest-overlap-ai` memanggil `gemini-2.5-flash` (dengan `google_search` grounding bila tersedia) dan menyimpan hasil ke cache memori server 1 jam.

---

## 3. Workflow Utama Aplikasi

### 3.1 Alur Investigasi Irisan Kawasan Hutan (Dashboard → Menu IUP/HGU → Gemini AI)

```mermaid
sequenceDiagram
    participant U as User (Dashboard)
    participant W as ForestOverlapRollingWidget
    participant P as Halaman /data-iup atau /data-hgu
    participant M as LeafletGisMap
    participant AI as /api/forest-overlap-ai (Gemini)

    U->>W: Klik baris IUP/HGU beririsan hutan
    W->>P: Navigasi ke ?focusId=<id>&forestOverlay=1
    P->>M: Set selectedFeatureId + initialForestHatch=true
    M-->>U: Zoom ke poligon + nyalakan Arsir Kawasan Hutan
    P->>AI: GET /api/forest-overlap-ai?type=...&id=...
    AI-->>P: Luas irisan (Ha, %) + Ringkasan + Recent News + Sumber
    P-->>U: Tampilkan di kolom Detail Informasi
```

### 3.2 Alur Autentikasi & Routing RBAC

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

### 3.3 Alur Fokus Perbatasan Wilayah & Pencarian Opnavi
1. Pengguna membuka panel **Layer Spasial** di kanan bawah peta dan memilih **Kaltim**, **Kalsel**, **Kalteng**, atau **Semua**.
2. Peta menyorot batas provinsi terkait dari `kalimantan-provinces.geojson` dan menjalankan `fitBounds`.
3. Untuk mencari desa/kecamatan/titik tertentu, pengguna menekan **Cari** di kanan atas peta (memanggil `/api/opnavi-search`) atau mengaktifkan **Info Alamat Klik (Opnavi)** lalu mengklik koordinat mana saja di peta.

---

## 4. Desain UI/UX

### 4.1 Identitas Visual & Color Palette (`globals.css`)
Tema **Dark-First Tactical Navy & Amber**:
- `--background`: `217 56% 9%` (Biru dongker gelap)
- `--card` / `--popover`: `215 33% 13%`
- `--primary`: `226 65% 32%`
- `--accent` / `--ring`: `38 92% 51%` (Emas/amber)
- `--destructive`: `0 63% 31%`

### 4.2 Tipografi (`src/app/layout.tsx`)
Font lokal self-hosted (`src/app/fonts/*.woff2`):
- **Body & Tabel:** `Inter`
- **Heading & Judul:** `Montserrat`
- **Aksen Taktis:** `Orbitron`

### 4.3 Struktur Layout & Pola Interaksi
1. **Single-Viewport App Shell:** Header tetap di atas, konten memenuhi tinggi layar dengan scroll terkontrol di panel detail & tabel, serta Footer ringkas di bawah.
2. **Grid Dashboard & Direktori GIS (IUP / HGU):**
   - **Desktop (`lg`):** Baris atas Peta GIS + Panel Detail (dengan kartu luas irisan hutan & berita Gemini AI); baris bawah `DataTable` (`pageSize={5}`).
   - **Mobile:** Tab switcher (`Peta Digital`, `Aktivitas`, `Detail`).
3. **Kontrol Peta Minimalis:**
   - **Kanan Atas:** Pemilih cepat **Cari (Opnavi)** | **OSM Gelap** | **OSM Terang**.
   - **Kanan Bawah:** **Layer Spasial & Fokus Wilayah**, **Kunci Geser Peta**, **Lokasi Saya**, **Ganti Tema OSM**, dan **Zoom +/-**.
   - **Kiri Bawah:** Legenda objek/poligon IUP/HGU yang dapat di-collapse.
