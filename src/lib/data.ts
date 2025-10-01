
import type { SectorObject, CriminalCase, User } from './types';

export const users: User[] = [
  { name: "Admin Satreskrim", email: "admin@polreskukar.id", avatar: "https://picsum.photos/seed/1/100/100", role: 'administrator', nrp: '12345', pangkat: 'Inspektur', unit: 'Tipidkor', satuan: 'Satreskrim Polres Kukar' },
  { name: "User Satreskrim", email: "user@polreskukar.id", avatar: "https://picsum.photos/seed/2/100/100", role: 'user', nrp: '54321', pangkat: 'Bripda', unit: 'Pidum', satuan: 'Satreskrim Polres Kukar' },
  { name: "Pimpinan", email: "pimpinan@polreskukar.id", avatar: "https://picsum.photos/seed/3/100/100", role: 'pimpinan', nrp: '67890', pangkat: 'Kompol', unit: 'Eksus', satuan: 'Satreskrim Polres Kukar' }
];

export const sectorObjects: SectorObject[] = [
    { id: "1", name: "PT. Tambang Jaya", type: 'Pertambangan', subType: 'Jetty Resmi', location: 'Marang Kayu', latitude: -0.21, longitude: 117.2, area: 100, status: 'active', owner: 'Andi', lastActivity: '2023-01-15', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/jetty1/600/400', description: 'Jetty utama untuk pengiriman batubara ekspor.' },
    { id: "2", name: "CV. Batu Bara", type: 'Pertambangan', subType: 'Jetty NR', location: 'Sanga Sanga', latitude: -0.5, longitude: 117.0, area: 50, status: 'active', owner: 'Budi', lastActivity: '2023-02-20', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/jetty2/600/400', description: 'Diduga jetty tanpa izin resmi.' },
    { id: "3", name: "Bengkel Sentosa", type: 'Pertambangan', subType: 'Workshop', location: 'Loa Kulu', latitude: -0.52, longitude: 116.9, area: 5, status: 'active', owner: 'Citra', lastActivity: '2023-03-10', submittedBy: 'admin@polreskukar.id', imageUrl: 'https://picsum.photos/seed/workshop1/600/400', description: 'Workshop perbaikan alat berat tambang.' },
    { id: "4", name: "SPBU Loa Janan", type: 'Pertambangan', subType: 'SPBU', location: 'Loa Janan', latitude: -0.58, longitude: 117.0, area: 2, status: 'active', owner: 'Pemda', lastActivity: '2023-04-05', submittedBy: 'admin@polreskukar.id', imageUrl: 'https://picsum.photos/seed/spbu1/600/400' },
    { id: "5", name: "Tambang Ilegal 1", type: 'Pertambangan', subType: 'Pit Tambang NR', location: 'Muara Kaman', latitude: -0.15, longitude: 116.6, area: 200, status: 'disputed', owner: 'Tidak Diketahui', lastActivity: '2023-05-12', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/pit1/600/400', description: 'Lokasi penambangan tanpa izin yang meresahkan warga.' },
    { id: "6", name: "PT. Kaltim Prima Coal", type: 'Pertambangan', subType: 'Pit Tambang Resmi', location: 'Sanga Sanga', latitude: -0.45, longitude: 117.05, area: 1500, status: 'active', owner: 'PT. KPC', lastActivity: '2023-06-18', submittedBy: 'admin@polreskukar.id', imageUrl: 'https://picsum.photos/seed/pit2/600/400' },
    { id: "7", name: "Stockpile Utama Anggana", type: 'Pertambangan', subType: 'Stockpile Resmi', location: 'Anggana', latitude: -0.4, longitude: 117.3, area: 75, status: 'active', owner: 'PT. ABC', lastActivity: '2023-07-21', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/stockpile1/600/400' },
    { id: "8", name: "Pangkalan Gas Loa Kulu", type: 'Pertambangan', subType: 'Pangkalan', location: 'Loa Kulu', latitude: -0.53, longitude: 116.85, area: 1, status: 'inactive', owner: 'H. Ahmad', lastActivity: '2023-08-30', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/gas1/600/400' },
    { id: "9", name: "Jetty Muara Badak", type: 'Pertambangan', subType: 'Jetty Resmi', location: 'Muara Badak', latitude: -0.1, longitude: 117.4, area: 80, status: 'active', owner: 'PT. XYZ', lastActivity: '2024-01-10', submittedBy: 'admin@polreskukar.id', imageUrl: 'https://picsum.photos/seed/jetty3/600/400' },
    { id: "10", name: "Pit Ilegal Sebulu", type: 'Pertambangan', subType: 'Pit Tambang NR', location: 'Sebulu', latitude: -0.05, longitude: 116.9, area: 150, status: 'disputed', owner: 'Tidak Diketahui', lastActivity: '2024-02-15', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/pit3/600/400' },
    { id: "11", name: "Workshop Samboja", type: 'Pertambangan', subType: 'Workshop', location: 'Samboja', latitude: -1.0, longitude: 116.95, area: 10, status: 'active', owner: 'CV. Maju Jaya', lastActivity: '2024-03-20', submittedBy: 'admin@polreskukar.id', imageUrl: 'https://picsum.photos/seed/workshop2/600/400' },
    { id: "12", name: "Stockpile Muara Jawa", type: 'Pertambangan', subType: 'Stockpile NR', location: 'Muara Jawa', latitude: -0.8, longitude: 117.2, area: 45, status: 'active', owner: 'H. Ilham', lastActivity: '2024-04-25', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/stockpile2/600/400' },
    { id: "13", name: "Sawit Sumbermas", type: 'Perkebunan', subType: 'Lahan', location: 'Kota Bangun', latitude: -0.25, longitude: 116.6, area: 500, status: 'active', owner: 'PT. SS', lastActivity: '2024-05-01', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/sawit1/600/400', description: 'Perkebunan kelapa sawit inti milik perusahaan.' },
    { id: "14", name: "PKS Kenohan", type: 'Perkebunan', subType: 'PKS', location: 'Kenohan', latitude: -0.1, longitude: 116.75, area: 30, status: 'active', owner: 'PT. Kenohan Sawit', lastActivity: '2024-05-10', submittedBy: 'admin@polreskukar.id', imageUrl: 'https://picsum.photos/seed/pks1/600/400', description: 'Pabrik Kelapa Sawit (PKS) dengan kapasitas 60 ton/jam.' },
    { id: "15", name: "Lahan Sengketa Tenggarong", type: 'Perkebunan', subType: 'Lahan', location: 'Tenggarong Seberang', latitude: -0.4, longitude: 116.98, area: 120, status: 'disputed', owner: 'Gugatan Warga', lastActivity: '2024-05-15', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/sengketa1/600/400', description: 'Lahan sawit yang sedang dalam proses sengketa antara perusahaan dan masyarakat adat.' },
    { id: "16", name: "Workshop Alat Berat Sawit", type: 'Perkebunan', subType: 'Workshop', location: 'Muara Kaman', latitude: -0.18, longitude: 116.7, area: 8, status: 'active', owner: 'Koperasi Tani Maju', lastActivity: '2024-06-01', submittedBy: 'admin@polreskukar.id', imageUrl: 'https://picsum.photos/seed/workshop3/600/400' },
    { id: "17", name: "Gudang Pupuk Bersubsidi", type: 'Perkebunan', subType: 'Lainnya', location: 'Loa Kulu', latitude: -0.55, longitude: 116.92, area: 1, status: 'active', owner: 'Dinas Pertanian', lastActivity: '2024-06-05', submittedBy: 'user@polreskukar.id', imageUrl: 'https://picsum.photos/seed/gudang1/600/400', description: 'Gudang penyimpanan dan distribusi pupuk untuk petani.' }
];

export const criminalCases: CriminalCase[] = [
    {
      id: "LP001",
      createdAt: new Date("2024-01-10T10:00:00Z"),
      tanggal_laporan: new Date("2024-01-08T00:00:00Z"),
      jenis_laporan: 'LP',
      nomor_laporan: "LP/B/01/I/2024/SPKT/POLRES KUKAR",
      pelapor: {
          nama: "Siti Aminah",
          status: 'Korban'
      },
      terlapor: {
          nama: "Joko Susilo"
      },
      perkara: "Penambangan Batubara Ilegal",
      pasal: "Pasal 158 UU No. 3 Tahun 2020 tentang Pertambangan Mineral dan Batubara.",
      kronologi: "Pada hari Senin tanggal 8 Januari 2024, sekitar pukul 15.00 WITA, pelapor melihat terlapor melakukan penambangan batubara tanpa izin di lahan milik pelapor di Desa Sumber Sari, Kecamatan Loa Kulu.",
      status_perkara: "Lidik",
      keterangan_penyidik: "Saksi-saksi telah diperiksa, menunggu gelar perkara.",
      reportedBy: {
          uid: 'user-xyz-123',
          name: 'User Satreskrim',
          nrp: '54321',
          pangkat: 'Bripda',
          unit: 'Pidum'
      },
      evidencePhotoUrl: "https://picsum.photos/seed/evidence1/600/400"
    },
    {
        id: "LP002",
        createdAt: new Date("2024-02-22T11:00:00Z"),
        tanggal_laporan: new Date("2024-02-20T00:00:00Z"),
        jenis_laporan: 'LAPDU',
        nomor_laporan: "LP/A/05/II/2024/SPKT/POLRES KUKAR",
        pelapor: {
            nama: "Aipda Budi Santoso",
            status: 'Saksi'
        },
        terlapor: {
            nama: "PT. Sawit Makmur"
        },
        perkara: "Pembakaran Lahan Ilegal",
        pasal: "Pasal 108 UU No. 32 Tahun 2009 tentang Perlindungan dan Pengelolaan Lingkungan Hidup.",
        kronologi: "Tim patroli menemukan adanya kegiatan pembukaan lahan dengan cara membakar di area konsesi PT. Sawit Makmur yang diduga melanggar peraturan perundang-undangan.",
        status_perkara: "Sidik",
        keterangan_penyidik: "Direktur PT. Sawit Makmur telah ditetapkan sebagai tersangka.",
        reportedBy: {
            uid: 'admin-abc-456',
            name: 'Admin Satreskrim',
            nrp: '12345',
            pangkat: 'Inspektur',
            unit: 'Tipidter'
        },
        evidencePhotoUrl: "https://picsum.photos/seed/evidence2/600/400"
      },
      {
        id: "LP003",
        createdAt: new Date("2024-03-15T09:30:00Z"),
        tanggal_laporan: new Date("2024-03-14T00:00:00Z"),
        jenis_laporan: 'LP',
        nomor_laporan: "LP/B/12/III/2024/SPKT/POLRES KUKAR",
        pelapor: {
            nama: "Rahmat Hidayat",
            status: 'Korban'
        },
        terlapor: {
            nama: "Tidak Diketahui"
        },
        perkara: "Pencurian Ternak",
        pasal: "Pasal 363 KUHP tentang Pencurian dengan Pemberatan.",
        kronologi: "Pelapor melaporkan kehilangan 2 ekor sapi di area perkebunan miliknya. Diduga dicuri dan diangkut menggunakan truk pada malam hari.",
        status_perkara: "P21",
        reportedBy: {
            uid: 'user-xyz-123',
            name: 'User Satreskrim',
            nrp: '54321',
            pangkat: 'Bripda',
            unit: 'Pidum'
        }
      },
      {
        id: "LP004",
        createdAt: new Date("2024-04-05T14:00:00Z"),
        tanggal_laporan: new Date("2024-04-04T00:00:00Z"),
        jenis_laporan: 'Lainnya',
        nomor_laporan: "LI/B/25/IV/2024/INTEL/POLRES KUKAR",
        pelapor: {
            nama: "Warga Desa Muara Kaman",
            status: 'Saksi'
        },
        terlapor: {
            nama: "CV. Berkah Alam"
        },
        perkara: "Penggunaan Jetty Non-Resmi",
        pasal: "Pasal 161 UU No. 3 Tahun 2020 tentang Pertambangan Mineral dan Batubara.",
        kronologi: "Adanya laporan dari masyarakat terkait dugaan penggunaan jetty non-resmi (NR) untuk pengangkutan hasil tambang yang menyebabkan kerusakan jalan desa.",
        status_perkara: "Henti Sidik",
        keterangan_penyidik: "Tidak ditemukan cukup bukti untuk melanjutkan perkara ke tahap penuntutan.",
        reportedBy: {
            uid: 'user-xyz-123',
            name: 'User Satreskrim',
            nrp: '54321',
            pangkat: 'Bripda',
            unit: 'Pidum'
        },
        evidencePhotoUrl: "https://picsum.photos/seed/evidence3/600/400"
      }
  ];

    