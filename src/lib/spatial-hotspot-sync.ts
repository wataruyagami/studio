import { parse } from 'csv-parse/sync';
import { firestore } from '@/firebase/server';

// Configurations
const NASA_FIRMS_API_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const DAYS = 1; // 24 hours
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

// Bounding box for Kalimantan Timur & surrounding region
const BOUNDS = { minLng: 113.8, minLat: -2.5, maxLng: 119.5, maxLat: 2.5 };
const BBOX_STRING = `${BOUNDS.minLng},${BOUNDS.minLat},${BOUNDS.maxLng},${BOUNDS.maxLat}`;

// Maximum age for hotspot documents before being deleted (12 hours)
export const MAX_HOTSPOT_AGE_HOURS = 12;
const MAX_HOTSPOT_AGE_MS = MAX_HOTSPOT_AGE_HOURS * 60 * 60 * 1000;

export interface HotspotRawItem {
  id: string;
  latitude: number;
  longitude: number;
  confidence: string;
  satellite: string;
  instrument?: string;
  acq_date?: string;
  acq_time?: string;
  frp?: number | null;
  brightness?: number | null;
  daynight?: string;
  location?: string;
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
  analysis: {
    system_confidence_score: number;
    status: string;
    total_satellites_detected: number;
    max_brightness_kelvin: number;
    total_frp_mw: number;
    first_detected_at: string;
    last_updated_at: string;
  };
  source_detections: Array<{
    satellite: string;
    resolution: string;
    raw_lat: number;
    raw_lng: number;
    brightness: number;
    frp: number;
    confidence: string;
    acq_time: string;
  }>;
  insideIup: boolean;
  iupName?: string;
  iupKomoditas?: string;
  iupTahapan?: string;
  name: string;
  subType: string;
  location: string;
  jalan?: string;
  desa?: string;
  kecamatan?: string;
  kabupaten: string;
  provinsi: string;
  isHotspot: boolean;
  category: string;
  confidenceScore: number;
  statusLabel: string;
  createdAt: string;
  expiresAt: string;
  syncedAt: string;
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

async function loadWiupFeatures() {
  if (cachedWiupFeatures && cachedWiupFeatures.length > 0) {
    return cachedWiupFeatures;
  }

  try {
    const res = await fetch(WIUP_STORAGE_URL, {
      headers: { 'Cache-Control': 'max-age=86400' },
      next: { revalidate: 86400 },
    });
    if (!res.ok) throw new Error(`WIUP fetch failed: ${res.status}`);
    const geojson = await res.json();
    const features = geojson?.features || [];

    cachedWiupFeatures = [];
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

      const props = f?.properties || {};
      const name =
        props.NAMA_PERUSAHAAN ||
        props.nama_perusahaan ||
        props.KOMODITAS ||
        props.nama_iup ||
        props.NAMA_IUP ||
        'Kawasan IUP';
      const komoditas = props.KOMODITAS || props.komoditas || '-';
      const tahapan = props.TAHAPAN || props.tahapan || '-';

      cachedWiupFeatures.push({
        geometry: f.geometry,
        bbox: { minLng, minLat, maxLng, maxLat },
        name,
        komoditas,
        tahapan,
      });
    }
  } catch (err: any) {
    console.warn('Could not load WIUP GeoJSON for spatial intersection:', err.message);
    cachedWiupFeatures = [];
  }
  return cachedWiupFeatures || [];
}

