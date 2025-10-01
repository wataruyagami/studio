import type { SectorObject, CriminalCase, User } from './types';

export const users: User[] = [
  { name: "Admin Satreskrim", email: "admin@polreskukar.id", avatar: "https://picsum.photos/seed/1/100/100", role: 'administrator', nrp: '12345', pangkat: 'Inspektur', unit: 'Tipidkor', satuan: 'Satreskrim Polres Kukar' },
  { name: "User Satreskrim", email: "user@polreskukar.id", avatar: "https://picsum.photos/seed/2/100/100", role: 'user', nrp: '54321', pangkat: 'Bripda', unit: 'Pidum', satuan: 'Satreskrim Polres Kukar' },
  { name: "Pimpinan", email: "pimpinan@polreskukar.id", avatar: "https://picsum.photos/seed/3/100/100", role: 'pimpinan', nrp: '67890', pangkat: 'Kompol', unit: 'Eksus', satuan: 'Satreskrim Polres Kukar' }
];

export const sectorObjects: SectorObject[] = [
    { id: "1", name: "PT. Tambang Jaya", type: 'Pertambangan', subType: 'Jetty Resmi', location: 'Marang Kayu', area: 100, status: 'active', owner: 'Andi', lastActivity: '2023-01-15' },
    { id: "2", name: "CV. Batu Bara", type: 'Pertambangan', subType: 'Jetty NR', location: 'Sanga Sanga', area: 50, status: 'active', owner: 'Budi', lastActivity: '2023-02-20' },
    { id: "3", name: "Bengkel Sentosa", type: 'Pertambangan', subType: 'Workshop', location: 'Loa Kulu', area: 5, status: 'active', owner: 'Citra', lastActivity: '2023-03-10' },
    { id: "4", name: "SPBU Loa Janan", type: 'Pertambangan', subType: 'SPBU', location: 'Loa Janan', area: 2, status: 'active', owner: 'Pemda', lastActivity: '2023-04-05' },
    { id: "5", name: "Tambang Ilegal 1", type: 'Pertambangan', subType: 'Pit Tambang NR', location: 'Muara Kaman', area: 200, status: 'disputed', owner: 'Tidak Diketahui', lastActivity: '2023-05-12' },
    { id: "6", name: "PT. Kaltim Prima Coal", type: 'Pertambangan', subType: 'Pit Tambang Resmi', location: 'Sanga Sanga', area: 1500, status: 'active', owner: 'PT. KPC', lastActivity: '2023-06-18' },
    { id: "7", name: "Stockpile Utama", type: 'Pertambangan', subType: 'Stockpile Resmi', location: 'Anggana', area: 75, status: 'active', owner: 'PT. ABC', lastActivity: '2023-07-21' },
    { id: "8", name: "Pangkalan Gas Loa Kulu", type: 'Pertambangan', subType: 'Pangkalan', location: 'Loa Kulu', area: 1, status: 'inactive', owner: 'H. Ahmad', lastActivity: '2023-08-30' },
];

export const criminalCases: CriminalCase[] = [];
