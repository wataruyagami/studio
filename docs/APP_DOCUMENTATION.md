# Blueprint & Dokumentasi Teknis: Mastermind Report

Aplikasi **Mastermind Report** adalah sistem manajemen data terpadu untuk Satuan Reserse Kriminal (Satreskrim) Polres Kutai Kartanegara. Sistem ini dirancang untuk memantau objek vital di sektor pertambangan dan perkebunan, serta mengelola administrasi laporan perkara kepolisian secara real-time.

---

## 1. Arsitektur Teknologi

Aplikasi ini dibangun dengan *stack* modern untuk memastikan kecepatan, keamanan, dan skalabilitas:

- **Framework Utama:** Next.js 15 (App Router)
- **Bahasa:** TypeScript
- **Styling:** Tailwind CSS (Mobile-First Approach)
- **UI Components:** ShadCN UI (berbasis Radix UI)
- **Backend-as-a-Service:** Firebase
    - **Authentication:** Email/Password & Phone OTP (Registrasi)
    - **Firestore:** Database NoSQL Real-time
    - **Storage:** Penyimpanan foto barang bukti dan objek lapangan
- **Peta:** Google Maps Platform (Advanced Markers & Geocoding)
- **Grafik/Visualisasi:** Recharts
- **AI Integration:** Genkit (Foundation ready)

---

## 2. Struktur Data (Firestore)

Berdasarkan `backend.json`, data diorganisir ke dalam koleksi utama berikut:

### A. Users (`/users/{userId}`)
Menyimpan profil personil kepolisian.
- **Fields:** `uid`, `name`, `email`, `nrp`, `pangkat`, `role`, `unit`, `satuan`, `lastLogin`.
- **Roles:** `Admin`, `Pimpinan`, `Kanit`, `Staf`, `Lapangan`.

### B. Minings (`/minings/{id}`)
Data objek sektor pertambangan.
- **Fields:** `name`, `owner`, `subType` (Jetty, Pit, dll), `location`, `latitude`, `longitude`, `imageUrl`, `submittedBy`.

### C. Plantations (`/plantations/{id}`)
Data objek sektor perkebunan.
- **Fields:** `name`, `owner`, `subType` (PKS, Lahan, dll), `location`, `latitude`, `longitude`, `imageUrl`, `submittedBy`.

### D. Criminal Cases (`/criminal_cases/{id}`)
Administrasi Laporan Polisi (LP).
- **Fields:** `nomor_laporan`, `tanggal_laporan`, `perkara`, `pasal`, `kronologi`, `status_perkara` (Lidik, Sidik, P21, dll), `unit`, `attentionGivenAt`.

---

## 3. Matriks Peran & Izin Akses

| Role | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| **Admin** | Administrator Sistem | Manajemen user, hapus data, konfigurasi sistem. |
| **Pimpinan** | Kapolres/Wakapolres/Kasat | Dashboard monitoring, memberi "Atensi" pada perkara penting. |
| **Kanit** | Kepala Unit (Pidum, Tipidter, dll) | Monitoring khusus unitnya, update status perkara. |
| **Staf** | Administrasi Unit | Input data perkara baru (LP/LAPDU) untuk unit terkait. |
| **Lapangan** | Personil Operasional | Input data objek tambang/kebun dengan foto & GPS. |

---

## 4. Fitur Unggulan

### A. Real-time Monitoring Dashboard
Visualisasi data melalui peta interaktif dan grafik distribusi perkara. Pimpinan dapat melihat secara cepat mana perkara yang sedang berjalan (Lidik/Sidik) dan mana yang sudah selesai (P21).

### B. Field Data Capture (Lapangan)
Fitur khusus untuk personil di lapangan yang mencakup:
- **Auto-Geocoding:** Mendapatkan alamat otomatis dari koordinat GPS.
- **Camera Integration:** Mengambil foto objek langsung dari kamera HP.
- **Image Cropping:** Menyesuaikan rasio foto sebelum diunggah ke server.

### C. Sistem Atensi & Notifikasi
Pimpinan dapat menandai perkara tertentu sebagai "Atensi". Hal ini memicu perubahan visual (border merah) pada tabel dan mengirimkan notifikasi real-time kepada pengguna lain melalui sistem *event listener* Firebase.

### D. Keamanan Berlapis
- **Server-side Session:** Menggunakan session cookies untuk otentikasi yang lebih aman.
- **Firestore Security Rules:** Memastikan data hanya bisa dibaca/tulis oleh personil yang terautentikasi sesuai perannya.

---

## 5. Strategi Responsif (Mobile version)

Aplikasi ini menggunakan pendekatan **"Single Codebase, Multi-Layout"**:
- **Tailwind Grid:** Menggunakan prefix `lg:` untuk layout desktop dan tanpa prefix untuk mobile (default).
- **Hook `useIsMobile`:** Digunakan untuk mengubah perilaku komponen secara drastis (contoh: mengubah layout *side-by-side* menjadi *tab-based* pada halaman Staf).
- **Optimization:** Gambar menggunakan properti `sizes` untuk memastikan performa pemuatan yang cepat di jaringan seluler.

---

## 6. Alur Kerja Registrasi & Login

1. **Registrasi Anggota:**
   - Input nomor HP -> Verifikasi OTP via SMS (Firebase Phone Auth).
   - Setelah HP terverifikasi, lengkapi data NRP, Pangkat, dan Satuan.
   - User baru secara default mendapatkan role `Lapangan`.
2. **Login:**
   - Menggunakan Email & Password.
   - Sistem mencatat `lastLogin` secara otomatis di Firestore.
   - Redireksi otomatis berdasarkan `role` (contoh: Staf diarahkan langsung ke halaman input unitnya).

---

## 7. Pemeliharaan & Pengembangan

- **Penambahan Unit Baru:** Cukup tambahkan ke dalam skema Zod di `laporan-polisi-form.tsx`.
- **Update UI:** Gunakan ShadCN components di folder `@/components/ui`.
- **Deployment:** Dioptimalkan untuk Firebase App Hosting.

---
*Dokumentasi ini dibuat untuk memastikan keberlanjutan pengembangan aplikasi Mastermind Report.*