function checkIupIntersection(lat: number, lng: number, wiupList: Array<any>): {
  insideIup: boolean;
  iupName?: string;
  iupKomoditas?: string;
  iupTahapan?: string;
} {
  if (!wiupList || wiupList.length === 0) return { insideIup: false };
  const pt: [number, number] = [lng, lat];

  for (const item of wiupList) {
    const b = item.bbox;
    // Bounding Box Pre-filter
    if (lng < b.minLng || lng > b.maxLng || lat < b.minLat || lat > b.maxLat) {
      continue;
    }

    try {
      if (isPointInGeoJsonGeometry(pt, item.geometry)) {
        return {
          insideIup: true,
          iupName: item.name,
          iupKomoditas: item.komoditas,
          iupTahapan: item.tahapan,
        };
      }
    } catch {
      // Ignore malformed polygon errors
    }
  }

  return { insideIup: false };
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
}> {
  const defaultRes = {
    formatted_address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
    jalan: '-',
    desa: '-',
    kecamatan: '-',
    kabupaten: 'Kutai Kartanegara',
    provinsi: 'Kalimantan Timur',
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

      return {
        formatted_address: result.formatted_address,
        jalan,
        desa,
        kecamatan,
        kabupaten,
        provinsi,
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
        items.push({
          id: `${lat}_${lng}_${record.acq_date}_${record.acq_time}`.replace(/[\.\-]/g, '_'),
          latitude: lat,
          longitude: lng,
          confidence: record.confidence || 'n',
          satellite: source.includes('VIIRS') ? 'VIIRS' : 'MODIS',
          instrument: 'NASA',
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
// Spatial Clustering & Scoring Engine
// ----------------------------------------------------------------------
function isWithinTimeWindow(p1: HotspotRawItem, p2: HotspotRawItem, maxHours = 3.0): boolean {
  if (!p1.acq_date || !p2.acq_date) return true;
  try {
    const parseDate = (dStr?: string, tStr?: string): number => {
      if (!dStr) return 0;
      let cleanD = dStr.trim().replace(/\//g, '-');
      const parts = cleanD.split('-');
      if (parts.length === 3 && parts[2].length === 4) {
        cleanD = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
      let t = (tStr || '00:00').trim();
      if (/^\d{4}$/.test(t)) {
        t = `${t.substring(0, 2)}:${t.substring(2, 4)}`;
      }
      const timestamp = Date.parse(`${cleanD}T${t}:00Z`);
      return isNaN(timestamp) ? 0 : timestamp;
    };

    const t1 = parseDate(p1.acq_date, p1.acq_time);
    const t2 = parseDate(p2.acq_date, p2.acq_time);
    if (t1 === 0 || t2 === 0) return true;

    const diffHours = Math.abs(t1 - t2) / (1000 * 60 * 60);
    return diffHours <= maxHours;
  } catch {
    return true;
  }
}

function processAndValidateHotspots(rawItems: HotspotRawItem[], radiusKm = 1.0) {
  // 1. Filter Noise: Brightness < 310 K diabaikan (pantulan panas tanah/aspal)
  const validRawItems = rawItems.filter((item) => {
    if (item.brightness != null && !isNaN(item.brightness)) {
      return item.brightness >= 310.0;
    }
    return true;
  });

  const clusters: Array<{
    id: string;
    latitude: number;
    longitude: number;
    sources: Set<string>;
    location: string;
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

  // 2. Spatial & Temporal Clustering (Radius <= 1km & Jendela Waktu <= 3 Jam)
  for (const item of validRawItems) {
    let matchedCluster = null;

    for (const c of clusters) {
      const dist = getHaversineDistanceKm(c.latitude, c.longitude, item.latitude, item.longitude);
      const timeMatch = isWithinTimeWindow(c.mergedPoints[0], item, 3.0);

      if (dist <= radiusKm && timeMatch) {
        matchedCluster = c;
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.mergedPoints.push(item);
      if (item.satellite) matchedCluster.sources.add(item.satellite);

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

      clusters.push({
        id: item.id,
        latitude: item.latitude,
        longitude: item.longitude,
        sources: initialSources,
        location:
          item.location ||
          `Lat: ${item.latitude.toFixed(4)}, Lng: ${item.longitude.toFixed(4)}`,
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

  // 3. Weighted Centroid & Unified Confidence Scoring
  return clusters
    .map((c) => {
      const sourcesArr = Array.from(c.sources);
      const uniqueSourcesCount = sourcesArr.length;

      let sumLatWeight = 0;
      let sumLngWeight = 0;
      let sumWeight = 0;

      let maxFrp = 0;
      let maxBrightness = 0;
      let bestRes = 2000;
      const firstDetected =
        c.mergedPoints[0].acq_date +
        'T' +
        (c.mergedPoints[0].acq_time || '00:00') +
        'Z';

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

        return {
          satellite: p.satellite || 'UNKNOWN',
          resolution: resStr,
          raw_lat: p.latitude,
          raw_lng: p.longitude,
          brightness: p.brightness || 0,
          frp: p.frp || 0,
          confidence: p.confidence || 'nominal',
          acq_time: `${p.acq_date} ${p.acq_time} UTC`,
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
      const R_min = 250;
      const R_final = Math.max(R_min, maxDistMeters + bestRes / 2);

      // Scoring Calculation
      let S_max_base = 20;
      if (bestRes === 375) S_max_base = 40;
      else if (bestRes === 1000) S_max_base = 30;

      let C_native = 0.75;
      const confidences = c.mergedPoints.map((p) =>
        String(p.confidence || '').toLowerCase()
      );
      if (confidences.some((x) => x === 'h' || x === 'high' || x === 'tinggi'))
        C_native = 1.0;
      else if (confidences.some((x) => x === 'l' || x === 'low' || x === 'rendah'))
        C_native = 0.4;

      let B_overlap = 0;
      if (uniqueSourcesCount >= 3) B_overlap = 40;
      else if (uniqueSourcesCount === 2) B_overlap = 25;

      let B_radiance = 0;
      if (maxBrightness >= 340) B_radiance = 20;
      else if (maxBrightness >= 320) B_radiance = 10;

      let B_persistence = 0;
      if (
        uniqueSourcesCount > 1 &&
        sourcesArr.some((s) => s.toLowerCase().includes('himawari'))
      )
        B_persistence = 10;

      let confidenceScore = Math.min(
        100,
        Math.floor(
          S_max_base * C_native + B_overlap + B_radiance + B_persistence
        )
      );
      if (confidenceScore < 0) confidenceScore = 0;

      let statusLabel = 'Unverified / Low Confidence';
      if (confidenceScore >= 90) statusLabel = 'HIGH / VERIFIED HOTSPOT';
      else if (confidenceScore >= 50) statusLabel = 'MODERATE CONFIDENCE';

      return {
        id: c.id,
        cluster_id: `cluster_kaltim_${c.acq_date?.replace(/-/g, '')}_${centroidLng.toFixed(3)}_${centroidLat.toFixed(3)}`,
        centroid: {
          latitude: centroidLat,
          longitude: centroidLng,
          radius_meters: R_final,
        },
        latitude: centroidLat,
        longitude: centroidLng,
        analysis: {
          system_confidence_score: confidenceScore,
          status: statusLabel,
          total_satellites_detected: uniqueSourcesCount,
          max_brightness_kelvin: maxBrightness,
          total_frp_mw: maxFrp,
          first_detected_at: firstDetected,
          last_updated_at: new Date().toISOString(),
        },
        source_detections: sourceDetections,
        location: c.location,
        desa: c.desa || '-',
        kecamatan: c.kecamatan || '-',
        kabupaten: c.kabupaten || 'Kutai Kartanegara',
        provinsi: c.provinsi || 'Kalimantan Timur',
        isHotspot: true,
        category: 'Hotspot',
        confidenceScore,
        statusLabel,
      };
    })
    .filter((h) => h.confidenceScore >= 35);
}

// ----------------------------------------------------------------------
// Main 12-Hour Synchronization Function (Ingest, Validate, Purge & Write)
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
  const twelveHoursAgo = new Date(now.getTime() - MAX_HOTSPOT_AGE_MS);

  // 1. Check if an update is needed
  if (!force) {
    try {
      const metaDoc = await firestore.collection('system_meta').doc('hotspot_sync').get();
      if (metaDoc.exists) {
        const meta = metaDoc.data();
        if (meta?.lastSyncAt) {
          const lastSyncDate = new Date(meta.lastSyncAt);
          // If synced less than 12 hours ago, return existing data from Firestore
          if (now.getTime() - lastSyncDate.getTime() < MAX_HOTSPOT_AGE_MS) {
            const snapshot = await collectionRef.get();
            if (!snapshot.empty) {
              const currentDocs = snapshot.docs
                .map((d) => d.data() as ValidatedHotspotDoc)
                .filter((d) => {
                  const created = d.createdAt ? new Date(d.createdAt) : null;
                  return created ? created >= twelveHoursAgo : true;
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

  console.log('🔄 Memulai 12-Hour Hotspot Sync Pipeline...');

  // 2. Fetch fresh satellite records from NASA FIRMS
  const rawRecords = await fetchNasaFirmsRecords();
  console.log(`📡 Berhasil menarik ${rawRecords.length} titik panas mentah dari NASA FIRMS.`);

  // 3. Run Spatial Clustering & Unified Scoring
  const validatedHotspots = processAndValidateHotspots(rawRecords, 1.0);
  validatedHotspots.sort(
    (a, b) => b.analysis.system_confidence_score - a.analysis.system_confidence_score
  );
  const topHotspots = validatedHotspots.slice(0, 60);

  // 4. Point-in-Polygon Check against WIUP concessions
  const wiupList = await loadWiupFeatures();
  for (const hotspot of topHotspots) {
    const iupResult = checkIupIntersection(
      hotspot.centroid.latitude,
      hotspot.centroid.longitude,
      wiupList
    );
    if (iupResult.insideIup) {
      (hotspot as any).insideIup = true;
      (hotspot as any).iupName = iupResult.iupName;
      (hotspot as any).iupKomoditas = iupResult.iupKomoditas;
      (hotspot as any).iupTahapan = iupResult.iupTahapan;
      (hotspot as any).name = `🔥 PERINGATAN IUP: ${iupResult.iupName}`;
      (hotspot as any).subType = `PERINGATAN: TERDETEKSI DI KAWASAN IUP (${iupResult.iupName}) - ${hotspot.analysis.status}`;
    } else {
      (hotspot as any).insideIup = false;
      (hotspot as any).name = `Titik Panas (${hotspot.source_detections.length} Sensor)`;
      (hotspot as any).subType = `${hotspot.analysis.status} - Skor: ${hotspot.analysis.system_confidence_score}%`;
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

  // 6. Firestore Batch Sync: Purge Stale Documents (>= 12 Hours) & Write Fresh Ones
  const existingDocsSnapshot = await collectionRef.get();
  const existingDocs = existingDocsSnapshot.docs;

  let batch = firestore.batch();
  let opCount = 0;
  let deletedCount = 0;

  const commitBatchIfNeeded = async () => {
    if (opCount >= 400) {
      await batch.commit();
      batch = firestore.batch();
      opCount = 0;
    }
  };

  // 6.1. HARD DELETE: Remove any document that is older than 12 hours OR before 27 August 2026
  const minAllowedDate = new Date('2026-08-27T00:00:00.000Z');

  for (const doc of existingDocs) {
    const data = doc.data();
    let isStale = false;

    // Check acq_date first (e.g. historical data from previous runs)
    if (data.acq_date) {
      const acqDate = new Date(`${data.acq_date}T00:00:00.000Z`);
      if (!isNaN(acqDate.getTime()) && acqDate < minAllowedDate) {
        isStale = true;
      }
    }

    if (!isStale && data.createdAt) {
      const docDate =
        typeof data.createdAt.toDate === 'function'
          ? data.createdAt.toDate()
          : new Date(data.createdAt);
      if (docDate < twelveHoursAgo || docDate < minAllowedDate) {
        isStale = true;
      }
    } else if (!isStale && data.expiresAt) {
      const expDate =
        typeof data.expiresAt.toDate === 'function'
          ? data.expiresAt.toDate()
          : new Date(data.expiresAt);
      if (expDate <= now) {
        isStale = true;
      }
    }

    if (isStale) {
      batch.delete(doc.ref);
      opCount++;
      deletedCount++;
      await commitBatchIfNeeded();
    }
  }

  // 6.2. WRITE: Upsert fresh validated hotspots
  const finalHotspotDocs: ValidatedHotspotDoc[] = [];
  const createdAtIso = now.toISOString();
  const expiresAtIso = new Date(now.getTime() + MAX_HOTSPOT_AGE_MS).toISOString();

  for (const h of topHotspots) {
    const docRef = collectionRef.doc(h.id);
    const score = h.analysis?.system_confidence_score ?? h.confidenceScore ?? 0;
    const docPayload: ValidatedHotspotDoc = {
      ...h,
      id: h.id,
      system_confidence_score: score,
      confidenceScore: score,
      createdAt: createdAtIso,
      expiresAt: expiresAtIso,
      syncedAt: createdAtIso,
    } as unknown as ValidatedHotspotDoc;

    batch.set(docRef, docPayload, { merge: true });
    finalHotspotDocs.push(docPayload);
    opCount++;
    await commitBatchIfNeeded();
  }

  // 6.3. Update synchronization metadata
  const metaRef = firestore.collection('system_meta').doc('hotspot_sync');
  batch.set(
    metaRef,
    {
      lastSyncAt: createdAtIso,
      totalHotspots: finalHotspotDocs.length,
      insideIupCount: finalHotspotDocs.filter((x) => x.insideIup).length,
      purgedCount: deletedCount,
      cycleHours: MAX_HOTSPOT_AGE_HOURS,
    },
    { merge: true }
  );
  opCount++;

  if (opCount > 0) {
    await batch.commit();
  }

  console.log(
    `✅ Sinkronisasi Hotspot 12-Jam Selesai: ${finalHotspotDocs.length} ditulis, ${deletedCount} dokumen kadaluarsa dihapus.`
  );

  return {
    updated: true,
    count: finalHotspotDocs.length,
    deletedCount,
    lastSync: createdAtIso,
    hotspots: finalHotspotDocs,
  };
}
