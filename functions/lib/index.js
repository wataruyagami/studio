"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchNasaHotspots = void 0;
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
const axios_1 = require("axios");
const sync_1 = require("csv-parse/sync");
const dotenv = require("dotenv");
dotenv.config();
admin.initializeApp();
const db = admin.firestore();
// API Key NASA FIRMS
const NASA_FIRMS_API_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const DAYS = 1;
// Endpoint for VIIRS SNPP NRT for Indonesia
const NASA_ENDPOINT = `https://firms.modaps.eosdis.nasa.gov/api/country/csv/${NASA_FIRMS_API_KEY}/VIIRS_SNPP_NRT/IDN/${DAYS}`;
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
exports.fetchNasaHotspots = functions.scheduler.onSchedule({ schedule: '0 */3 * * *', timeoutSeconds: 300 }, async (event) => {
    try {
        console.log('Mulai mengambil data hotspot dari NASA FIRMS API...');
        // 1. Fetch CSV data
        const response = await axios_1.default.get(NASA_ENDPOINT);
        const csvData = response.data;
        if (!csvData) {
            console.log('Tidak ada data yang dikembalikan dari NASA.');
            return;
        }
        // 2. Parse CSV
        const records = (0, sync_1.parse)(csvData, {
            columns: true,
            skip_empty_lines: true
        });
        console.log(`Berhasil mengambil ${records.length} titik panas dari seluruh Indonesia.`);
        // 3. Filter data for Kalimantan Timur / Kutai Kartanegara area (approximate Bounding Box)
        // Kukar/Kaltim approx bounds: Lat: -1.8 to 1.5, Lng: 115.0 to 118.0
        const MIN_LAT = -2.0;
        const MAX_LAT = 2.0;
        const MIN_LNG = 114.0;
        const MAX_LNG = 119.0;
        const filteredRecords = records.filter((record) => {
            const lat = parseFloat(record.latitude);
            const lng = parseFloat(record.longitude);
            return lat >= MIN_LAT && lat <= MAX_LAT && lng >= MIN_LNG && lng <= MAX_LNG;
        });
        console.log(`Terdapat ${filteredRecords.length} titik panas di area Kaltim/Kukar.`);
        if (filteredRecords.length === 0) {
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
                const locationName = await reverseGeocode(lat, lng);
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