import { NextResponse } from 'next/server';
import { parse } from 'csv-parse/sync';
import zlib from 'zlib';

const NASA_FIRMS_API_KEY = '26222161c7f9afa5917b34f92e2ffd4f';
const DAYS = 1;

const DEFAULT_KMZ_URL = "https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/data%20hotspot%20(07082026_054908).kmz?alt=media";

const SATELLITE_SOURCES = [
    'MODIS_NRT',
    'VIIRS_SNPP_NRT',
    'VIIRS_NOAA20_NRT',
    'VIIRS_NOAA21_NRT'
];

export const revalidate = 0; // Disable cache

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

/**
 * Extracts doc.kml from a KMZ buffer using Zip local file headers and zlib.
 */
function unzipKmlFromKmz(buffer: Buffer): string | null {
    let pos = 0;
    while (pos < buffer.length - 30) {
        if (buffer[pos] === 0x50 && buffer[pos + 1] === 0x4b && buffer[pos + 2] === 0x03 && buffer[pos + 3] === 0x04) {
            const method = buffer.readUInt16LE(pos + 8);
            const compSize = buffer.readUInt32LE(pos + 18);
            const fileNameLen = buffer.readUInt16LE(pos + 26);
            const extraLen = buffer.readUInt16LE(pos + 28);
            const fileName = buffer.toString('utf8', pos + 30, pos + 30 + fileNameLen);
            const dataStart = pos + 30 + fileNameLen + extraLen;
            const compData = buffer.subarray(dataStart, dataStart + compSize);

            if (fileName.endsWith('.kml')) {
                const decomp = method === 8 ? zlib.inflateRawSync(compData) : compData;
                return decomp.toString('utf8');
            }
        }
        pos++;
    }
    return null;
}

/**
 * Parses Placemark entries from KML text.
 */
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
        const sumber = getField('Sumber') || 'KMZ NASA';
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

/**
 * Deduplicates exact nearby points within ~0.003 degrees (~300m) while preserving exact real GPS coordinates.
 */
function formatConfidence(conf: any): 'High' | 'Medium' | 'Low' {
    if (conf == null) return 'Medium';
    const confStr = String(conf).trim().toLowerCase();
    const num = Number(confStr);
    if (!isNaN(num)) {
        if (num >= 80) return 'High';
        if (num >= 40) return 'Medium';
        return 'Low';
    }
    if (confStr.includes('h') || confStr === 'high') return 'High';
    if (confStr.includes('l') || confStr === 'low') return 'Low';
    return 'Medium'; // default 'n' or 'nominal' or 'm' or 'medium'
}

