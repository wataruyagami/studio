import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import axios from 'axios';
import { parse } from 'csv-parse/sync';
import * as dotenv from 'dotenv';
import * as turf from '@turf/turf';
import AdmZip from 'adm-zip';

dotenv.config();

// Ensure we don't initialize app multiple times
if (!admin.apps.length) {
    admin.initializeApp();
}
const db = admin.firestore();

// Configurations
const NASA_FIRMS_API_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const DAYS = 2; // Grab last 48 hours
const SATELLITE_SOURCES = [
    'VIIRS_SNPP_NRT',
    'VIIRS_NOAA20_NRT',
    'VIIRS_NOAA21_NRT',
    'MODIS_NRT'
];
const DEFAULT_KMZ_URL = "https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/data%20hotspot%20(07082026_054908).kmz?alt=media";
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;

// Bounding box for Kaltim
const BOUNDS = { minLng: 113.8, minLat: -2.5, maxLng: 119.5, maxLat: 2.5 };
const BBOX_STRING = `${BOUNDS.minLng},${BOUNDS.minLat},${BOUNDS.maxLng},${BOUNDS.maxLat}`;

interface HotspotRawItem {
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
    isKmz?: boolean;
}

// ----------------------------------------------------------------------
// Geocoding Helper
// ----------------------------------------------------------------------
async function reverseGeocode(lat: number, lng: number): Promise<string> {
    if (!GOOGLE_MAPS_API_KEY) return 'Lokasi tidak diketahui';
    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
        const res = await axios.get(url);
        if (res.data.status === 'OK' && res.data.results.length > 0) {
            const result = res.data.results[0];
            let kecamatan = '';
            let kabupaten = '';
            for (const component of result.address_components) {
                if (component.types.includes('administrative_area_level_3')) kecamatan = component.long_name;
                if (component.types.includes('administrative_area_level_2')) kabupaten = component.long_name;
            }
            if (kecamatan && kabupaten) return `Kec. ${kecamatan}, ${kabupaten}`;
            if (kabupaten) return kabupaten;
            return result.formatted_address;
        }
    } catch (e) {
        console.error('Geocoding error:', e);
    }
    return `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`;
}

// ----------------------------------------------------------------------
// WIUP GeoJSON Loading & Spatial Intersection Helper (Point-in-Polygon)
// ----------------------------------------------------------------------
const WIUP_STORAGE_URL = 'https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/WIUP_Indonesia.geojson?alt=media';

let cachedWiupFeatures: Array<{
    feature: any;
    bbox: { minLng: number; minLat: number; maxLng: number; maxLat: number };
    name: string;
    komoditas: string;
    tahapan: string;
}> | null = null;

