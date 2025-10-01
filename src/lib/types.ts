export type User = {
  name: string;
  email: string;
  avatar: string;
  role: 'administrator' | 'user' | 'pimpinan' | 'kanit' | 'staf' | 'lapangan';
  nrp?: string;
  pangkat?: string;
  unit?: 'Pidum' | 'PPA' | 'Eksus' | 'Tipidter' | 'Tipidkor';
  satuan?: string;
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
  caseNumber: string;
  date: string;
  reporter: string;
  suspect: string;
  chronology: string;
  articles: string;
  status: 'Lidik' | 'Sidik' | 'Henti Lidik' | 'Henti Sidik' | 'HAP 1' | 'HAP 2' | 'P21' | 'Lainnya';
  evidencePhotoUrl?: string;
  unit: 'Unit 1' | 'Unit 2' | 'Unit 3' | 'Unit 4';
  submittedBy: string; // User's email
};
