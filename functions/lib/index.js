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
// ----------------------------------------------------------------------
// Geocoding Helper
// ----------------------------------------------------------------------
async function reverseGeocode(lat, lng) {
    if (!GOOGLE_MAPS_API_KEY)
        return 'Lokasi tidak diketahui';
    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
        const res = await axios_1.default.get(url);
        if (res.data.status === 'OK' && res.data.results.length > 0) {
            const result = res.data.results[0];
            let kecamatan = '';
            let kabupaten = '';
            for (const component of result.address_components) {
                if (component.types.includes('administrative_area_level_3'))
                    kecamatan = component.long_name;
                if (component.types.includes('administrative_area_level_2'))
                    kabupaten = component.long_name;
            }
            if (kecamatan && kabupaten)
                return `Kec. ${kecamatan}, ${kabupaten}`;
            if (kabupaten)
                return kabupaten;
            return result.formatted_address;
        }
    }
    catch (e) {
        console.error('Geocoding error:', e);
    }
    return `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`;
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
// Turf.js Clustering & Cross-Satellite Overlap Validation
// ----------------------------------------------------------------------
function normalizeConfidence(conf) {
    if (conf == null)
        return 50; // default medium
    const confStr = String(conf).trim().toLowerCase();
    const num = Number(confStr);
    if (!isNaN(num)) {
        return num; // 0-100%
    }
    if (confStr.includes('h') || confStr === 'high')
        return 90;
    if (confStr.includes('l') || confStr === 'low')
        return 20;
    return 50; // medium/nominal
}
function spatialClusterAndValidate(rawItems, radiusKm = 1.0) {
    const clusters = [];
    for (const item of rawItems) {
        let matchedCluster = null;
        // Turf.js spatial match
        for (const c of clusters) {
            const dist = turf.distance(turf.point([c.longitude, c.latitude]), turf.point([item.longitude, item.latitude]), { units: 'kilometers' });
            if (dist <= radiusKm) {
                matchedCluster = c;
                break;
            }
        }
        const itemConfScore = normalizeConfidence(item.confidence);
        if (matchedCluster) {
            matchedCluster.mergedPoints.push(item);
            if (item.satellite)
                matchedCluster.sources.add(item.satellite);
            // Update highest base confidence
            if (itemConfScore > matchedCluster.baseConfidenceScore) {
                matchedCluster.baseConfidenceScore = itemConfScore;
            }
            // Keep richer location data
            if (item.location && !item.location.startsWith('Lat:') && matchedCluster.location.startsWith('Lat:')) {
                matchedCluster.location = item.location;
            }
            if (item.desa && !matchedCluster.desa)
                matchedCluster.desa = item.desa;
            if (item.kecamatan && !matchedCluster.kecamatan)
                matchedCluster.kecamatan = item.kecamatan;
            // Retain max FRP and brightness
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
                baseConfidenceScore: itemConfScore,
                finalConfidenceScore: itemConfScore,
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
    // Confidence Calculation: Increase by +20% for each additional distinct satellite source that overlaps. Max 100%.
    return clusters.map(c => {
        var _a, _b;
        const uniqueSourcesCount = c.sources.size;
        let score = c.baseConfidenceScore;
        if (uniqueSourcesCount > 1) {
            score += (uniqueSourcesCount - 1) * 20;
        }
        c.finalConfidenceScore = Math.min(100, Math.max(0, score)); // clamp 0-100
        const sourcesArr = Array.from(c.sources);
        const sourceStr = sourcesArr.length > 0 ? sourcesArr.join(', ') : 'NASA Satellite';
        const isMulti = c.mergedPoints.length > 1;
        let confLabel = 'Medium';
        if (c.finalConfidenceScore >= 80)
            confLabel = 'High';
        else if (c.finalConfidenceScore < 40)
            confLabel = 'Low';
        return {
            id: c.id,
            name: isMulti ? `Titik Panas (${c.mergedPoints.length} Deteksi)` : `Titik Panas (${sourceStr})`,
            subType: `Confidence: ${c.finalConfidenceScore}% (${confLabel})`,
            latitude: c.latitude,
            longitude: c.longitude,
            brightness: (_a = c.brightness) !== null && _a !== void 0 ? _a : null,
            confidence: confLabel,
            confidenceScore: c.finalConfidenceScore,
            acq_date: c.acq_date || new Date().toISOString().slice(0, 10),
            acq_time: c.acq_time || '',
            satellite: sourceStr,
            instrument: c.instrument || 'VIIRS/MODIS',
            frp: (_b = c.frp) !== null && _b !== void 0 ? _b : null,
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
            // We store expiration date to easily query and delete old records
            expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000)
        };
    });
}
// ----------------------------------------------------------------------
// Scheduled Engine
// ----------------------------------------------------------------------
exports.processSpatialHotspots = functions.scheduler.onSchedule({ schedule: 'every 60 minutes', timeoutSeconds: 540, memory: '1GiB' }, async (event) => {
    try {
        console.log('Mulai Spatial Engine: Menarik data satelit, clustering, & validasi...');
        let allRecords = [];
        // 1. Fetch NASA FIRMS
        for (const source of SATELLITE_SOURCES) {
            try {
                console.log(`Mengambil data NASA dari ${source}...`);
                const endpoint = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${NASA_FIRMS_API_KEY}/${source}/${BBOX_STRING}/${DAYS}`;
                const response = await axios_1.default.get(endpoint);
                const csvData = response.data;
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
                        // Brightness filter: Ignore extremely low confidence/radiance if needed
                        allRecords.push({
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
            }
            catch (err) {
                console.error(`Gagal mengambil data NASA ${source}:`, err.message);
            }
        }
        // 2. Fetch Himawari / KMZ
        try {
            console.log('Mengambil data Himawari KMZ...');
            const kmzRes = await axios_1.default.get(DEFAULT_KMZ_URL, { responseType: 'arraybuffer' });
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
                const kmzPoints = parseKmzPlacemarks(kmlText);
                allRecords = allRecords.concat(kmzPoints);
            }
        }
        catch (err) {
            console.error('Gagal mengambil data KMZ Himawari:', err.message);
        }
        console.log(`Total titik panas mentah ditarik: ${allRecords.length}`);
        if (allRecords.length === 0) {
            console.log('Tidak ada data hotspot untuk diproses.');
            return;
        }
        // 3. Spatial Clustering & Validation (Turf.js)
        // Using 1.0 km radius (adjustable)
        const clusteredHotspots = spatialClusterAndValidate(allRecords, 1.0);
        console.log(`Setelah spatial clustering & overlap validation: ${clusteredHotspots.length} titik hotspot.`);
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
            await Promise.all(chunk.map(async (hotspot) => {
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
    }
    catch (error) {
        console.error('Fatal error dalam Spatial Engine:', error);
    }
});
//# sourceMappingURL=index.js.map