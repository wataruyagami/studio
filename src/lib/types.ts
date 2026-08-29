
export type User = {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  phone?: string;
  role: 'Pimpinan' | 'Kanit' | 'Staf' | 'Lapangan' | 'Admin';
  subRole?: 'Kapolres' | 'Wakapolres' | 'Kabag Ops' | 'Kasat';

  nrp?: string;
  pangkat?: string;
  unit?: 'Pidum' | 'PPA' | 'Eksus' | 'Tipidter' | 'Tipidkor';
  satuan?: string;
  lastLogin?: any; // Firestore Timestamp
};

export type SubmittedBy = {
    uid: string;
    name: string;
    nrp: string;
    pangkat: string;
    unit: string;
};

export type SectorObject = {
  id: string;
  name: string;
  type: 'Pertambangan' | 'Perkebunan' | 'Lainnya';
  subType: string;
  location: string;
  latitude?: number;
  longitude?: number;
  area: number; // in hectares
  status: 'active' | 'inactive' | 'disputed';
  legalStatus?: 'Legal' | 'Illegal' | 'Belum diketahui';
  owner: string;
  lastActivity: string;
  description?: string;
  imageUrl?: string;
  createdAt: any; // Firestore Timestamp
  submittedBy: SubmittedBy;
  hasAtensi?: boolean;
  atensiComment?: string;
  atensiUpdatedAt?: any; // Firestore Timestamp
};

export type CriminalCase = {
  id: string;
  createdAt: any; // Firestore Timestamp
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
  unit: 'Pidum' | 'PPA' | 'Eksus' | 'Tipidter' | 'Tipidkor';
  reportedBy: SubmittedBy;
  attentionGivenAt?: any; // Firestore Timestamp
  statusUpdatedAt?: any; // Firestore Timestamp
};
