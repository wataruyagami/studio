"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.processSpatialHotspots = void 0;
const functions = __importStar(require("firebase-functions/v2"));
const admin = __importStar(require("firebase-admin"));
const axios_1 = __importDefault(require("axios"));
const sync_1 = require("csv-parse/sync");
const dotenv = __importStar(require("dotenv"));
const turf = __importStar(require("@turf/turf"));
const adm_zip_1 = __importDefault(require("adm-zip"));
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
async function reverseGeocode(lat, lng) {
    const defaultRes = {
        formatted_address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
        jalan: '-', desa: '-', kecamatan: '-', kabupaten: '-', provinsi: '-'
    };
    if (!GOOGLE_MAPS_API_KEY)
        return defaultRes;
    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}&language=id`;
        const res = await axios_1.default.get(url);
        if (res.data.status === 'OK' && res.data.results.length > 0) {
            const result = res.data.results[0];
            let jalan = '-', desa = '-', kecamatan = '-', kabupaten = '-', provinsi = '-';
            for (const component of result.address_components) {
                const types = component.types;
                if (types.includes('route'))
                    jalan = component.long_name;
                if (types.includes('administrative_area_level_4') ||
                    types.includes('locality') ||
                    types.includes('sublocality_level_1') ||
                    types.includes('sublocality')) {
                    desa = component.long_name;
                }
                if (types.includes('administrative_area_level_3'))
                    kecamatan = component.long_name;
                if (types.includes('administrative_area_level_2'))
                    kabupaten = component.long_name;
                if (types.includes('administrative_area_level_1'))
                    provinsi = component.long_name;
            }
            return {
                formatted_address: result.formatted_address,
                jalan,
                desa,
                kecamatan,
                kabupaten,
                provinsi
            };
        }
        return defaultRes;
    }
    catch (e) {
        console.error('Geocoding error:', e);
        return defaultRes;
    }
}
// ----------------------------------------------------------------------
// WIUP GeoJSON Loading & Spatial Intersection Helper (Point-in-Polygon)
// ----------------------------------------------------------------------
const WIUP_STORAGE_URL = 'https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/WIUP_Indonesia.geojson?alt=media';
let cachedWiupFeatures = null;
async function loadWiupFeatures() {
    var _a;
    if (cachedWiupFeatures)
        return cachedWiupFeatures;
    try {
        console.log('Mengunduh & memuat WIUP GeoJSON untuk analisis irisan IUP...');
        const res = await axios_1.default.get(WIUP_STORAGE_URL, { timeout: 30000 });
        const geojson = res.data;
        const features = (geojson === null || geojson === void 0 ? void 0 : geojson.features) || [];
        cachedWiupFeatures = [];
        for (const f of features) {
            let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
            const processCoords = (coords) => {
                if (!coords || !Array.isArray(coords))
                    return;
                if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
                    const lng = coords[0], lat = coords[1];
                    if (lng < minLng)
                        minLng = lng;
                    if (lng > maxLng)
                        maxLng = lng;
                    if (lat < minLat)
                        minLat = lat;
                    if (lat > maxLat)
                        maxLat = lat;
                }
                else {
                    for (const c of coords)
                        processCoords(c);
                }
            };
            if ((_a = f === null || f === void 0 ? void 0 : f.geometry) === null || _a === void 0 ? void 0 : _a.coordinates)
                processCoords(f.geometry.coordinates);
            const props = (f === null || f === void 0 ? void 0 : f.properties) || {};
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
    }
    catch (err) {
        console.error('Gagal memuat WIUP GeoJSON:', err.message);
        cachedWiupFeatures = [];
    }
    return cachedWiupFeatures;
}
function checkIupIntersection(lat, lng, wiupList) {
    if (!wiupList || wiupList.length === 0)
        return { insideIup: false };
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
        }
        catch (e) {
            // Ignore geometry parsing error for malformed features
        }
    }
    return { insideIup: false };
}
// ----------------------------------------------------------------------
// Himawari KMZ Parsing Helper
// ----------------------------------------------------------------------
function parseKmzPlacemarks(kmlText) {
    const placemarks = [];
    const regex = /<Placemark[\s\S]*?>([\s\S]*?)<\/Placemark>/gi;
    let match;
    while ((match = regex.exec(kmlText)) !== null) {
        const content = match[1];
        const coordMatch = /<coordinates>\s*([\d\.\-]+)\s*,\s*([\d\.\-]+)/i.exec(content);
        if (!coordMatch)
            continue;
        const lng = parseFloat(coordMatch[1]);
        const lat = parseFloat(coordMatch[2]);
        if (isNaN(lat) || isNaN(lng))
            continue;
        // Filter by bounds
        if (lng < BOUNDS.minLng || lng > BOUNDS.maxLng || lat < BOUNDS.minLat || lat > BOUNDS.maxLat)
            continue;
        let desc = '';
        const descMatch = /<description>([\s\S]*?)<\/description>/i.exec(content);
        if (descMatch) {
            desc = descMatch[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        }
        const getField = (label) => {
            const tdRegex = new RegExp(`(?:<td[^>]*>|<b>|<strong>)\\s*${label}\\s*[:<][\\s\\S]*?<td[^>]*>([^<]+)</td>`, 'i');
            const tdMatch = tdRegex.exec(desc);
            if (tdMatch && tdMatch[1].trim())
                return tdMatch[1].trim();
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
function isWithinTimeWindow(p1, p2, maxHours = 3.0) {
    if (!p1.acq_date || !p2.acq_date)
        return true;
    try {
        const parseDate = (dStr, tStr) => {
            if (!dStr)
                return 0;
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
        if (t1 === 0 || t2 === 0)
            return true;
        const diffHours = Math.abs(t1 - t2) / (1000 * 60 * 60);
        return diffHours <= maxHours;
    }
    catch (e) {
        return true;
    }
}
function spatialClusterAndValidate(rawItems, radiusKm = 1.0) {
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
    const clusters = [];
    // ------------------------------------------------------------------
    // Tahap A: Pengelompokan Spasial & Temporal (Radius <= 1km & Time Window <= 3 Jam)
    // ------------------------------------------------------------------
    for (const item of validRawItems) {
        let matchedCluster = null;
        for (const c of clusters) {
            const dist = turf.distance(turf.point([c.longitude, c.latitude]), turf.point([item.longitude, item.latitude]), { units: 'kilometers' });
            const timeMatch = isWithinTimeWindow(c.mergedPoints[0], item, 3.0);
            if (dist <= radiusKm && timeMatch) {
                matchedCluster = c;
                break;
            }
        }
        if (matchedCluster) {
            matchedCluster.mergedPoints.push(item);
            if (item.satellite)
                matchedCluster.sources.add(item.satellite);
            if (item.location && !item.location.startsWith('Lat:') && matchedCluster.location.startsWith('Lat:')) {
                matchedCluster.location = item.location;
            }
            if (item.desa && !matchedCluster.desa)
                matchedCluster.desa = item.desa;
            if (item.kecamatan && !matchedCluster.kecamatan)
                matchedCluster.kecamatan = item.kecamatan;
            if (item.frp != null && (matchedCluster.frp == null || item.frp > matchedCluster.frp)) {
                matchedCluster.frp = item.frp;
            }
            if (item.brightness != null && (matchedCluster.brightness == null || item.brightness > matchedCluster.brightness)) {
                matchedCluster.brightness = item.brightness;
            }
        }
        else {
            const initialSources = new Set();
            if (item.satellite)
                initialSources.add(item.satellite);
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
        var _a;
        const sourcesArr = Array.from(c.sources);
        const uniqueSourcesCount = sourcesArr.length;
        // 1. Calculate Weighted Centroid & Max Distance
        let sumLatWeight = 0;
        let sumLngWeight = 0;
        let sumWeight = 0;
        let maxFrp = 0;
        let maxBrightness = 0;
        let bestRes = 2000;
        const firstDetected = c.mergedPoints[0].acq_date + 'T' + (c.mergedPoints[0].acq_time || '00:00') + 'Z';
        const sourceDetections = c.mergedPoints.map(p => {
            let res = 2000;
            let resStr = "2000m";
            const satLower = (p.satellite || '').toLowerCase();
            if (satLower.includes('viirs')) {
                res = 375;
                resStr = "375m";
            }
            else if (satLower.includes('modis')) {
                res = 1000;
                resStr = "1000m";
            }
            if (res < bestRes)
                bestRes = res;
            const w = (p.frp && p.frp > 0) ? p.frp : ((p.brightness && p.brightness > 0) ? p.brightness : 1);
            sumLatWeight += p.latitude * w;
            sumLngWeight += p.longitude * w;
            sumWeight += w;
            if (p.frp && p.frp > maxFrp)
                maxFrp = p.frp;
            if (p.brightness && p.brightness > maxBrightness)
                maxBrightness = p.brightness;
            return {
                satellite: p.satellite || 'UNKNOWN',
                resolution: resStr,
                raw_lat: p.latitude,
                raw_lng: p.longitude,
                brightness: p.brightness || 0,
                frp: p.frp || 0,
                confidence: p.confidence || 'nominal',
                acq_time: `${p.acq_date} ${p.acq_time} UTC`
            };
        });
        const centroidLat = sumWeight > 0 ? sumLatWeight / sumWeight : c.latitude;
        const centroidLng = sumWeight > 0 ? sumLngWeight / sumWeight : c.longitude;
        // Calculate dynamic radius (D_max + Res_best / 2)
        let maxDist = 0;
        const centerPt = turf.point([centroidLng, centroidLat]);
        for (const p of c.mergedPoints) {
            const dist = turf.distance(centerPt, turf.point([p.longitude, p.latitude]), { units: 'kilometers' }) * 1000;
            if (dist > maxDist)
                maxDist = dist;
        }
        const R_min = 250;
        const R_final = Math.max(R_min, maxDist + (bestRes / 2));
        // 2. Calculate Unified Confidence Score
        let S_max_base = 20; // Himawari
        if (bestRes === 375)
            S_max_base = 40;
        else if (bestRes === 1000)
            S_max_base = 30;
        let C_native = 0.75; // nominal
        const confidences = c.mergedPoints.map(p => String(p.confidence || '').toLowerCase());
        if (confidences.some(x => x === 'h' || x === 'high' || x === 'tinggi'))
            C_native = 1.0;
        else if (confidences.some(x => x === 'l' || x === 'low' || x === 'rendah'))
            C_native = 0.4;
        let B_overlap = 0;
        if (uniqueSourcesCount >= 3)
            B_overlap = 40;
        else if (uniqueSourcesCount === 2)
            B_overlap = 25;
        let B_radiance = 0;
        if (maxBrightness >= 340)
            B_radiance = 20;
        else if (maxBrightness >= 320)
            B_radiance = 10;
        let B_persistence = 0;
        if (uniqueSourcesCount > 1 && sourcesArr.some(s => s.toLowerCase().includes('himawari')))
            B_persistence = 10;
        const P_env = 0; // Environment penalty
        let confidenceScore = Math.min(100, Math.floor((S_max_base * C_native) + B_overlap + B_radiance + B_persistence - P_env));
        if (confidenceScore < 0)
            confidenceScore = 0;
        let statusLabel = 'Unverified / Low Confidence';
        if (confidenceScore >= 80)
            statusLabel = 'HIGH / VERIFIED HOTSPOT';
        else if (confidenceScore >= 50)
            statusLabel = 'MODERATE CONFIDENCE';
        return {
            id: c.id,
            cluster_id: `cluster_kaltim_${(_a = c.acq_date) === null || _a === void 0 ? void 0 : _a.replace(/-/g, '')}_${centroidLng.toFixed(3)}_${centroidLat.toFixed(3)}`,
            centroid: {
                latitude: centroidLat,
                longitude: centroidLng,
                radius_meters: R_final
            },
            analysis: {
                system_confidence_score: confidenceScore,
                status: statusLabel,
                total_satellites_detected: uniqueSourcesCount,
                max_brightness_kelvin: maxBrightness,
                total_frp_mw: maxFrp,
                first_detected_at: firstDetected,
                last_updated_at: new Date().toISOString()
            },
            source_detections: sourceDetections,
            // Include legacy fields to ease frontend mapping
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
    }).filter(hotspot => hotspot.analysis.system_confidence_score >= 35);
}
// ----------------------------------------------------------------------
// Scheduled Engine
// ----------------------------------------------------------------------
exports.processSpatialHotspots = functions.scheduler.onSchedule({ schedule: 'every 60 minutes', timeoutSeconds: 540, memory: '1GiB' }, async (event) => {
    try {
        console.log('Mulai Spatial Engine: Menarik data satelit, clustering, & validasi...');
        let allRecords = [];
        // 1. Parallel Fetching for all NASA FIRMS sources & Himawari KMZ concurrently
        const nasaTasks = SATELLITE_SOURCES.map(async (source) => {
            try {
                console.log(`Mengambil data NASA dari ${source}...`);
                const endpoint = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${NASA_FIRMS_API_KEY}/${source}/${BBOX_STRING}/${DAYS}`;
                const response = await axios_1.default.get(endpoint, { timeout: 20000 });
                const csvData = response.data;
                const items = [];
                if (csvData) {
                    const records = (0, sync_1.parse)(csvData, {
                        columns: true,
                        skip_empty_lines: true
                    });
                    for (const record of records) {
                        const lat = parseFloat(record.latitude);
                        const lng = parseFloat(record.longitude);
                        if (isNaN(lat) || isNaN(lng))
                            continue;
                        if (lng < BOUNDS.minLng || lng > BOUNDS.maxLng || lat < BOUNDS.minLat || lat > BOUNDS.maxLat)
                            continue;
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
            }
            catch (err) {
                console.error(`Gagal mengambil data NASA ${source}:`, err.message);
                return [];
            }
        });
        const himawariTask = (async () => {
            try {
                console.log('Mengambil data Himawari KMZ...');
                const kmzRes = await axios_1.default.get(DEFAULT_KMZ_URL, { responseType: 'arraybuffer', timeout: 20000 });
                const zip = new adm_zip_1.default(Buffer.from(kmzRes.data));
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
            }
            catch (err) {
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
        // 2. Spatial Clustering & Validation (Turf.js) In-Memory
        // Set clustering distance to 1.0 km (1000 meters)
        const clusteredHotspots = spatialClusterAndValidate(allRecords, 1.0);
        console.log(`Setelah spatial clustering & overlap validation: ${clusteredHotspots.length} titik hotspot.`);
        // 3.1. Irisan Spasial dengan Kawasan IUP (Point-in-Polygon Check)
        const wiupList = await loadWiupFeatures();
        let iupHotspotCount = 0;
        for (const hotspot of clusteredHotspots) {
            const iupResult = checkIupIntersection(hotspot.centroid.latitude, hotspot.centroid.longitude, wiupList);
            if (iupResult.insideIup) {
                hotspot.insideIup = true;
                hotspot.iupName = iupResult.iupName;
                hotspot.iupKomoditas = iupResult.iupKomoditas;
                hotspot.iupTahapan = iupResult.iupTahapan;
                hotspot.name = `🔥 PERINGATAN IUP: ${iupResult.iupName}`;
                hotspot.subType = `PERINGATAN: TERDETEKSI DI KAWASAN IUP (${iupResult.iupName}) - ${hotspot.analysis.status}`;
                iupHotspotCount++;
            }
            else {
                hotspot.insideIup = false;
            }
        }
        console.log(`Terdeteksi ${iupHotspotCount} titik hotspot berada di dalam Kawasan IUP.`);
        // 4. Batch Write to Firestore (validated_hotspots)
        const collectionRef = db.collection('validated_hotspots');
        const now = admin.firestore.Timestamp.now();
        const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
        // 4.1. Clean up old records (older than 48h)
        const oldDocsSnapshot = await collectionRef.where('expiresAt', '<=', now.toDate()).get();
        const stagnantDocsSnapshot = await collectionRef.where('analysis.last_updated_at', '<', twoDaysAgo.toISOString()).get();
        const docsToDelete = new Map();
        oldDocsSnapshot.docs.forEach(doc => docsToDelete.set(doc.id, doc.ref));
        stagnantDocsSnapshot.docs.forEach(doc => docsToDelete.set(doc.id, doc.ref));
        if (docsToDelete.size > 0) {
            console.log(`Menghapus ${docsToDelete.size} dokumen kadaluarsa atau stagnan pada validated_hotspots...`);
            const deleteBatch = db.batch();
            docsToDelete.forEach(ref => deleteBatch.delete(ref));
            await deleteBatch.commit();
        }
        // Fetch remaining active hotspots to match against
        const activeHotspotsSnapshot = await collectionRef.get();
        const activeHotspots = activeHotspotsSnapshot.docs.map(d => ({ id: d.id, data: d.data() }));
        // 4.2. Insert New / Update Existing Validated Hotspots
        let batch = db.batch();
        let operationCounter = 0;
        let batchCount = 0;
        const chunkSize = 10;
        for (let i = 0; i < clusteredHotspots.length; i += chunkSize) {
            const chunk = clusteredHotspots.slice(i, i + chunkSize);
            await Promise.all(chunk.map(async (hotspot) => {
                var _a, _b, _c, _d, _e;
                // Always do reverse geocoding to get detailed address
                if (!hotspot.location || hotspot.location.startsWith('Lat:')) {
                    const locDetails = await reverseGeocode(hotspot.centroid.latitude, hotspot.centroid.longitude);
                    hotspot.location = locDetails.formatted_address;
                    hotspot.jalan = locDetails.jalan;
                    hotspot.desa = locDetails.desa;
                    hotspot.kecamatan = locDetails.kecamatan;
                    hotspot.kabupaten = locDetails.kabupaten;
                    hotspot.provinsi = locDetails.provinsi;
                }
                // Spatial Matching (2km radius)
                let matchedActiveDoc = null;
                let minDistance = 2.0;
                for (const ah of activeHotspots) {
                    const ahLat = (_b = (_a = ah.data.centroid) === null || _a === void 0 ? void 0 : _a.latitude) !== null && _b !== void 0 ? _b : ah.data.latitude;
                    const ahLng = (_d = (_c = ah.data.centroid) === null || _c === void 0 ? void 0 : _c.longitude) !== null && _d !== void 0 ? _d : ah.data.longitude;
                    if (ahLat == null || ahLng == null)
                        continue;
                    const dist = turf.distance(turf.point([ahLng, ahLat]), turf.point([hotspot.centroid.longitude, hotspot.centroid.latitude]), { units: 'kilometers' });
                    if (dist < minDistance) {
                        minDistance = dist;
                        matchedActiveDoc = ah;
                    }
                }
                if (matchedActiveDoc) {
                    // Update existing document safely
                    const docRef = collectionRef.doc(matchedActiveDoc.id);
                    const existingAnalysis = matchedActiveDoc.data.analysis || {};
                    let updatedStatus = existingAnalysis.status || hotspot.analysis.status;
                    // Only overwrite if it was Unverified AND system score increased to high confidence
                    if (((_e = existingAnalysis.status) === null || _e === void 0 ? void 0 : _e.toLowerCase().includes('unverified')) && hotspot.analysis.system_confidence_score >= 80) {
                        updatedStatus = hotspot.analysis.status;
                    }
                    const updateData = Object.assign(Object.assign({}, hotspot), { id: matchedActiveDoc.id, createdAt: matchedActiveDoc.data.createdAt, analysis: Object.assign(Object.assign({}, hotspot.analysis), { status: updatedStatus, first_detected_at: existingAnalysis.first_detected_at || hotspot.analysis.first_detected_at }) });
                    // Keep existing IUP info if it was manually set or lost
                    if (matchedActiveDoc.data.insideIup && !hotspot.insideIup) {
                        updateData.insideIup = matchedActiveDoc.data.insideIup;
                        updateData.iupName = matchedActiveDoc.data.iupName;
                        updateData.iupKomoditas = matchedActiveDoc.data.iupKomoditas;
                        updateData.iupTahapan = matchedActiveDoc.data.iupTahapan;
                        updateData.name = matchedActiveDoc.data.name;
                        updateData.subType = matchedActiveDoc.data.subType;
                    }
                    batch.update(docRef, updateData);
                }
                else {
                    // Create new document with auto ID to prevent collisions
                    const docRef = collectionRef.doc();
                    hotspot.id = docRef.id;
                    batch.set(docRef, hotspot);
                }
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
    }
    catch (error) {
        console.error('Fatal error dalam Spatial Engine:', error);
    }
});
//# sourceMappingURL=index.js.map