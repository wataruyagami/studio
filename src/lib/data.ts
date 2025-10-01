import type { SectorObject, CriminalCase, User } from './types';

export const users: User[] = [
  { name: "Admin Satreskrim", email: "admin@polreskukar.id", avatar: "https://picsum.photos/seed/1/100/100", role: 'administrator', nrp: '12345', pangkat: 'Inspektur', unit: 'Tipidkor', satuan: 'Satreskrim Polres Kukar' },
  { name: "User Satreskrim", email: "user@polreskukar.id", avatar: "https://picsum.photos/seed/2/100/100", role: 'user', nrp: '54321', pangkat: 'Bripda', unit: 'Pidum', satuan: 'Satreskrim Polres Kukar' },
  { name: "Pimpinan", email: "pimpinan@polreskukar.id", avatar: "https://picsum.photos/seed/3/100/100", role: 'pimpinan', nrp: '67890', pangkat: 'Kompol', unit: 'Eksus', satuan: 'Satreskrim Polres Kukar' }
];

export const sectorObjects: SectorObject[] = [
  { id: 'PTB-001', name: 'PT. Bara Sejahtera', type: 'Pertambangan', subType: 'Jetty Resmi', location: 'Sanga-Sanga', area: 5000, status: 'active', owner: 'John Doe', lastActivity: '2023-10-15' },
  { id: 'PTB-002', name: 'CV. Emas Hitam', type: 'Pertambangan', subType: 'Pit Tambang NR', location: 'Muara Jawa', area: 2500, status: 'inactive', owner: 'Jane Smith', lastActivity: '2022-05-20' },
  { id: 'PKB-001', name: 'PT. Sawit Makmur', type: 'Perkebunan', subType: 'PKS', location: 'Loa Kulu', area: 10000, status: 'active', owner: 'Robert Brown', lastActivity: '2023-11-01' },
  { id: 'PKB-002', name: 'Koperasi Tani Jaya', type: 'Perkebunan', subType: 'Lahan', location: 'Tenggarong Seberang', area: 3000, status: 'disputed', owner: 'Emily White', lastActivity: '2023-01-30' },
  { id: 'PTB-003', name: 'PT. Kaltim Prima Coal', type: 'Pertambangan', subType: 'Pit Tambang Resmi', location: 'Sanga-Sanga', area: 12000, status: 'active', owner: 'Michael Green', lastActivity: '2023-11-05' },
];

export const criminalCases: CriminalCase[] = [
  {
    id: 'LP-001',
    caseNumber: 'LP/B/01/I/2023/SPKT/POLRES KUKAR',
    date: '2023-01-10',
    reporter: 'Ahmad Subarjo',
    suspect: 'Belum Diketahui',
    chronology: 'Telah terjadi penambangan ilegal di wilayah konsesi PT. Bara Sejahtera...',
    articles: 'Pasal 158 UU Minerba',
    status: 'Lidik',
    unit: 'Unit 2',
    evidencePhotoUrl: 'https://picsum.photos/seed/101/400/300',
  },
  {
    id: 'LP-002',
    caseNumber: 'LP/B/02/II/2023/SPKT/POLRES KUKAR',
    date: '2023-02-20',
    reporter: 'Siti Aminah',
    suspect: 'Joko Susilo',
    chronology: 'Tersangka diduga melakukan perambahan hutan di area perkebunan PT. Sawit Makmur...',
    articles: 'Pasal 82 UU P3H',
    status: 'Sidik',
    unit: 'Unit 3',
  },
  {
    id: 'LP-003',
    caseNumber: 'LP/B/03/III/2023/SPKT/POLRES KUKAR',
    date: '2023-03-05',
    reporter: 'PT. Bara Sejahtera',
    suspect: 'Bambang Irawan',
    chronology: 'Penggelapan hasil tambang...',
    articles: 'Pasal 372 KUHP',
    status: 'P21',
    unit: 'Unit 1',
  },
  {
    id: 'LP-004',
    caseNumber: 'LP/A/01/IV/2023/SATRESKRIM/POLRES KUKAR',
    date: '2023-04-18',
    reporter: 'Laporan Informasi',
    suspect: 'Tidak Cukup Bukti',
    chronology: 'Dugaan pencemaran lingkungan oleh limbah tambang...',
    articles: 'Pasal 98 UU PPLH',
    status: 'Henti Sidik',
    unit: 'Unit 4',
  },
  {
    id: 'LP-005',
    caseNumber: 'LP/B/05/V/2023/SPKT/POLRES KUKAR',
    date: '2023-05-22',
    reporter: 'Warga Desa Loa Kulu',
    suspect: 'CV. Emas Hitam',
    chronology: 'Konflik lahan antara warga dan perusahaan...',
    articles: 'Pasal 162 UU Minerba',
    status: 'Lidik',
    unit: 'Unit 2',
  },
];