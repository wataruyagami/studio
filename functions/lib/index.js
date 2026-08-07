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
exports.fetchNasaHotspots = void 0;
const functions = __importStar(require("firebase-functions/v2"));
const admin = __importStar(require("firebase-admin"));
const axios_1 = __importDefault(require("axios"));
const sync_1 = require("csv-parse/sync");
const dotenv = __importStar(require("dotenv"));
dotenv.config();
admin.initializeApp();
const db = admin.firestore();
// API Key NASA FIRMS
const NASA_FIRMS_API_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const DAYS = 2; // Mengambil data 48 jam terakhir
const SATELLITE_SOURCES = [
    'MODIS_NRT',
    'VIIRS_SNPP_NRT',
    'VIIRS_NOAA20_NRT',
    'VIIRS_NOAA21_NRT'
];
const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
async function reverseGeocode(lat, lng) {
    if (!GOOGLE_MAPS_API_KEY)
        return 'Lokasi tidak diketahui';
    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
        const res = await axios_1.default.get(url);
        if (res.data.status === 'OK' && res.data.results.length > 0) {
            const result = res.data.results[0];
            const addressComponents = result.address_components;
            let kecamatan = '';
            let kabupaten = '';
            for (const component of addressComponents) {
                if (component.types.includes('administrative_area_level_3')) {
                    kecamatan = component.long_name;
                }
                if (component.types.includes('administrative_area_level_2')) {
                    kabupaten = component.long_name;
                }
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
exports.fetchNasaHotspots = functions.scheduler.onSchedule({ schedule: 'every 60 minutes', timeoutSeconds: 300 }, async (event) => {
    try {
        console.log('Mulai mengambil data hotspot dari semua satelit NASA FIRMS...');
        let allRecords = [];
        // 1. Fetch CSV data from all sources using Bounding Box for Kaltim
        const BBOX = '113.8,-2.5,119.5,2.5'; // Kalimantan Timur BBOX
        for (const source of SATELLITE_SOURCES) {
            try {
                console.log(`Mengambil data dari ${source} dengan BBOX ${BBOX}...`);
                const endpoint = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${NASA_FIRMS_API_KEY}/${source}/${BBOX}/${DAYS}`;
                const response = await axios_1.default.get(endpoint);
                const csvData = response.data;
                if (csvData) {
                    const records = (0, sync_1.parse)(csvData, {
                        columns: true,
                        skip_empty_lines: true
                    });
                    allRecords = allRecords.concat(records);
                    console.log(`Berhasil mengambil ${records.length} titik panas dari ${source}.`);
                }
            }
            catch (err) {
                console.error(`Gagal mengambil data dari ${source}:`, err.message);
            }
        }
        console.log(`Total titik panas mentah terkumpul: ${allRecords.length}`);
        // 3. Filter data strictly to East Kalimantan bounds (minLng: 113.8, maxLng: 119.5, minLat: -2.5, maxLat: 2.5)
        const filteredRecords = allRecords.filter((rec) => {
            const lat = parseFloat(rec.latitude);
            const lng = parseFloat(rec.longitude);
            if (isNaN(lat) || isNaN(lng))
                return false;
            return lng >= 113.8 && lng <= 119.5 && lat >= -2.5 && lat <= 2.5;
        });
        console.log(`Menyiapkan ${filteredRecords.length} titik panas Kalimantan Timur untuk diunggah ke Firestore.`);
        if (filteredRecords.length === 0) {
            console.log('Tidak ada data hotspot untuk diproses.');
            return;
        }
        // 4. Batch Write to Firestore
        const collectionRef = db.collection('hotspots_nasa');
        let batch = db.batch();
        let operationCounter = 0;
        let batchCount = 0;
        // Process in chunks to avoid overwhelming the Geocoding API and to handle async properly
        const chunkSize = 10;
        for (let i = 0; i < filteredRecords.length; i += chunkSize) {
            const chunk = filteredRecords.slice(i, i + chunkSize);
            await Promise.all(chunk.map(async (record) => {
                const lat = parseFloat(record.latitude);
                const lng = parseFloat(record.longitude);
                const acq_date = record.acq_date;
                const acq_time = record.acq_time;
                // Kaltim BBOX cukup kecil, aman menggunakan Reverse Geocoding
                const locationName = await reverseGeocode(lat, lng);
                // const locationName = `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`;
                const docId = `${lat}_${lng}_${acq_date}_${acq_time}`.replace(/[\.\-]/g, '_');
                const docRef = collectionRef.doc(docId);
                const hotspotData = {
                    id: docId,
                    name: `Titik Panas (Satelit NASA)`,
                    subType: `Confidence: ${record.confidence}`,
                    latitude: lat,
                    longitude: lng,
                    brightness: parseFloat(record.brightness),
                    confidence: record.confidence, // nominal, low, high
                    acq_date: acq_date,
                    acq_time: acq_time,
                    satellite: record.satellite,
                    location: locationName,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                };
                batch.set(docRef, hotspotData, { merge: true });
                operationCounter++;
            }));
            if (operationCounter >= 400) {
                await batch.commit();
                console.log(`Batch ${++batchCount} committed.`);
                batch = db.batch();
                operationCounter = 0;
            }
        }
        if (operationCounter > 0) {
            await batch.commit();
            console.log(`Final batch committed.`);
        }
        console.log('Selesai memproses dan menyimpan data hotspot NASA dengan Reverse Geocoding.');
    }
    catch (error) {
        console.error('Error saat mengambil atau memproses data NASA FIRMS:', error);
    }
});
//# sourceMappingURL=index.js.map