import type { SectorObject, CriminalCase, User } from './types';

export const users: User[] = [
  { name: "Admin Satreskrim", email: "admin@polreskukar.id", avatar: "https://picsum.photos/seed/1/100/100", role: 'administrator', nrp: '12345', pangkat: 'Inspektur', unit: 'Tipidkor', satuan: 'Satreskrim Polres Kukar' },
  { name: "User Satreskrim", email: "user@polreskukar.id", avatar: "https://picsum.photos/seed/2/100/100", role: 'user', nrp: '54321', pangkat: 'Bripda', unit: 'Pidum', satuan: 'Satreskrim Polres Kukar' },
  { name: "Pimpinan", email: "pimpinan@polreskukar.id", avatar: "https://picsum.photos/seed/3/100/100", role: 'pimpinan', nrp: '67890', pangkat: 'Kompol', unit: 'Eksus', satuan: 'Satreskrim Polres Kukar' }
];

export const sectorObjects: SectorObject[] = [];

export const criminalCases: CriminalCase[] = [];
