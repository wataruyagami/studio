import { parse } from 'csv-parse/sync';
import { promises as fs } from 'fs';
import path from 'path';
import { firestore } from '@/firebase/server';

// Configurations
const NASA_FIRMS_API_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const DAYS = 2; // 2x24 jam (48 jam)
const SATELLITE_SOURCES = [
  'VIIRS_SNPP_NRT',
  'VIIRS_NOAA20_NRT',
  'VIIRS_NOAA21_NRT',
  'MODIS_NRT',
];

const WIUP_STORAGE_URL =
  'https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/WIUP_Indonesia.geojson?alt=media';

const GOOGLE_MAPS_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;

// Bounding box strictly for Kutai Kartanegara & immediate Kaltim border region
export const KUKAR_CORE_BOUNDS = { minLng: 115.50, minLat: -1.25, maxLng: 117.70, maxLat: 1.05 };
export const KUKAR_VICINITY_BOUNDS = { minLng: 115.30, minLat: -1.40, maxLng: 117.85, maxLat: 1.25 };
const BOUNDS = KUKAR_VICINITY_BOUNDS;
const BBOX_STRING = `${BOUNDS.minLng},${BOUNDS.minLat},${BOUNDS.maxLng},${BOUNDS.maxLat}`;

// Maximum age for hotspot documents before being deleted (2x24 jam = 48 hours)
export const MAX_HOTSPOT_AGE_HOURS = 48;
const MAX_HOTSPOT_AGE_MS = MAX_HOTSPOT_AGE_HOURS * 60 * 60 * 1000;

export interface HotspotRawItem {
  id: string;
  latitude: number;
  longitude: number;
  confidence: string;
  satellite: string;
  platform?: string;
  instrument?: string;
  acq_date?: string;
  acq_time?: string;
  frp?: number | null;
  brightness?: number | null;
  daynight?: string;
  location?: string;
  jalan?: string;
  desa?: string;
  kecamatan?: string;
  kabupaten?: string;
  provinsi?: string;
}

export interface ValidatedHotspotDoc {
  id: string;
  cluster_id: string;
  centroid: {
    latitude: number;
    longitude: number;
    radius_meters: number;
  };
  latitude: number;
  longitude: number;
  system_confidence_score: number;
  confidenceScore: number;
  statusLabel: string;
  name: string;
  category: string;
  subType: string;
  acq_date?: string;
  acq_time?: string;
  first_detected?: string;
  last_detected?: string;
  first_detected_wita?: string;
  last_detected_wita?: string;
  time_span_hours?: number;
  total_detections?: number;
  total_satellites?: number;
  max_brightness_kelvin?: number;
  total_frp_mw?: number;
  analysis: {
    system_confidence_score: number;
    status: string;
    total_satellites_detected: number;
    total_detections?: number;
    time_span_hours?: number;
    max_brightness_kelvin: number;
    total_frp_mw: number;
    first_detected_at: string;
    last_detected_at?: string;
    last_updated_at: string;
  };
  source_detections: Array<{
    satellite: string;
    platform?: string;
    instrument?: string;
    resolution: string;
    raw_lat: number;
    raw_lng: number;
    brightness: number;
    frp: number;
    confidence: string;
    acq_date?: string;
    acq_time: string;
    acq_time_iso?: string;
  }>;
  insideIup: boolean;
  iupName?: string;
  iupKomoditas?: string;
  iupTahapan?: string;
  location: string;
  jalan?: string;
  desa?: string;
  kecamatan?: string;
  kabupaten: string;
  provinsi: string;
  isHotspot: boolean;
  createdAt: string;
  expiresAt: string;
  syncedAt: string;
}

// ----------------------------------------------------------------------
// Time & String Formatting Utilities
// ----------------------------------------------------------------------
export function formatTimeToPadded(rawTime?: string): string {
  if (!rawTime) return '00:00';
  const clean = String(rawTime).replace(/[^0-9]/g, '');
  const padded = clean.padStart(4, '0');
  return `${padded.slice(0, 2)}:${padded.slice(2, 4)}`;
}

export function formatNasaIsoString(dateStr?: string, timeStr?: string): string {
  if (!dateStr) return new Date().toISOString();
  const timeFormatted = formatTimeToPadded(timeStr);
  return `${dateStr}T${timeFormatted}:00.000Z`;
}

export function formatTimestampToWITA(isoOrDateStr?: string, timeStr?: string): string {
  if (!isoOrDateStr) return '-';
  let dateObj: Date;
  if (timeStr) {
    dateObj = new Date(formatNasaIsoString(isoOrDateStr, timeStr));
  } else {
    dateObj = new Date(isoOrDateStr);
  }
  if (isNaN(dateObj.getTime())) return isoOrDateStr;

  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Makassar',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(dateObj) + ' WITA'
  );
}

