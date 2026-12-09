import type { DataIUPItem } from '@/components/data-iup/columns';

export interface GeoJsonFeature {
  type: 'Feature';
  id?: string | number;
  properties: Record<string, any> | null;
  geometry: {
    type: string;
    coordinates: any;
  } | null;
}

export interface NormalizedFeatureCollection {
  type: 'FeatureCollection';
  name?: string;
  features: GeoJsonFeature[];
}

export interface FeatureBbox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

/**
 * Validates and normalizes an arbitrary parsed JSON object into a GeoJSON FeatureCollection
 * with deterministic string IDs on every feature.
 */
export function normalizeGeoJsonFeatureCollection(raw: any): NormalizedFeatureCollection {
  if (!raw || typeof raw !== 'object') {
    throw new Error('File bukan objek JSON/GeoJSON yang valid.');
  }

  let rawFeatures: any[] = [];
  if (raw.type === 'FeatureCollection' && Array.isArray(raw.features)) {
    rawFeatures = raw.features;
  } else if (raw.type === 'Feature' && raw.geometry) {
    rawFeatures = [raw];
  } else if (Array.isArray(raw)) {
    rawFeatures = raw;
  } else {
    throw new Error('Struktur GeoJSON harus berupa FeatureCollection atau Feature dengan geometry.');
  }

  const normalizedFeatures: GeoJsonFeature[] = [];
  const usedIds = new Set<string>();

  for (let idx = 0; idx < rawFeatures.length; idx++) {
    const f = rawFeatures[idx];
    if (!f || typeof f !== 'object' || !f.geometry || !f.geometry.type) continue;

    const p = f.properties && typeof f.properties === 'object' ? f.properties : {};
    let candidateId = String(f.id ?? p.objectid ?? p.OBJECTID ?? p.id ?? idx + 1).trim();
    if (!candidateId || candidateId === 'undefined' || candidateId === 'null') {
      candidateId = String(idx + 1);
    }

    // Guarantee uniqueness so table rows and map features map 1:1
    if (usedIds.has(candidateId)) {
      candidateId = `${candidateId}_${idx + 1}`;
    }
    usedIds.add(candidateId);

    normalizedFeatures.push({
      type: 'Feature',
      id: candidateId,
      properties: p,
      geometry: f.geometry,
    });
  }

  if (normalizedFeatures.length === 0) {
    throw new Error('Tidak ditemukan fitur geometri yang valid di dalam file GeoJSON.');
  }

  return {
    type: 'FeatureCollection',
    name: typeof raw.name === 'string' ? raw.name : 'IUP_GeoJSON',
    features: normalizedFeatures,
  };
}

function pickProp(p: Record<string, any>, keys: string[], fallback = '-'): string {
  for (const key of keys) {
    const val = p[key];
    if (val != null && String(val).trim() !== '' && String(val).trim() !== '-') {
      return String(val).trim();
    }
  }
  return fallback;
}

function formatDateValue(dateVal: any): string {
  if (dateVal == null || dateVal === '' || dateVal === '-') return '-';
  return String(dateVal).trim().split(' ')[0].replace(/\//g, '-');
}

export function computeFeatureBbox(feature: any): FeatureBbox {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  function processCoords(coords: any) {
    if (!coords || !Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      const lng = coords[0];
      const lat = coords[1];
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    } else {
      for (const item of coords) {
        processCoords(item);
      }
    }
  }

  if (feature?.geometry?.coordinates) {
    processCoords(feature.geometry.coordinates);
  }

  return { minLng, minLat, maxLng, maxLat };
}

export function computeCollectionBounds(features: any[]): FeatureBbox | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (const f of features) {
    const b = computeFeatureBbox(f);
    if (b.minLng === Infinity) continue;
    if (b.minLng < minLng) minLng = b.minLng;
    if (b.maxLng > maxLng) maxLng = b.maxLng;
    if (b.minLat < minLat) minLat = b.minLat;
    if (b.maxLat > maxLat) maxLat = b.maxLat;
  }

  if (minLng === Infinity || minLat === Infinity) return null;
  return { minLng, minLat, maxLng, maxLat };
}

export function intersectsBbox(
  featBbox: FeatureBbox,
  swLng: number,
  swLat: number,
  neLng: number,
  neLat: number
): boolean {
  return (
    featBbox.maxLng >= swLng &&
    featBbox.minLng <= neLng &&
    featBbox.maxLat >= swLat &&
    featBbox.minLat <= neLat
  );
}