function mergeNearbyHotspots(rawItems: HotspotRawItem[], thresholdDeg = 0.003) {
    const clusters: Array<{
        id: string;
        latitude: number;
        longitude: number;
        confidence: string;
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

    for (const item of rawItems) {
        let matchedCluster = null;

        for (const c of clusters) {
            const dist = Math.sqrt(Math.pow(c.latitude - item.latitude, 2) + Math.pow(c.longitude - item.longitude, 2));
            if (dist <= thresholdDeg) {
                matchedCluster = c;
                break;
            }
        }

        if (matchedCluster) {
            matchedCluster.mergedPoints.push(item);

            if (item.satellite) matchedCluster.sources.add(item.satellite);

            // Confidence priority: High (3) > Medium (2) > Low (1)
            const confRank: Record<string, number> = { 'High': 3, 'Medium': 2, 'Low': 1 };
            const itemConf = formatConfidence(item.confidence);
            const currentConf = formatConfidence(matchedCluster.confidence);
            if ((confRank[itemConf] || 1) > (confRank[currentConf] || 1)) {
                matchedCluster.confidence = itemConf;
            }

            // Prefer rich administrative location
            if (item.location && !item.location.startsWith('Lat:') && matchedCluster.location.startsWith('Lat:')) {
                matchedCluster.location = item.location;
            }
            if (item.desa && !matchedCluster.desa) matchedCluster.desa = item.desa;
            if (item.kecamatan && !matchedCluster.kecamatan) matchedCluster.kecamatan = item.kecamatan;
            if (item.kabupaten && !matchedCluster.kabupaten) matchedCluster.kabupaten = item.kabupaten;
            if (item.provinsi && !matchedCluster.provinsi) matchedCluster.provinsi = item.provinsi;

            if (item.frp != null && (matchedCluster.frp == null || item.frp > matchedCluster.frp)) {
                matchedCluster.frp = item.frp;
            }
            if (item.brightness != null && (matchedCluster.brightness == null || item.brightness > matchedCluster.brightness)) {
                matchedCluster.brightness = item.brightness;
            }
            if (!matchedCluster.instrument && item.instrument) {
                matchedCluster.instrument = item.instrument;
            }
            if (!matchedCluster.daynight && item.daynight) {
                matchedCluster.daynight = item.daynight;
            }
        } else {
            const initialSources = new Set<string>();
            if (item.satellite) initialSources.add(item.satellite);

            clusters.push({
                id: item.id,
                latitude: item.latitude,
                longitude: item.longitude,
                confidence: formatConfidence(item.confidence),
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

    return clusters.map(c => {
        const sourcesArr = Array.from(c.sources);
        const sourceStr = sourcesArr.length > 0 ? sourcesArr.join(', ') : 'NASA Satellite';
        const isMulti = c.mergedPoints.length > 1;

        const hasKmz = c.mergedPoints.some(p => p.isKmz || (p.satellite && p.satellite.includes('KMZ')));
        const hasSatellite = c.mergedPoints.some(p => !p.isKmz && (p.satellite && !p.satellite.includes('KMZ')));

        const formattedConf = formatConfidence(c.confidence);

        return {
            id: c.id,
            name: isMulti ? `Titik Panas (${c.mergedPoints.length} Deteksi)` : `Titik Panas (${sourceStr})`,
            subType: `Confidence: ${formattedConf}`,
            latitude: c.latitude,
            longitude: c.longitude,
            brightness: c.brightness ?? null,
            confidence: formattedConf,
            acq_date: c.acq_date || new Date().toISOString().slice(0, 10),
            acq_time: c.acq_time || '',
            satellite: sourceStr,
            instrument: c.instrument || 'VIIRS/MODIS',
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
            hasKmz,
            hasSatellite: hasSatellite || !hasKmz,
            createdAt: new Date().toISOString(),
        };
    });
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const daysParam = searchParams.get('days') || String(DAYS);
        const limitDays = Math.min(Math.max(parseInt(daysParam, 10) || 1, 1), 10);
        const areaParam = (searchParams.get('area') || 'kukar').toLowerCase();
        const kmzUrlParam = searchParams.get('kmzUrl') || DEFAULT_KMZ_URL;

        let areaTarget = '115.0,-1.5,117.8,1.35'; // Kutai Kartanegara complete regency bounds
        let bounds: { minLng: number; minLat: number; maxLng: number; maxLat: number } | null = {
            minLng: 115.0, minLat: -1.5, maxLng: 117.8, maxLat: 1.35
        };

        if (areaParam === 'kaltim') {
            areaTarget = '113.8,-2.5,119.5,2.5';
            bounds = { minLng: 113.8, minLat: -2.5, maxLng: 119.5, maxLat: 2.5 };
        } else if (areaParam === 'world' || areaParam === 'global') {
            areaTarget = 'world';
            bounds = null;
        } else if (areaParam === 'indonesia') {
            areaTarget = '95,-11,141,6';
            bounds = { minLng: 94, minLat: -11.5, maxLng: 141.5, maxLat: 6.5 };
        } else if (areaParam.includes(',')) {
            areaTarget = areaParam;
            const parts = areaParam.split(',').map(Number);
            if (parts.length === 4 && parts.every(n => !isNaN(n))) {
                bounds = { minLng: parts[0] - 0.5, minLat: parts[1] - 0.5, maxLng: parts[2] + 0.5, maxLat: parts[3] + 0.5 };
            }
        }

        let rawItems: HotspotRawItem[] = [];

        // 1. Fetch satellite sources from NASA FIRMS API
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
                    }) as any[];

                    for (const record of records) {
                        const lat = parseFloat(record.latitude);
                        const lng = parseFloat(record.longitude);
                        if (isNaN(lat) || isNaN(lng)) continue;
                        if (bounds && (lng < bounds.minLng || lng > bounds.maxLng || lat < bounds.minLat || lat > bounds.maxLat)) continue;

                        const acq_date = record.acq_date;
                        const acq_time = record.acq_time;
                        const docId = `${lat}_${lng}_${acq_date}_${acq_time}`.replace(/[\.\-]/g, '_');
                        const brightnessVal = record.brightness || record.bright_ti4 || record.bright_t31;
                        const frpVal = record.frp ? parseFloat(record.frp) : null;

                        rawItems.push({
                            id: docId,
                            latitude: lat,
                            longitude: lng,
                            confidence: record.confidence || 'n',
                            satellite: record.satellite || 'NASA',
                            instrument: record.instrument || (record.satellite?.includes('N') || record.satellite?.includes('V') ? 'VIIRS' : 'MODIS'),
                            acq_date: acq_date,
                            acq_time: acq_time,
                            frp: frpVal,
                            brightness: brightnessVal ? parseFloat(brightnessVal) : null,
                            daynight: record.daynight,
                            location: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
                        });
                    }
                }
            } catch (err: any) {
                console.error(`Gagal mengambil data dari ${source}:`, err.message);
            }
        }

        // 2. Fetch and parse KMZ data if provided
        if (kmzUrlParam) {
            try {
                const kmzRes = await fetch(kmzUrlParam, { cache: 'no-store' });
                if (kmzRes.ok) {
                    const arrayBuf = await kmzRes.arrayBuffer();
                    const buf = Buffer.from(arrayBuf);
                    const kmlText = unzipKmlFromKmz(buf);
                    if (kmlText) {
                        const kmzPoints = parseKmzPlacemarks(kmlText);
                        // Filter KMZ points by area bounds if bounds exist
                        const filteredKmz = bounds ? kmzPoints.filter(p => p.longitude >= bounds!.minLng && p.longitude <= bounds!.maxLng && p.latitude >= bounds!.minLat && p.latitude <= bounds!.maxLat) : kmzPoints;
                        rawItems = rawItems.concat(filteredKmz);
                    }
                }
            } catch (kmzErr: any) {
                console.error('Gagal mengambil/mengurai KMZ data:', kmzErr.message);
            }
        }

        // 3. Perform exact coordinate deduplication (~300m radius)
        const mergedHotspots = mergeNearbyHotspots(rawItems, 0.003);

        const responsePayload = JSON.stringify({ hotspots: mergedHotspots });
        const etag = `W/"${Buffer.from(responsePayload).length}_${mergedHotspots.length}"`;

        const clientEtag = request.headers.get('if-none-match');
        if (clientEtag === etag) {
            return new NextResponse(null, {
                status: 304,
                headers: {
                    'ETag': etag,
                    'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
                },
            });
        }

        return new NextResponse(responsePayload, {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'ETag': etag,
                'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600',
            },
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
