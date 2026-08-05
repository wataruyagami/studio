import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import axios from 'axios';
import { parse } from 'csv-parse/sync';
import * as dotenv from 'dotenv';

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

async function reverseGeocode(lat: number, lng: number): Promise<string> {
    if (!GOOGLE_MAPS_API_KEY) return 'Lokasi tidak diketahui';
    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}`;
        const res = await axios.get(url);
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
            if (kecamatan && kabupaten) return `Kec. ${kecamatan}, ${kabupaten}`;
            if (kabupaten) return kabupaten;
            return result.formatted_address;
        }
    } catch (e) {
        console.error('Geocoding error:', e);
    }
    return `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`;
}

export const fetchNasaHotspots = functions.scheduler.onSchedule(
    { schedule: '0 */3 * * *', timeoutSeconds: 300 }, 
    async (event) => {
    try {
        console.log('Mulai mengambil data hotspot dari semua satelit NASA FIRMS...');
        
        let allRecords: any[] = [];

        // 1. Fetch CSV data from all sources using Bounding Box for Kaltim
        const BBOX = '114,-2,119,2'; // Kalimantan Timur BBOX

        for (const source of SATELLITE_SOURCES) {
            try {
                console.log(`Mengambil data dari ${source} dengan BBOX ${BBOX}...`);
                const endpoint = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${NASA_FIRMS_API_KEY}/${source}/${BBOX}/${DAYS}`;
                const response = await axios.get(endpoint);
                const csvData = response.data;
                
                if (csvData) {
                    const records = parse(csvData, {
                        columns: true,
                        skip_empty_lines: true
                    });
                    allRecords = allRecords.concat(records);
                    console.log(`Berhasil mengambil ${records.length} titik panas dari ${source}.`);
                }
            } catch (err: any) {
                console.error(`Gagal mengambil data dari ${source}:`, err.message);
            }
        }

        console.log(`Total titik panas terkumpul dari seluruh Indonesia: ${allRecords.length}`);

        // 3. (Opsional) Filter dihapus karena pengguna meminta seluruh Indonesia.
        // Jika data terlalu besar (misal > 10.000 titik), Firestore batch write bisa memakan waktu lama.
        const filteredRecords = allRecords;

        console.log(`Menyiapkan ${filteredRecords.length} titik panas untuk diunggah ke Firestore.`);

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
            
            await Promise.all(chunk.map(async (record: any) => {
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
    } catch (error) {
        console.error('Error saat mengambil atau memproses data NASA FIRMS:', error);
    }
});
