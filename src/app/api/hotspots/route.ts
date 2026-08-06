import { NextResponse } from 'next/server';
import { parse } from 'csv-parse/sync';

// API Key NASA FIRMS (from existing function)
const NASA_FIRMS_API_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const DAYS = 1;

const SATELLITE_SOURCES = [
    'MODIS_NRT',
    'VIIRS_SNPP_NRT',
    'VIIRS_NOAA20_NRT',
    'VIIRS_NOAA21_NRT'
];

export const revalidate = 0; // Disable cache

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const daysParam = searchParams.get('days') || String(DAYS);
        const limitDays = Math.min(Math.max(parseInt(daysParam, 10) || 1, 1), 10);
        const areaParam = (searchParams.get('area') || 'kaltim').toLowerCase();

        let areaTarget = '114,-2,119,2'; // Default Kaltim
        if (areaParam === 'world' || areaParam === 'global') {
            areaTarget = 'world';
        } else if (areaParam === 'indonesia') {
            areaTarget = '95,-11,141,6';
        } else if (areaParam.includes(',')) {
            areaTarget = areaParam;
        }

        let allRecords: any[] = [];

        // Fetch satellite sources
        for (const source of SATELLITE_SOURCES) {
            try {
                const endpoint = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${NASA_FIRMS_API_KEY}/${source}/${areaTarget}/${limitDays}`;
                const response = await fetch(endpoint, { cache: 'no-store' });
                if (!response.ok) continue;
                
                const csvData = await response.text();
                
                if (csvData) {
                    const records = parse(csvData, {
                        columns: true,
                        skip_empty_lines: true
                    });
                    allRecords = allRecords.concat(records);
                }
            } catch (err: any) {
                console.error(`Gagal mengambil data dari ${source}:`, err.message);
            }
        }


        // Filter sudah dilakukan oleh NASA API via BBOX, tidak perlu filter lokal
        const filteredRecords = allRecords;

        // Format to match what the dashboard expects
        const hotspotsData = filteredRecords.map((record: any) => {
            const lat = parseFloat(record.latitude);
            const lng = parseFloat(record.longitude);
            const acq_date = record.acq_date;
            const acq_time = record.acq_time;
            
            const docId = `${lat}_${lng}_${acq_date}_${acq_time}`.replace(/[\.\-]/g, '_');
            
            // Format time as HH:MM
            const hour = acq_time.length >= 2 ? acq_time.substring(0, 2) : '00';
            const min = acq_time.length >= 4 ? acq_time.substring(2, 4) : '00';
            
            const brightnessVal = record.brightness || record.bright_ti4 || record.bright_t31;
            const frpVal = record.frp ? parseFloat(record.frp) : null;

            return {
                id: docId,
                name: `Titik Panas (${record.satellite || 'NASA'})`,
                subType: `Confidence: ${record.confidence}`,
                latitude: lat,
                longitude: lng,
                brightness: brightnessVal ? parseFloat(brightnessVal) : null,
                confidence: record.confidence,
                acq_date: acq_date,
                acq_time: acq_time,
                satellite: record.satellite,
                instrument: record.instrument || (record.satellite?.includes('N') || record.satellite?.includes('V') ? 'VIIRS' : 'MODIS'),
                frp: frpVal,
                daynight: record.daynight,
                scan: record.scan ? parseFloat(record.scan) : null,
                track: record.track ? parseFloat(record.track) : null,
                location: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
                createdAt: new Date(`${acq_date}T${hour}:${min}:00Z`).toISOString(),
            };
        });

        return NextResponse.json({ hotspots: hotspotsData });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

