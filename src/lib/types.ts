

export type User = {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  phone?: string;
  role: 'Pimpinan' | 'Kanit' | 'Staf' | 'Lapangan';
  subRole?: 'Kapolres' | 'Wakapolres' | 'Kasat';
  nrp?: string;
  pangkat?: string;
  unit?: 'Pidum' | 'PPA' | 'Eksus' | 'Tipidter' | 'Tipidkor';
  satuan?: string;
  lastLogin?: Date;
  // Admin role is managed directly in Firebase, not assignable from UI
};

export type SectorObject = {
  id: string;
  name: string;
  type: 'Pertambangan' | 'Perkebunan';
  subType: string;
  location: string;
  latitude?: number;
  longitude?: number;
  area: number; // in hectares
  status: 'active' | 'inactive' | 'disputed';
  owner: string;
  lastActivity: string;
  description?: string;
  imageUrl?: string;
  submittedBy: string; // User's email
};

export type CriminalCase = {
  id: string;
  createdAt: Date;
  tanggal_laporan: Date;
  jenis_laporan: 'LP' | 'LAPDU' | 'Lainnya';
  nomor_laporan: string;
  pelapor: {
      nama: string;
      status: 'Saksi' | 'Korban' | 'Saksi Korban' | 'Terlapor' | 'Lainnya';
  };
  terlapor: {
      nama: string;
  };
  perkara: string;
  pasal?: string;
  kronologi: string;
  status_perkara: 'Lidik' | 'Sidik' | 'Henti Lidik' | 'Henti Sidik' | 'HAP 1' | 'HAP 2' | 'P21' | 'Lainnya';
  keterangan_penyidik?: string;
  reportedBy: {
      uid: string;
      name: string;
      nrp: string;
      pangkat: string;
      unit: string;
  };
};