async function loadWiupFeatures() {
    if (cachedWiupFeatures) return cachedWiupFeatures;
    try {
        console.log('Mengunduh & memuat WIUP GeoJSON untuk analisis irisan IUP...');
        const res = await axios.get(WIUP_STORAGE_URL, { timeout: 30000 });
        const geojson = res.data;
        const features = geojson?.features || [];

        cachedWiupFeatures = [];
        for (const f of features) {
            let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
            const processCoords = (coords: any) => {
                if (!coords || !Array.isArray(coords)) return;
                if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
                    const lng = coords[0], lat = coords[1];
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
            const name = props.NAMA_PERUSAHAAN || props.nama_perusahaan || props.KOMODITAS || props.nama_iup || props.NAMA_IUP || 'Kawasan IUP';
            const komoditas = props.KOMODITAS || props.komoditas || '-';
            const tahapan = props.TAHAPAN || props.tahapan || '-';

            cachedWiupFeatures.push({
                feature: f,
                bbox: { minLng, minLat, maxLng, maxLat },
                name,
                komoditas,
                tahapan
            });
        }
        console.log(`Berhasil memuat ${cachedWiupFeatures.length} fitur WIUP.`);
    } catch (err: any) {
        console.error('Gagal memuat WIUP GeoJSON:', err.message);
        cachedWiupFeatures = [];
    }
    return cachedWiupFeatures;
}

function checkIupIntersection(lat: number, lng: number, wiupList: Array<any>): {
    insideIup: boolean;
    iupName?: string;
    iupKomoditas?: string;
    iupTahapan?: string;
} {
    if (!wiupList || wiupList.length === 0) return { insideIup: false };

    const pt = turf.point([lng, lat]);

    for (const item of wiupList) {
        const b = item.bbox;
        // Bounding Box Pre-filter
        if (lng < b.minLng || lng > b.maxLng || lat < b.minLat || lat > b.maxLat) {
            continue;
        }

        try {
            // Precise Point-in-Polygon Check
            const isInside = turf.booleanPointInPolygon(pt, item.feature);
            if (isInside) {
                return {
                    insideIup: true,
                    iupName: item.name,
                    iupKomoditas: item.komoditas,
                    iupTahapan: item.tahapan,
                };
            }
        } catch (e) {
            // Ignore geometry parsing error for malformed features
        }
    }

    return { insideIup: false };
}

// ----------------------------------------------------------------------
// Himawari KMZ Parsing Helper
// ----------------------------------------------------------------------
function parseKmzPlacemarks(kmlText: string): HotspotRawItem[] {
    const placemarks: HotspotRawItem[] = [];
    const regex = /<Placemark[\s\S]*?>([\s\S]*?)<\/Placemark>/gi;
    let match;
    while ((match = regex.exec(kmlText)) !== null) {
        const content = match[1];
        const coordMatch = /<coordinates>\s*([\d\.\-]+)\s*,\s*([\d\.\-]+)/i.exec(content);
        if (!coordMatch) continue;

        const lng = parseFloat(coordMatch[1]);
        const lat = parseFloat(coordMatch[2]);
        if (isNaN(lat) || isNaN(lng)) continue;
        
        // Filter by bounds
        if (lng < BOUNDS.minLng || lng > BOUNDS.maxLng || lat < BOUNDS.minLat || lat > BOUNDS.maxLat) continue;

        let desc = '';
        const descMatch = /<description>([\s\S]*?)<\/description>/i.exec(content);
        if (descMatch) {
            desc = descMatch[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        }

        const getField = (label: string) => {
            const tdRegex = new RegExp(`(?:<td[^>]*>|<b>|<strong>)\\s*${label}\\s*[:<][\\s\\S]*?<td[^>]*>([^<]+)</td>`, 'i');
            const tdMatch = tdRegex.exec(desc);
            if (tdMatch && tdMatch[1].trim()) return tdMatch[1].trim();

            const r = new RegExp(`${label}\\s*[:=]\\s*([^<|&\n\r]+)`, 'i');
            const m = r.exec(desc);
            return m ? m[1].trim() : '';
        };

        const desa = getField('Desa');
        const kec = getField('Kecamatan');
        const kab = getField('Kota/Kabupaten') || getField('Kabupaten') || 'Kutai Kartanegara';
        const prov = getField('Provinsi') || 'Kalimantan Timur';
        const sumber = getField('Sumber') || 'Himawari-8/9';
        const kepatuhan = getField('Kepercayaan') || getField('Confidence') || 'High';
        const tanggal = getField('Tanggal') || getField('Date');
        const waktu = getField('Waktu') || getField('Time');

        const locParts = [desa ? `Desa ${desa}` : '', kec ? `Kec. ${kec}` : '', kab ? `Kab. ${kab}` : ''].filter(Boolean);
        const locationStr = locParts.length > 0 ? locParts.join(', ') : `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`;

        placemarks.push({
            id: `kmz_${lat}_${lng}`.replace(/[\.\-]/g, '_'),
            latitude: lat,
            longitude: lng,
            confidence: kepatuhan,
            satellite: sumber,
            acq_date: tanggal,
            acq_time: waktu,
            location: locationStr,
            desa: desa || undefined,
            kecamatan: kec || undefined,
            kabupaten: kab || 'Kutai Kartanegara',
            provinsi: prov || 'Kalimantan Timur',
            isKmz: true,
        });
    }
    return placemarks;
}

// ----------------------------------------------------------------------
// 3-Stage Self-Validated Spatial Engine (Tahap A, Tahap B, Tahap C)
// ----------------------------------------------------------------------

function isWithinTimeWindow(p1: HotspotRawItem, p2: HotspotRawItem, maxHours = 3.0): boolean {
    if (!p1.acq_date || !p2.acq_date) return true;
    try {
        const parseDate = (dStr?: string, tStr?: string): number => {
            if (!dStr) return 0;
            const cleanD = dStr.trim().replace(/\//g, '-');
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
    } catch (e) {
        return true;
    }
}

function spatialClusterAndValidate(rawItems: HotspotRawItem[], radiusKm = 1.0) {
    // ------------------------------------------------------------------
    // Tahap B.1: Filter Ambang Batas Minimum (Brightness < 310 K diabaikan)
    // ------------------------------------------------------------------
    const validRawItems = rawItems.filter(item => {
        if (item.brightness != null && !isNaN(item.brightness)) {
            // Ignore hotspots with Brightness < 310 Kelvin (warm ground / asphalt noise)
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

    // ------------------------------------------------------------------
    // Tahap A: Pengelompokan Spasial & Temporal (Radius <= 1km & Time Window <= 3 Jam)
    // ------------------------------------------------------------------
    for (const item of validRawItems) {
        let matchedCluster = null;

        for (const c of clusters) {
            const dist = turf.distance(
                turf.point([c.longitude, c.latitude]),
                turf.point([item.longitude, item.latitude]),
                { units: 'kilometers' }
            );
            
            const timeMatch = isWithinTimeWindow(c.mergedPoints[0], item, 3.0);

            if (dist <= radiusKm && timeMatch) {
                matchedCluster = c;
                break;
            }
        }

        if (matchedCluster) {
            matchedCluster.mergedPoints.push(item);
            if (item.satellite) matchedCluster.sources.add(item.satellite);

            if (item.location && !item.location.startsWith('Lat:') && matchedCluster.location.startsWith('Lat:')) {
                matchedCluster.location = item.location;
            }
            if (item.desa && !matchedCluster.desa) matchedCluster.desa = item.desa;
            if (item.kecamatan && !matchedCluster.kecamatan) matchedCluster.kecamatan = item.kecamatan;
            
            if (item.frp != null && (matchedCluster.frp == null || item.frp > matchedCluster.frp)) {
                matchedCluster.frp = item.frp;
            }
            if (item.brightness != null && (matchedCluster.brightness == null || item.brightness > matchedCluster.brightness)) {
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
                location: item.location || `Lat: ${item.latitude.toFixed(4)}, Lng: ${item.longitude.toFixed(4)}`,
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

    // ------------------------------------------------------------------
    // Tahap B.2, B.3 & Tahap C: Validasi Radiance & Kalkulasi Scoring Validitas Mandiri
    // Score = Base Weight (Sensor) + Multi-Satellite Bonus + Radiance Bonus
    // ------------------------------------------------------------------
    return clusters.map(c => {
        const sourcesArr = Array.from(c.sources);
        const uniqueSourcesCount = sourcesArr.length;
        const sourceStr = sourcesArr.length > 0 ? sourcesArr.join(', ') : 'NASA Satellite';
        const isMulti = c.mergedPoints.length > 1;

        // 1. Base Weight (Sensor)
        let baseWeight = 30; // default Himawari / KMZ (2km res)
        if (sourcesArr.some(s => s.toUpperCase().includes('VIIRS'))) {
            baseWeight = 40; // VIIRS 375m high res
        } else if (sourcesArr.some(s => s.toUpperCase().includes('MODIS'))) {
            baseWeight = 35; // MODIS 1km res
        }

        // 2. Multi-Satellite Bonus
        let multiSatBonus = 0;
        if (uniqueSourcesCount >= 3) {
            multiSatBonus = 50; // Multi-Satellite Confirmed (e.g. VIIRS + MODIS + Himawari) -> 90-100%
        } else if (uniqueSourcesCount === 2) {
            multiSatBonus = 35; // Dual Detection (e.g. VIIRS + NOAA) -> 70-85%
        } else {
            multiSatBonus = 0;  // Single Detection -> 30-50%
        }

        // 3. Tahap B.2: Brightness & Radiance Bonus (High Intensity Flag)
        const maxBrightness = c.brightness ?? 0;
        const maxFrp = c.frp ?? 0;
        const isHighIntensity = maxBrightness >= 330.0 || maxFrp > 10.0;
        const radianceBonus = isHighIntensity ? 10 : 0;

        // 4. Tahap B.3: Verifikasi Persistensi (Himawari / Multiple Timestamps)
        const isPersistent = isMulti || uniqueSourcesCount > 1 || sourcesArr.some(s => s.toLowerCase().includes('himawari'));

        // Calculate System Confidence Index (0 - 100%)
        const totalScore = Math.min(100, Math.max(0, baseWeight + multiSatBonus + radianceBonus));

        // Status Label Mapping
        let statusLabel = 'Unverified / Low Confidence';
        let confLabel: 'Low' | 'Medium' | 'High' = 'Low';

        if (totalScore >= 86) {
            statusLabel = 'VERIFIED HOTSPOT / HIGH CONFIDENCE';
            confLabel = 'High';
        } else if (totalScore >= 60) {
            statusLabel = 'Moderate Confidence';
            confLabel = 'Medium';
        } else {
            statusLabel = 'Unverified / Low Confidence';
            confLabel = 'Low';
        }

        return {
            id: c.id,
            name: isMulti ? `Super-Hotspot Cluster (${c.mergedPoints.length} Deteksi)` : `Titik Panas (${sourceStr})`,
            subType: `${statusLabel} - Skor: ${totalScore}%`,
            latitude: c.latitude,
            longitude: c.longitude,
            brightness: c.brightness ?? null,
            confidence: confLabel,
            confidenceScore: totalScore,
            statusLabel: statusLabel,
            isHighIntensity: isHighIntensity,
            isPersistent: isPersistent,
            acq_date: c.acq_date || new Date().toISOString().slice(0, 10),
            acq_time: c.acq_time || '',
            satellite: sourceStr,
            instrument: c.instrument || 'VIIRS/MODIS/Himawari',
            frp: c.frp ?? null,
            daynight: c.daynight || 'D',
            mergedCount: c.mergedPoints.length,
            location: c.location,
            desa: c.desa || '-',
            kecamatan: c.kecamatan || '-',
            kabupaten: c.kabupaten || 'Kutai Kartanegara',
            provinsi: c.provinsi || 'Kalimantan Timur',
            isHotspot: true,
            category: 'Hotspot',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) 
        };
    });
}

// ----------------------------------------------------------------------
// Scheduled Engine
// ----------------------------------------------------------------------
export const processSpatialHotspots = functions.scheduler.onSchedule(
    { schedule: 'every 60 minutes', timeoutSeconds: 540, memory: '1GiB' }, 
    async (event) => {
    try {
        console.log('Mulai Spatial Engine: Menarik data satelit, clustering, & validasi...');
        
        let allRecords: HotspotRawItem[] = [];

        // 1. Parallel Fetching for all NASA FIRMS sources & Himawari KMZ concurrently
        const nasaTasks = SATELLITE_SOURCES.map(async (source) => {
            try {
                console.log(`Mengambil data NASA dari ${source}...`);
                const endpoint = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${NASA_FIRMS_API_KEY}/${source}/${BBOX_STRING}/${DAYS}`;
                const response = await axios.get(endpoint, { timeout: 20000 });
                const csvData = response.data;
                const items: HotspotRawItem[] = [];
                
                if (csvData) {
                    const records = parse(csvData, {
                        columns: true,
                        skip_empty_lines: true
                    });

                    for (const record of records) {
                        const lat = parseFloat(record.latitude);
                        const lng = parseFloat(record.longitude);
                        if (isNaN(lat) || isNaN(lng)) continue;
                        if (lng < BOUNDS.minLng || lng > BOUNDS.maxLng || lat < BOUNDS.minLat || lat > BOUNDS.maxLat) continue;

                        const brightnessVal = record.brightness || record.bright_ti4 || record.bright_t31;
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
                }
                return items;
            } catch (err: any) {
                console.error(`Gagal mengambil data NASA ${source}:`, err.message);
                return [];
            }
        });

        const himawariTask = (async (): Promise<HotspotRawItem[]> => {
            try {
                console.log('Mengambil data Himawari KMZ...');
                const kmzRes = await axios.get(DEFAULT_KMZ_URL, { responseType: 'arraybuffer', timeout: 20000 });
                const zip = new AdmZip(Buffer.from(kmzRes.data));
                const zipEntries = zip.getEntries();
                let kmlText = '';
                for (const entry of zipEntries) {
                    if (entry.entryName.endsWith('.kml')) {
                        kmlText = zip.readAsText(entry);
                        break;
                    }
                }
                if (kmlText) {
                    return parseKmzPlacemarks(kmlText);
                }
            } catch (err: any) {
                console.error('Gagal mengambil data KMZ Himawari:', err.message);
            }
            return [];
        })();

        // Execute all satellite fetch tasks in parallel (concurrent execution)
        const fetchResults = await Promise.allSettled([...nasaTasks, himawariTask]);
        fetchResults.forEach(res => {
            if (res.status === 'fulfilled' && Array.isArray(res.value)) {
                allRecords = allRecords.concat(res.value);
            }
        });

        console.log(`Total titik panas mentah ditarik: ${allRecords.length}`);

        if (allRecords.length === 0) {
            console.log('Tidak ada data hotspot untuk diproses.');
            return;
        }

        // 3. Spatial Clustering & Validation (Turf.js)
        const clusteredHotspots = spatialClusterAndValidate(allRecords, 1.0);
        console.log(`Setelah spatial clustering & overlap validation: ${clusteredHotspots.length} titik hotspot.`);

        // 3.1. Irisan Spasial dengan Kawasan IUP (Point-in-Polygon Check)
        const wiupList = await loadWiupFeatures();
        let iupHotspotCount = 0;

        for (const hotspot of clusteredHotspots) {
            const iupResult = checkIupIntersection(hotspot.latitude, hotspot.longitude, wiupList);
            if (iupResult.insideIup) {
                (hotspot as any).insideIup = true;
                (hotspot as any).iupName = iupResult.iupName;
                (hotspot as any).iupKomoditas = iupResult.iupKomoditas;
                (hotspot as any).iupTahapan = iupResult.iupTahapan;
                (hotspot as any).name = `🔥 PERINGATAN IUP: ${iupResult.iupName}`;
                (hotspot as any).subType = `PERINGATAN: TERDETEKSI DI KAWASAN IUP (${iupResult.iupName}) - ${hotspot.statusLabel}`;
                iupHotspotCount++;
            } else {
                (hotspot as any).insideIup = false;
            }
        }
        console.log(`Terdeteksi ${iupHotspotCount} titik hotspot berada di dalam Kawasan IUP.`);

        // 4. Batch Write to Firestore (validated_hotspots)
        const collectionRef = db.collection('validated_hotspots');
        
        // 4.1. Clean up old records (older than 48h)
        const oldDocsSnapshot = await collectionRef.where('expiresAt', '<=', new Date()).get();
        if (!oldDocsSnapshot.empty) {
            console.log(`Menghapus ${oldDocsSnapshot.size} dokumen kadaluarsa (> 48 jam)...`);
            const deleteBatch = db.batch();
            oldDocsSnapshot.docs.forEach(doc => {
                deleteBatch.delete(doc.ref);
            });
            await deleteBatch.commit();
        }

        // 4.2. Insert New / Overwrite Existing Validated Hotspots
        let batch = db.batch();
        let operationCounter = 0;
        let batchCount = 0;

        const chunkSize = 10;
        for (let i = 0; i < clusteredHotspots.length; i += chunkSize) {
            const chunk = clusteredHotspots.slice(i, i + chunkSize);
            
            await Promise.all(chunk.map(async (hotspot: any) => {
                // Check if we need reverse geocoding
                if (!hotspot.location || hotspot.location.startsWith('Lat:')) {
                    hotspot.location = await reverseGeocode(hotspot.latitude, hotspot.longitude);
                }
                
                const docRef = collectionRef.doc(hotspot.id);
                batch.set(docRef, hotspot, { merge: true });
                operationCounter++;
            }));

            if (operationCounter >= 400) {
                await batch.commit();
                console.log(`Batch upload ke-${++batchCount} selesai.`);
                batch = db.batch();
                operationCounter = 0;
            }
        }

        if (operationCounter > 0) {
            await batch.commit();
            console.log(`Final batch upload selesai.`);
        }

        console.log('Selesai memproses dan menyimpan data hotspot tervalidasi.');
    } catch (error) {
        console.error('Fatal error dalam Spatial Engine:', error);
    }
});