export function extractDataIupItems(geojson: NormalizedFeatureCollection): DataIUPItem[] {
  const features = geojson?.features || [];
  return features.map((f, idx) => {
    const p = f.properties || {};
    const bbox = computeFeatureBbox(f);
    const coordStr =
      p.koordinat || p.KOORDINAT
        ? String(p.koordinat || p.KOORDINAT)
        : bbox.minLng !== Infinity && bbox.minLat !== Infinity
          ? `${((bbox.minLat + bbox.maxLat) / 2).toFixed(5)}, ${((bbox.minLng + bbox.maxLng) / 2).toFixed(5)}`
          : '-';

    const luasVal =
      p.luas_sk != null
        ? String(p.luas_sk)
        : p.LUAS_SK != null
          ? String(p.LUAS_SK)
          : p.luas != null
            ? String(p.luas)
            : p.LUAS != null
              ? String(p.LUAS)
              : '-';

    return {
      id: String(f.id ?? p.objectid ?? p.OBJECTID ?? p.id ?? idx + 1),
      pejabat: pickProp(p, ['pejabat', 'PEJABAT', 'PEMBERI_IZIN']),
      provinsi: pickProp(p, ['nama_prov', 'NAMA_PROV', 'provinsi', 'PROVINSI', 'PROV']),
      kabupaten: pickProp(p, ['nama_kab', 'NAMA_KAB', 'kabupaten', 'KABUPATEN', 'KAB']),
      jenis_izin: pickProp(p, ['jenis_izin', 'JENIS_IZIN', 'IZIN', 'izin']),
      badan_usaha: pickProp(p, ['badan_usah', 'badan_usaha', 'BADAN_USAHA', 'BADAN_USAH']),
      nama_usaha: pickProp(p, ['nama_usaha', 'NAMA_USAHA', 'NAMA_PERUSAHAAN', 'nama_perusahaan', 'PERUSAHAAN', 'nama_iup', 'NAMA_IUP', 'Name', 'name']),
      sk_iup: pickProp(p, ['sk_iup', 'SK_IUP', 'NO_SK', 'NOMOR_SK', 'no_sk']),
      tanggal_berlaku: formatDateValue(p.tgl_berlak ?? p.tanggal_b ?? p.tanggal_berlaku ?? p.TANGGAL_BERLAKU ?? p.TGL_BERLAK),
      tanggal_berakhir: formatDateValue(p.tgl_akhir ?? p.tanggal_e ?? p.tanggal_berakhir ?? p.TANGGAL_BERAKHIR ?? p.TGL_AKHIR),
      kegiatan: pickProp(p, ['kegiatan', 'KEGIATAN', 'tahapan', 'TAHAPAN']),
      luas: luasVal,
      komoditas: pickProp(p, ['komoditas', 'KOMODITAS']),
      lokasi: pickProp(p, ['lokasi', 'LOKASI', 'LOKASI_IZIN', 'kecamatan', 'KECAMATAN']),
      alamat: pickProp(p, ['alamat', 'ALAMAT', 'alamat_p', 'ALAMAT_PERUSAHAAN', 'lokasi', 'LOKASI']),
      koordinat: coordStr,
    };
  });
}


export function getFeatureSymbologyColor(jenisIzin: string, komoditas: string): string {
  const izinUpper = (jenisIzin || '').trim().toUpperCase();
  const komUpper = (komoditas || '').trim().toUpperCase();

  if (izinUpper.includes('OPERASI PRODUKSI') || izinUpper.includes('IUP OP') || izinUpper === 'OP') {
    if (komUpper.includes('BATUBARA')) return '#1e293b';
    if (komUpper.includes('NIKEL')) return '#ea580c';
    if (komUpper.includes('EMAS')) return '#d97706';
    return '#2563eb';
  }

  if (izinUpper.includes('EKSPLORASI')) {
    if (komUpper.includes('BATUBARA')) return '#475569';
    if (komUpper.includes('NIKEL')) return '#b91c1c';
    return '#ef4444';
  }

  if (izinUpper.includes('IPR') || izinUpper.includes('RAKYAT')) return '#f59e0b';
  if (izinUpper.includes('SIPB') || izinUpper.includes('BATUAN')) return '#06b6d4';
  if (izinUpper.includes('PKP2B')) return '#7c3aed';
  if (izinUpper.includes('KK') || izinUpper.includes('KONTRAK KARYA')) return '#d946ef';
  if (izinUpper.includes('IUPK') || izinUpper.includes('KHUSUS')) return '#059669';
  if (izinUpper.includes('IUJP') || izinUpper.includes('JASA')) return '#4338ca';

  const keyStr = izinUpper || 'LAINNYA';
  let hash = 0;
  for (let i = 0; i < keyStr.length; i++) {
    hash = keyStr.charCodeAt(i) + ((hash << 5) - hash);
  }

  const hue = Math.abs(hash) % 360;
  const saturation = 75 + (Math.abs(hash >> 3) % 20);
  const lightness = 42 + (Math.abs(hash >> 5) % 15);

  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}