// ----------------------------------------------------------------------
// Geodesic & Spatial Math Helpers
// ----------------------------------------------------------------------
export function getHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function pointInPolygonCoords(point: [number, number], vs: number[][]): boolean {
  const x = point[0],
    y = point[1];
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i][0],
      yi = vs[i][1];
    const xj = vs[j][0],
      yj = vs[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isPointInGeoJsonGeometry(point: [number, number], geometry: any): boolean {
  if (!geometry || !geometry.coordinates) return false;
  const type = geometry.type;

  if (type === 'Polygon') {
    const outerRing = geometry.coordinates[0];
    if (!outerRing || !pointInPolygonCoords(point, outerRing)) return false;
    // Verify point is not in any hole
    for (let h = 1; h < geometry.coordinates.length; h++) {
      if (pointInPolygonCoords(point, geometry.coordinates[h])) return false;
    }
    return true;
  } else if (type === 'MultiPolygon') {
    for (const polygonCoords of geometry.coordinates) {
      const outerRing = polygonCoords[0];
      if (outerRing && pointInPolygonCoords(point, outerRing)) {
        let inHole = false;
        for (let h = 1; h < polygonCoords.length; h++) {
          if (pointInPolygonCoords(point, polygonCoords[h])) {
            inHole = true;
            break;
          }
        }
        if (!inHole) return true;
      }
    }
  }
  return false;
}

// ----------------------------------------------------------------------
// WIUP GeoJSON Features Cache & Point-in-Polygon
// ----------------------------------------------------------------------
let cachedWiupFeatures: Array<{
  geometry: any;
  bbox: { minLng: number; minLat: number; maxLng: number; maxLat: number };
  name: string;
  komoditas: string;
  tahapan: string;
}> | null = null;

let cachedConcessionFeatures: Array<any> | null = null;
let lastConcessionFetch = 0;

async function loadConcessionFeatures() {
  const now = Date.now();
  if (cachedConcessionFeatures && cachedConcessionFeatures.length > 0 && now - lastConcessionFetch < 60 * 60 * 1000) {
    return cachedConcessionFeatures;
  }

  const concessions: Array<any> = [];

  // 1. Load WIUP GeoJSON (Mining Concessions) - prefer local bundled/custom GeoJSON
  try {
    let geojson: any = null;
    try {
      const customRaw = await fs.readFile(
        /*turbopackIgnore: true*/ path.join(process.cwd(), 'public', 'data', 'wiup-custom.geojson'),
        'utf8'
      );
      geojson = JSON.parse(customRaw);
    } catch {
      try {
        const localRaw = await fs.readFile(
          /*turbopackIgnore: true*/ path.join(process.cwd(), 'public', 'data', 'WIUP_Indonesia.geojson'),
          'utf8'
        );
        geojson = JSON.parse(localRaw);
      } catch {
        // Fallback to remote storage URL below
      }
    }

    if (!geojson) {
      const res = await fetch(WIUP_STORAGE_URL, {
        headers: { 'Cache-Control': 'max-age=86400' },
        next: { revalidate: 86400 },
      });
      if (res.ok) {
        geojson = await res.json();
      }
    }

    if (geojson) {
      const features = geojson?.features || [];
      for (const f of features) {
        let minLng = Infinity,
          minLat = Infinity,
          maxLng = -Infinity,
          maxLat = -Infinity;

        const processCoords = (coords: any) => {
          if (!coords || !Array.isArray(coords)) return;
          if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
            const lng = coords[0],
              lat = coords[1];
            if (lng < minLng) minLng = lng;
            if (lng > maxLng) maxLng = lng;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
          } else {
            for (const c of coords) processCoords(c);
          }
        };

        if (f?.geometry?.coordinates) processCoords(f.geometry.coordinates);

        // Keep only concessions intersecting Kutai Kartanegara & vicinity to save memory
        if (
          maxLng < KUKAR_VICINITY_BOUNDS.minLng ||
          minLng > KUKAR_VICINITY_BOUNDS.maxLng ||
          maxLat < KUKAR_VICINITY_BOUNDS.minLat ||
          minLat > KUKAR_VICINITY_BOUNDS.maxLat
        ) {
          continue;
        }

        const props = f?.properties || {};
        const badan = props.badan_usah || props.badan_usaha || props.BADAN_USAHA || '';
        const namaUsaha =
          props.NAMA_PERUSAHAAN ||
          props.nama_perusahaan ||
          props.nama_usaha ||
          props.NAMA_USAHA ||
          props.nama_iup ||
          props.NAMA_IUP;
        const name = namaUsaha
          ? `${badan ? `${badan} ` : ''}${namaUsaha}`.trim()
          : props.KOMODITAS || 'Kawasan IUP Pertambangan';
        const komoditas = props.KOMODITAS || props.komoditas || 'Mineral & Batubara';
        const tahapan = props.TAHAPAN || props.tahapan || props.kegiatan || props.KEGIATAN || 'IUP Aktif';

        concessions.push({
          type: 'IUP',
          geometry: f.geometry,
          bbox: { minLng, minLat, maxLng, maxLat },
          name,
          komoditas,
          tahapan,
        });
      }
    }
  } catch (err: any) {
    console.warn('Could not load WIUP GeoJSON for spatial intersection:', err.message);
  }

  // 2. Load Plantations (HGU) from Firestore
  try {
    const plantSnap = await firestore.collection('plantations').get();
    for (const doc of plantSnap.docs) {
      const p = doc.data();
      const lat = p.latitude ?? p.lat;
      const lng = p.longitude ?? p.lng;
      if (lat != null && lng != null && !isNaN(lat) && !isNaN(lng)) {
        const radiusKm = (p.radius || 2500) / 1000;
        concessions.push({
          type: 'HGU',
          isPointRadius: true,
          latitude: lat,
          longitude: lng,
          radiusKm,
          name: p.title || p.name || 'Perkebunan HGU',
          komoditas: p.commodity || p.komoditas || 'Kelapa Sawit',
          tahapan: p.status || 'HGU Perkebunan Aktif',
          bbox: {
            minLng: lng - 0.03,
            maxLng: lng + 0.03,
            minLat: lat - 0.03,
            maxLat: lat + 0.03,
          },
        });
      }
    }
  } catch (err: any) {
    console.warn('Could not load plantations for concession check:', err.message);
  }

  cachedConcessionFeatures = concessions;
  lastConcessionFetch = now;
  return concessions;
}

function checkConcessionIntersection(lat: number, lng: number, concessionList: Array<any>): {
  insideIup: boolean;
  concessionType?: 'HGU' | 'IUP';
  iupName?: string;
  iupKomoditas?: string;
  iupTahapan?: string;
} {
  if (!concessionList || concessionList.length === 0) return { insideIup: false };
  const pt: [number, number] = [lng, lat];

  for (const item of concessionList) {
    const b = item.bbox;
    if (b && (lng < b.minLng || lng > b.maxLng || lat < b.minLat || lat > b.maxLat)) {
      continue;
    }

    if (item.isPointRadius) {
      const dist = getHaversineDistanceKm(lat, lng, item.latitude, item.longitude);
      if (dist <= (item.radiusKm || 2.5)) {
        return {
          insideIup: true,
          concessionType: 'HGU',
          iupName: item.name,
          iupKomoditas: item.komoditas,
          iupTahapan: item.tahapan,
        };
      }
    } else if (item.geometry) {
      try {
        if (isPointInGeoJsonGeometry(pt, item.geometry)) {
          return {
            insideIup: true,
            concessionType: item.type || 'IUP',
            iupName: item.name,
            iupKomoditas: item.komoditas,
            iupTahapan: item.tahapan,
          };
        }
      } catch {
        // Ignore malformed polygon errors
      }
    }
  }

  return { insideIup: false };
}

// ----------------------------------------------------------------------
// Kukar Subdistrict & Geographic Inference Helper
// ----------------------------------------------------------------------
export function inferKukarSubdistrict(lat: number, lng: number): {
  kecamatan: string;
  desa: string;
  kabupaten: string;
  provinsi: string;
  isKukarCore: boolean;
} {
  // Approximate geographic clusters of 18 subdistricts in Kutai Kartanegara
  if (lat > 0.50 && lng < 116.30) {
    return { kecamatan: 'Tabang', desa: 'Kawasan Tabang', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat > 0.30 && lng < 116.20) {
    return { kecamatan: 'Kembang Janggut', desa: 'Kawasan Kembang Janggut', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat > 0.10 && lng < 116.25) {
    return { kecamatan: 'Kenohan', desa: 'Kawasan Kenohan', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat > 0.15 && lng >= 116.50 && lng <= 117.10) {
    return { kecamatan: 'Muara Kaman', desa: 'Kawasan Muara Kaman', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat > 0.00 && lat <= 0.30 && lng >= 116.00 && lng <= 116.50) {
    return { kecamatan: 'Kota Bangun', desa: 'Kawasan Kota Bangun', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.20 && lat <= 0.05 && lng >= 115.80 && lng <= 116.30) {
    return { kecamatan: 'Muara Wis', desa: 'Kawasan Muara Wis', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.15 && lat <= 0.15 && lng >= 116.70 && lng <= 117.15) {
    return { kecamatan: 'Sebulu', desa: 'Kawasan Sebulu', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.55 && lat <= -0.30 && lng >= 116.85 && lng <= 117.15) {
    return { kecamatan: 'Tenggarong', desa: 'Kawasan Tenggarong', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.45 && lat <= -0.20 && lng >= 117.05 && lng <= 117.25) {
    return { kecamatan: 'Tenggarong Seberang', desa: 'Kawasan Tenggarong Seberang', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.75 && lat <= -0.45 && lng >= 116.70 && lng <= 117.10) {
    return { kecamatan: 'Loa Kulu', desa: 'Kawasan Loa Kulu', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.75 && lat <= -0.50 && lng >= 117.00 && lng <= 117.20) {
    return { kecamatan: 'Loa Janan', desa: 'Kawasan Loa Janan', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.65 && lat <= -0.48 && lng >= 117.20 && lng <= 117.35) {
    return { kecamatan: 'Sanga-Sanga', desa: 'Kawasan Sanga-Sanga', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.90 && lat <= -0.65 && lng >= 117.15 && lng <= 117.40) {
    return { kecamatan: 'Muara Jawa', desa: 'Kawasan Muara Jawa', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat < -0.85 && lng >= 116.90 && lng <= 117.25) {
    return { kecamatan: 'Samboja', desa: 'Kawasan Samboja', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.70 && lat <= -0.35 && lng >= 117.25 && lng <= 117.65) {
    return { kecamatan: 'Anggana', desa: 'Kawasan Anggana', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat >= -0.35 && lat <= 0.00 && lng >= 117.25 && lng <= 117.60) {
    return { kecamatan: 'Muara Badak', desa: 'Kawasan Muara Badak', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  } else if (lat > 0.00 && lat <= 0.30 && lng >= 117.25 && lng <= 117.65) {
    return { kecamatan: 'Marang Kayu', desa: 'Kawasan Marang Kayu', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  }

  const isCore =
    lat >= KUKAR_CORE_BOUNDS.minLat &&
    lat <= KUKAR_CORE_BOUNDS.maxLat &&
    lng >= KUKAR_CORE_BOUNDS.minLng &&
    lng <= KUKAR_CORE_BOUNDS.maxLng;

  if (isCore) {
    return { kecamatan: 'Kutai Kartanegara', desa: '-', kabupaten: 'Kutai Kartanegara', provinsi: 'Kalimantan Timur', isKukarCore: true };
  }

  return { kecamatan: 'Wilayah Sekitar', desa: '-', kabupaten: 'Sekitar Kukar (Kaltim)', provinsi: 'Kalimantan Timur', isKukarCore: false };
}

// ----------------------------------------------------------------------
// Geocoding Helper
// ----------------------------------------------------------------------
async function reverseGeocode(lat: number, lng: number): Promise<{
  formatted_address: string;
  jalan: string;
  desa: string;
  kecamatan: string;
  kabupaten: string;
  provinsi: string;
  isInsideTargetRegion: boolean;
}> {
  // Check bounding box
  const inVicinity =
    lat >= KUKAR_VICINITY_BOUNDS.minLat &&
    lat <= KUKAR_VICINITY_BOUNDS.maxLat &&
    lng >= KUKAR_VICINITY_BOUNDS.minLng &&
    lng <= KUKAR_VICINITY_BOUNDS.maxLng;

  if (!inVicinity) {
    return {
      formatted_address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)} (Luar Wilayah Kukar/Kaltim)`,
      jalan: '-',
      desa: '-',
      kecamatan: '-',
      kabupaten: 'Luar Wilayah',
      provinsi: 'Luar Kalimantan Timur',
      isInsideTargetRegion: false,
    };
  }

  const inferred = inferKukarSubdistrict(lat, lng);
  const defaultRes = {
    formatted_address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
    jalan: '-',
    desa: inferred.desa,
    kecamatan: inferred.kecamatan,
    kabupaten: inferred.kabupaten,
    provinsi: inferred.provinsi,
    isInsideTargetRegion: true,
  };

  if (!GOOGLE_MAPS_API_KEY) return defaultRes;

  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}&language=id`;
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) return defaultRes;
    const data = await res.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const result = data.results[0];
      let jalan = '-',
        desa = '-',
        kecamatan = '-',
        kabupaten = '-',
        provinsi = '-';

      for (const component of result.address_components) {
        const types = component.types;
        if (types.includes('route')) jalan = component.long_name;
        if (
          types.includes('administrative_area_level_4') ||
          types.includes('locality') ||
          types.includes('sublocality_level_1') ||
          types.includes('sublocality')
        ) {
          desa = component.long_name;
        }
        if (types.includes('administrative_area_level_3')) kecamatan = component.long_name;
        if (types.includes('administrative_area_level_2')) kabupaten = component.long_name;
        if (types.includes('administrative_area_level_1')) provinsi = component.long_name;
      }

      // Check if explicitly located in another province
      const isOtherProv =
        provinsi &&
        provinsi !== '-' &&
        !provinsi.toLowerCase().includes('kalimantan timur') &&
        !provinsi.toLowerCase().includes('kaltim');

      if (isOtherProv) {
        return {
          formatted_address: result.formatted_address,
          jalan,
          desa,
          kecamatan,
          kabupaten,
          provinsi,
          isInsideTargetRegion: false,
        };
      }

      return {
        formatted_address: result.formatted_address,
        jalan: jalan !== '-' ? jalan : defaultRes.jalan,
        desa: desa !== '-' ? desa : defaultRes.desa,
        kecamatan: kecamatan !== '-' ? kecamatan : defaultRes.kecamatan,
        kabupaten: kabupaten !== '-' ? kabupaten : defaultRes.kabupaten,
        provinsi: provinsi !== '-' ? provinsi : defaultRes.provinsi,
        isInsideTargetRegion: true,
      };
    }
  } catch (e) {
    console.warn('Reverse geocode error in spatial engine:', e);
  }

  return defaultRes;
}

// ----------------------------------------------------------------------
// NASA FIRMS Fetcher
// ----------------------------------------------------------------------
async function fetchNasaFirmsRecords(): Promise<HotspotRawItem[]> {
  const allRecords: HotspotRawItem[] = [];

  const tasks = SATELLITE_SOURCES.map(async (source) => {
    try {
      const endpoint = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${NASA_FIRMS_API_KEY}/${source}/${BBOX_STRING}/${DAYS}`;
      const response = await fetch(endpoint, { cache: 'no-store' });
      if (!response.ok) return [];

      const csvData = await response.text();
      if (!csvData) return [];

      const records = parse(csvData, {
        columns: true,
        skip_empty_lines: true,
      }) as Array<Record<string, any>>;

      let satName = 'VIIRS';
      let platformName = 'SNPP';
      let instrumentName = 'VIIRS';
      if (source === 'VIIRS_SNPP_NRT') {
        satName = 'VIIRS';
        platformName = 'Suomi NPP';
        instrumentName = 'VIIRS';
      } else if (source === 'VIIRS_NOAA20_NRT') {
        satName = 'VIIRS';
        platformName = 'NOAA-20';
        instrumentName = 'VIIRS';
      } else if (source === 'VIIRS_NOAA21_NRT') {
        satName = 'VIIRS';
        platformName = 'NOAA-21';
        instrumentName = 'VIIRS';
      } else if (source === 'MODIS_NRT') {
        satName = 'MODIS';
        platformName = 'Terra/Aqua';
        instrumentName = 'MODIS';
      }

      const items: HotspotRawItem[] = [];
      for (const record of records) {
        const lat = parseFloat(record.latitude);
        const lng = parseFloat(record.longitude);
        if (isNaN(lat) || isNaN(lng)) continue;
        if (
          lng < BOUNDS.minLng ||
          lng > BOUNDS.maxLng ||
          lat < BOUNDS.minLat ||
          lat > BOUNDS.maxLat
        )
          continue;

        const brightnessVal =
          record.brightness || record.bright_ti4 || record.bright_t31;
        const timeFormatted = formatTimeToPadded(record.acq_time);

        items.push({
          id: `${lat}_${lng}_${record.acq_date}_${timeFormatted.replace(':', '')}`.replace(/[\.\-]/g, '_'),
          latitude: lat,
          longitude: lng,
          confidence: record.confidence || 'n',
          satellite: satName,
          platform: platformName,
          instrument: instrumentName,
          acq_date: record.acq_date,
          acq_time: record.acq_time,
          frp: record.frp ? parseFloat(record.frp) : null,
          brightness: brightnessVal ? parseFloat(brightnessVal) : null,
          daynight: record.daynight,
        });
      }
      return items;
    } catch (err: any) {
      console.warn(`Gagal mengambil data NASA ${source}:`, err.message);
      return [];
    }
  });

  const results = await Promise.allSettled(tasks);
  results.forEach((res) => {
    if (res.status === 'fulfilled' && Array.isArray(res.value)) {
      allRecords.push(...res.value);
    }
  });

  return allRecords;
}

// ----------------------------------------------------------------------
// Spatial Clustering & Unified Scoring Engine
// ----------------------------------------------------------------------
function isWithinTimeWindow(p1: HotspotRawItem, p2: HotspotRawItem, maxHours = 12.0): boolean {
  if (!p1.acq_date || !p2.acq_date) return true;
  try {
    const t1 = new Date(formatNasaIsoString(p1.acq_date, p1.acq_time)).getTime();
    const t2 = new Date(formatNasaIsoString(p2.acq_date, p2.acq_time)).getTime();
    if (isNaN(t1) || isNaN(t2)) return true;

    const diffHours = Math.abs(t1 - t2) / (1000 * 60 * 60);
    return diffHours <= maxHours;
  } catch {
    return true;
  }
}

function processAndValidateHotspots(rawItems: HotspotRawItem[], radiusKm = 1.2) {
  // 1. Strict Curation Pre-Filter:
  // - Mengeliminasi pantulan panas matahari / aspal / noise atmosfer (Brightness < 315.0 K)
  // - Mengeliminasi anomali berkeyakinan rendah (Low Confidence) tanpa intensitas FRP memadai (< 2.0 MW)
  const validRawItems = rawItems.filter((item) => {
    if (item.brightness != null && !isNaN(item.brightness)) {
      if (item.brightness < 315.0) return false;
    }
    const conf = String(item.confidence || '').toLowerCase();
    const isLowConf =
      conf === 'l' ||
      conf === 'low' ||
      (parseInt(conf, 10) < 40 && !isNaN(parseInt(conf, 10)));
    const hasLowFrp = item.frp != null && item.frp < 2.0;
    if (isLowConf && hasLowFrp) {
      return false; // Gugurkan noise / pantulan semu
    }
    return true;
  });

  const clusters: Array<{
    id: string;
    latitude: number;
    longitude: number;
    sources: Set<string>;
    platforms: Set<string>;
    location: string;
    jalan?: string;
    desa?: string;
    kecamatan?: string;
    kabupaten?: string;
    provinsi?: string;
    acq_date?: string;
    acq_time?: string;
    satellite?: string;
    instrument?: string;
    frp?: number | null;
    brightness?: number | null;
    daynight?: string;
    mergedPoints: HotspotRawItem[];
  }> = [];

  // 2. Spatial & Temporal Clustering (Radius <= 1.2km & Jendela Waktu <= 12 Jam)
  for (const item of validRawItems) {
    let matchedCluster = null;

    for (const c of clusters) {
      const dist = getHaversineDistanceKm(c.latitude, c.longitude, item.latitude, item.longitude);
      const timeMatch = isWithinTimeWindow(c.mergedPoints[0], item, 12.0);

      if (dist <= radiusKm && timeMatch) {
        matchedCluster = c;
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.mergedPoints.push(item);
      if (item.satellite) matchedCluster.sources.add(item.satellite);
      if (item.platform) matchedCluster.platforms.add(item.platform);

      if (
        item.location &&
        !item.location.startsWith('Lat:') &&
        matchedCluster.location.startsWith('Lat:')
      ) {
        matchedCluster.location = item.location;
      }
      if (item.desa && !matchedCluster.desa) matchedCluster.desa = item.desa;
      if (item.kecamatan && !matchedCluster.kecamatan) matchedCluster.kecamatan = item.kecamatan;

      if (item.frp != null && (matchedCluster.frp == null || item.frp > matchedCluster.frp)) {
        matchedCluster.frp = item.frp;
      }
      if (
        item.brightness != null &&
        (matchedCluster.brightness == null || item.brightness > matchedCluster.brightness)
      ) {
        matchedCluster.brightness = item.brightness;
      }
    } else {
      const initialSources = new Set<string>();
      if (item.satellite) initialSources.add(item.satellite);
      const initialPlatforms = new Set<string>();
      if (item.platform) initialPlatforms.add(item.platform);

      clusters.push({
        id: item.id,
        latitude: item.latitude,
        longitude: item.longitude,
        sources: initialSources,
        platforms: initialPlatforms,
        location:
          item.location ||
          `Lat: ${item.latitude.toFixed(4)}, Lng: ${item.longitude.toFixed(4)}`,
        jalan: item.jalan || '-',
        desa: item.desa,
        kecamatan: item.kecamatan,
        kabupaten: item.kabupaten || 'Kutai Kartanegara',
        provinsi: item.provinsi || 'Kalimantan Timur',
        acq_date: item.acq_date,
        acq_time: item.acq_time,
        satellite: item.satellite,
        instrument: item.instrument,
        frp: item.frp,
        brightness: item.brightness,
        daynight: item.daynight,
        mergedPoints: [item],
      });
    }
  }

  // 3. Weighted Centroid & Reinforced Multi-Source Scoring
  return clusters
    .map((c) => {
      // Sort mergedPoints chronologically
      c.mergedPoints.sort((a, b) => {
        const tA = formatNasaIsoString(a.acq_date, a.acq_time);
        const tB = formatNasaIsoString(b.acq_date, b.acq_time);
        return tA.localeCompare(tB);
      });

      const firstPoint = c.mergedPoints[0];
      const lastPoint = c.mergedPoints[c.mergedPoints.length - 1];

      const firstDetectedIso = formatNasaIsoString(firstPoint.acq_date, firstPoint.acq_time);
      const lastDetectedIso = formatNasaIsoString(lastPoint.acq_date, lastPoint.acq_time);

      const timeSpanMs = Math.max(
        0,
        new Date(lastDetectedIso).getTime() - new Date(firstDetectedIso).getTime()
      );
      const timeSpanHours = Number((timeSpanMs / (1000 * 60 * 60)).toFixed(2));

      const uniquePlatforms = Array.from(c.platforms);
      const uniqueSources = Array.from(c.sources);
      const uniquePlatformCount = Math.max(uniquePlatforms.length, uniqueSources.length);

      const uniquePasses = new Set(
        c.mergedPoints.map(
          (p) => `${p.satellite}@${formatTimeToPadded(p.acq_time)}`
        )
      );
      const uniquePassesCount = uniquePasses.size;
      const totalDetections = c.mergedPoints.length;

      let sumLatWeight = 0;
      let sumLngWeight = 0;
      let sumWeight = 0;

      let maxFrp = 0;
      let maxBrightness = 0;
      let bestRes = 2000;

      const sourceDetections = c.mergedPoints.map((p) => {
        let res = 2000;
        let resStr = '2000m';
        const satLower = (p.satellite || '').toLowerCase();
        if (satLower.includes('viirs')) {
          res = 375;
          resStr = '375m';
        } else if (satLower.includes('modis')) {
          res = 1000;
          resStr = '1000m';
        }

        if (res < bestRes) bestRes = res;

        const w =
          p.frp && p.frp > 0
            ? p.frp
            : p.brightness && p.brightness > 0
            ? p.brightness
            : 1;
        sumLatWeight += p.latitude * w;
        sumLngWeight += p.longitude * w;
        sumWeight += w;

        if (p.frp && p.frp > maxFrp) maxFrp = p.frp;
        if (p.brightness && p.brightness > maxBrightness) maxBrightness = p.brightness;

        const paddedTime = formatTimeToPadded(p.acq_time);

        return {
          satellite: p.satellite || 'VIIRS',
          platform: p.platform || p.satellite || 'VIIRS',
          instrument: p.instrument || (satLower.includes('viirs') ? 'VIIRS' : 'MODIS'),
          resolution: resStr,
          raw_lat: p.latitude,
          raw_lng: p.longitude,
          brightness: p.brightness || 0,
          frp: p.frp || 0,
          confidence: p.confidence || 'nominal',
          acq_date: p.acq_date,
          acq_time: `${p.acq_date} ${paddedTime} UTC`,
          acq_time_iso: formatNasaIsoString(p.acq_date, p.acq_time),
        };
      });

      const centroidLat = sumWeight > 0 ? sumLatWeight / sumWeight : c.latitude;
      const centroidLng = sumWeight > 0 ? sumLngWeight / sumWeight : c.longitude;

      // Dynamic radius
      let maxDistMeters = 0;
      for (const p of c.mergedPoints) {
        const distM =
          getHaversineDistanceKm(centroidLat, centroidLng, p.latitude, p.longitude) * 1000;
        if (distM > maxDistMeters) maxDistMeters = distM;
      }
      const R_min = 350;
      const R_final = Math.max(R_min, maxDistMeters + bestRes / 2);

      // Scoring Calculation
      let S_max_base = 25;
      if (bestRes === 375) S_max_base = 40;
      else if (bestRes === 1000) S_max_base = 30;

      let C_native = 0.75;
      const confidences = c.mergedPoints.map((p) =>
        String(p.confidence || '').toLowerCase()
      );
      if (
        confidences.some(
          (x) => x === 'h' || x === 'high' || x === 'tinggi' || parseInt(x, 10) >= 80
        )
      ) {
        C_native = 1.0;
      } else if (
        confidences.some(
          (x) => x === 'n' || x === 'nominal' || parseInt(x, 10) >= 50
        )
      ) {
        C_native = 0.85;
      } else {
        C_native = 0.5;
      }

      // Multi-Platform & Multi-Pass Overlap Bonus
      let B_overlap = 0;
      if (uniquePlatformCount >= 3 || uniquePassesCount >= 3) {
        B_overlap = 35;
      } else if (uniquePlatformCount >= 2 || uniquePassesCount >= 2) {
        B_overlap = 25;
      } else if (totalDetections >= 3) {
        B_overlap = 15;
      }

      // Detection Density Bonus
      let B_density = 0;
      if (totalDetections >= 10) B_density = 15;
      else if (totalDetections >= 5) B_density = 10;
      else if (totalDetections >= 2) B_density = 5;

      // Thermal Radiance & FRP Bonus
      let B_radiance = 0;
      if (maxBrightness >= 350 || maxFrp >= 50) B_radiance = 20;
      else if (maxBrightness >= 330 || maxFrp >= 20) B_radiance = 12;
      else if (maxBrightness >= 315 || maxFrp >= 5) B_radiance = 6;

      // Temporal Persistence Bonus
      let B_persistence = 0;
      if (timeSpanHours >= 2.0) {
        B_persistence = 15;
      } else if (timeSpanHours >= 0.5) {
        B_persistence = 10;
      }

      let confidenceScore = Math.min(
        100,
        Math.round(
          S_max_base * C_native + B_overlap + B_density + B_radiance + B_persistence
        )
      );

      // High-confidence verification rules
      if (uniquePassesCount >= 2 && maxBrightness >= 335 && totalDetections >= 4 && C_native >= 0.85) {
        confidenceScore = Math.max(confidenceScore, 95);
      }
      if (
        (uniquePlatformCount >= 2 || uniquePassesCount >= 3) &&
        totalDetections >= 6 &&
        maxBrightness >= 340
      ) {
        confidenceScore = 100;
      }

      if (confidenceScore < 0) confidenceScore = 0;

      let statusLabel = 'Unverified / Low Confidence';
      if (confidenceScore >= 90) statusLabel = 'HIGH / VERIFIED HOTSPOT';
      else if (confidenceScore >= 50) statusLabel = 'MODERATE CONFIDENCE';

      const platformsSummary =
        uniquePlatforms.length > 0 ? uniquePlatforms.join(', ') : c.satellite || 'NASA';

      return {
        id: c.id,
        cluster_id: `cluster_kaltim_${firstPoint.acq_date?.replace(/-/g, '')}_${centroidLng.toFixed(3)}_${centroidLat.toFixed(3)}`,
        centroid: {
          latitude: centroidLat,
          longitude: centroidLng,
          radius_meters: R_final,
        },
        latitude: centroidLat,
        longitude: centroidLng,
        system_confidence_score: confidenceScore,
        confidenceScore,
        statusLabel,
        name: `Titik Api Terverifikasi (${totalDetections} Deteksi • ${platformsSummary})`,
        category: 'Hotspot',
        subType: `${statusLabel} - Skor: ${confidenceScore}%`,
        acq_date: firstPoint.acq_date,
        acq_time: formatTimeToPadded(firstPoint.acq_time),
        first_detected: firstDetectedIso,
        last_detected: lastDetectedIso,
        first_detected_wita: formatTimestampToWITA(firstPoint.acq_date, firstPoint.acq_time),
        last_detected_wita: formatTimestampToWITA(lastPoint.acq_date, lastPoint.acq_time),
        time_span_hours: timeSpanHours,
        total_detections: totalDetections,
        total_satellites: uniquePlatformCount,
        max_brightness_kelvin: maxBrightness,
        total_frp_mw: maxFrp,
        analysis: {
          system_confidence_score: confidenceScore,
          status: statusLabel,
          total_satellites_detected: uniquePlatformCount,
          total_detections: totalDetections,
          time_span_hours: timeSpanHours,
          max_brightness_kelvin: maxBrightness,
          total_frp_mw: maxFrp,
          first_detected_at: firstDetectedIso,
          last_detected_at: lastDetectedIso,
          last_updated_at: new Date().toISOString(),
        },
        source_detections: sourceDetections,
        location: c.location,
        jalan: c.jalan || '-',
        desa: c.desa || '-',
        kecamatan: c.kecamatan || '-',
        kabupaten: c.kabupaten || 'Kutai Kartanegara',
        provinsi: c.provinsi || 'Kalimantan Timur',
        isHotspot: true,
      };
    })
    // 4. Strict Post-Scoring Curation & Regional Scope:
    // Hanya data terkurasi & lolos perhitungan teliti (Score >= 50%) dan berada di wilayah Kukar & Kaltim
    .filter((h) => {
      if (h.confidenceScore < 50) return false;
      const prov = (h.provinsi || '').toLowerCase();
      if (
        prov &&
        prov !== '-' &&
        !prov.includes('kalimantan timur') &&
        !prov.includes('kaltim')
      ) {
        return false;
      }
      const lat = h.latitude;
      const lng = h.longitude;
      if (
        lat < KUKAR_VICINITY_BOUNDS.minLat ||
        lat > KUKAR_VICINITY_BOUNDS.maxLat ||
        lng < KUKAR_VICINITY_BOUNDS.minLng ||
        lng > KUKAR_VICINITY_BOUNDS.maxLng
      ) {
        return false;
      }
      return true;
    });
}

let cachedLocalSyncResult: {
  lastSync: string;
  hotspots: ValidatedHotspotDoc[];
} | null = null;

// ----------------------------------------------------------------------
// Main 12-Hour Sync Execution
// ----------------------------------------------------------------------
export async function syncValidatedHotspots(force = false): Promise<{
  updated: boolean;
  count: number;
  deletedCount: number;
  lastSync: string;
  hotspots: ValidatedHotspotDoc[];
}> {
  const collectionRef = firestore.collection('validated_hotspots');
  const now = new Date();
  const maxAgeDate = new Date(now.getTime() - MAX_HOTSPOT_AGE_MS);

  if (!force && cachedLocalSyncResult) {
    const lastSyncMs = new Date(cachedLocalSyncResult.lastSync).getTime();
    if (!isNaN(lastSyncMs) && now.getTime() - lastSyncMs < 30 * 60 * 1000) {
      return {
        updated: false,
        count: cachedLocalSyncResult.hotspots.length,
        deletedCount: 0,
        lastSync: cachedLocalSyncResult.lastSync,
        hotspots: cachedLocalSyncResult.hotspots,
      };
    }
  }

  // 1. Check if an update is needed
  if (!force) {
    try {
      const metaDoc = await firestore.collection('system_meta').doc('hotspot_sync').get();
      if (metaDoc.exists) {
        const meta = metaDoc.data();
        if (meta?.lastSyncAt) {
          const lastSyncDate = new Date(meta.lastSyncAt);
          if (now.getTime() - lastSyncDate.getTime() < 30 * 60 * 1000) {
            const snapshot = await collectionRef.get();
            if (!snapshot.empty) {
              const currentDocs = snapshot.docs
                .map((d) => d.data() as ValidatedHotspotDoc)
                .filter((d) => {
                  const created = d.createdAt ? new Date(d.createdAt) : null;
                  return created ? created >= maxAgeDate : true;
                });

              if (currentDocs.length > 0) {
                return {
                  updated: false,
                  count: currentDocs.length,
                  deletedCount: 0,
                  lastSync: meta.lastSyncAt,
                  hotspots: currentDocs,
                };
              }
            }
          }
        }
      }
    } catch (checkErr) {
      console.warn('Could not read hotspot_sync meta:', checkErr);
    }
  }

  console.log('🔄 Memulai Hotspot Sync Pipeline (Auto-Clean 2x24 Jam)...');

  // 2. Fetch fresh satellite records from NASA FIRMS
  const rawRecords = await fetchNasaFirmsRecords();
  console.log(`📡 Berhasil menarik ${rawRecords.length} titik panas mentah dari NASA FIRMS.`);

  // 3. Run Spatial Clustering & Unified Scoring
  const validatedHotspots = processAndValidateHotspots(rawRecords, 1.2);
  validatedHotspots.sort(
    (a, b) => b.analysis.system_confidence_score - a.analysis.system_confidence_score
  );
  const topHotspots = validatedHotspots.slice(0, 60);

  // 4. Point-in-Polygon & Spatial Concession Check (HGU Perkebunan & IUP Pertambangan)
  const concessionList = await loadConcessionFeatures();
  for (const hotspot of topHotspots) {
    const concessionResult = checkConcessionIntersection(
      hotspot.centroid.latitude,
      hotspot.centroid.longitude,
      concessionList
    );
    if (concessionResult.insideIup) {
      const concType = concessionResult.concessionType === 'HGU' ? 'HGU PERKEBUNAN' : 'IUP PERTAMBANGAN';
      (hotspot as any).insideIup = true;
      (hotspot as any).concessionType = concessionResult.concessionType;
      (hotspot as any).iupName = concessionResult.iupName;
      (hotspot as any).iupKomoditas = concessionResult.iupKomoditas;
      (hotspot as any).iupTahapan = concessionResult.iupTahapan;
      (hotspot as any).name = `🔥 PERINGATAN KONSESI: ${concessionResult.iupName}`;
      (hotspot as any).subType = `PERINGATAN: TERDETEKSI DI KAWASAN ${concType} (${concessionResult.iupName}) - ${hotspot.analysis.status}`;
    } else {
      (hotspot as any).insideIup = false;
    }
  }

  // 5. Reverse Geocode top hotspots in chunks of 5
  for (let i = 0; i < topHotspots.length; i += 5) {
    const chunk = topHotspots.slice(i, i + 5);
    await Promise.all(
      chunk.map(async (hotspot: any) => {
        if (!hotspot.location || hotspot.location.startsWith('Lat:')) {
          const loc = await reverseGeocode(
            hotspot.centroid.latitude,
            hotspot.centroid.longitude
          );
          hotspot.location = loc.formatted_address;
          hotspot.jalan = loc.jalan;
          hotspot.desa = loc.desa;
          hotspot.kecamatan = loc.kecamatan;
          hotspot.kabupaten = loc.kabupaten;
          hotspot.provinsi = loc.provinsi;
        }
      })
    );
  }

  // Filter out any topHotspots that geocoded outside Kalimantan Timur / Kukar vicinity
  const validRegionalHotspots = topHotspots.filter((h: any) => {
    const prov = (h.provinsi || '').toLowerCase();
    if (
      prov &&
      prov !== '-' &&
      !prov.includes('kalimantan timur') &&
      !prov.includes('kaltim')
    ) {
      return false;
    }
    const lat = h.centroid?.latitude ?? h.latitude;
    const lng = h.centroid?.longitude ?? h.longitude;
    if (
      lat < KUKAR_VICINITY_BOUNDS.minLat ||
      lat > KUKAR_VICINITY_BOUNDS.maxLat ||
      lng < KUKAR_VICINITY_BOUNDS.minLng ||
      lng > KUKAR_VICINITY_BOUNDS.maxLng
    ) {
      return false;
    }
    return true;
  });

  const createdAtIso = now.toISOString();
  const expiresAtIso = new Date(now.getTime() + MAX_HOTSPOT_AGE_MS).toISOString();
  const minAllowedDate = new Date('2026-08-27T00:00:00.000Z');

  const finalHotspotDocs: ValidatedHotspotDoc[] = validRegionalHotspots.map((h) => {
    const score = h.analysis?.system_confidence_score ?? h.confidenceScore ?? 0;
    return {
      ...h,
      id: h.id,
      system_confidence_score: score,
      confidenceScore: score,
      statusLabel: h.statusLabel,
      subType: (h as any).insideIup
        ? `PERINGATAN: TERDETEKSI DI KAWASAN IUP (${(h as any).iupName}) - ${h.statusLabel}`
        : `${h.statusLabel} - Skor: ${score}%`,
      createdAt: createdAtIso,
      expiresAt: expiresAtIso,
      syncedAt: createdAtIso,
      analysis: {
        ...h.analysis,
        system_confidence_score: score,
        status: h.statusLabel,
        last_updated_at: createdAtIso,
      },
    } as unknown as ValidatedHotspotDoc;
  });

  // 6. Firestore Batch Sync (skipped gracefully in local mode without Admin credentials)
  let deletedCount = 0;
  try {
    const existingDocsSnapshot = await collectionRef.get();
    const existingDocs = existingDocsSnapshot.docs;

    let batch = firestore.batch();
    let opCount = 0;

    const commitBatchIfNeeded = async () => {
      if (opCount >= 400) {
        await batch.commit();
        batch = firestore.batch();
        opCount = 0;
      }
    };

    for (const doc of existingDocs) {
      const data = doc.data();
      let isStale = false;
      let isOutOfRegion = false;

      const prov = (data.provinsi || '').toLowerCase();
      if (
        prov &&
        prov !== '-' &&
        !prov.includes('kalimantan timur') &&
        !prov.includes('kaltim')
      ) {
        isOutOfRegion = true;
      }

      const lat = data.latitude ?? data.centroid?.latitude;
      const lng = data.longitude ?? data.centroid?.longitude;
      if (lat != null && lng != null) {
        if (
          lat < KUKAR_VICINITY_BOUNDS.minLat ||
          lat > KUKAR_VICINITY_BOUNDS.maxLat ||
          lng < KUKAR_VICINITY_BOUNDS.minLng ||
          lng > KUKAR_VICINITY_BOUNDS.maxLng
        ) {
          isOutOfRegion = true;
        }
      }

      if (data.acq_date) {
        const acqDate = new Date(`${data.acq_date}T00:00:00.000Z`);
        if (!isNaN(acqDate.getTime()) && acqDate < minAllowedDate) isStale = true;
      }
      if (!isStale && data.createdAt) {
        const docDate = typeof data.createdAt.toDate === 'function' ? data.createdAt.toDate() : new Date(data.createdAt);
        if (docDate < maxAgeDate || docDate < minAllowedDate) isStale = true;
      } else if (!isStale && data.expiresAt) {
        const expDate = typeof data.expiresAt.toDate === 'function' ? data.expiresAt.toDate() : new Date(data.expiresAt);
        if (expDate <= now) isStale = true;
      }

      if (isStale || isOutOfRegion) {
        batch.delete(doc.ref);
        opCount++;
        deletedCount++;
        await commitBatchIfNeeded();
      }
    }

    for (const docPayload of finalHotspotDocs) {
      const docRef = collectionRef.doc(docPayload.id);
      batch.set(docRef, docPayload, { merge: true });
      opCount++;
      await commitBatchIfNeeded();
    }

    const metaRef = firestore.collection('system_meta').doc('hotspot_sync');
    batch.set(
      metaRef,
      {
        lastSyncAt: createdAtIso,
        totalHotspots: finalHotspotDocs.length,
        insideIupCount: finalHotspotDocs.filter((x) => (x as any).insideIup).length,
        purgedCount: deletedCount,
        cycleHours: MAX_HOTSPOT_AGE_HOURS,
      },
      { merge: true }
    );
    opCount++;
    await batch.commit();
  } catch (adminErr: any) {
    console.warn('[Hotspot Sync] Mode lokal tanpa Firebase Admin credentials, melewati write Firestore server:', adminErr?.message);
  }

  cachedLocalSyncResult = {
    lastSync: createdAtIso,
    hotspots: finalHotspotDocs,
  };

  console.log(
    `✅ 12-Hour Hotspot Sync selesai: ${finalHotspotDocs.length} titik aktif tervalidasi (${deletedCount} titik lama dibersihkan).`
  );

  return {
    updated: true,
    count: finalHotspotDocs.length,
    deletedCount,
    lastSync: createdAtIso,
    hotspots: finalHotspotDocs,
  };
}
