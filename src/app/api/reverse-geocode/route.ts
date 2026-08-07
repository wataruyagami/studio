import { NextResponse } from 'next/server';

// In-memory cache to avoid repeated requests for nearby coordinates
const cache = new Map<string, { desa: string; kecamatan: string; kabupaten: string; provinsi: string }>();

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');

    if (!lat || !lng) {
        return NextResponse.json({ error: 'Parameter lat dan lng wajib diisi' }, { status: 400 });
    }

    // Round to 4 decimal places (~11m precision) for cache key dedup
    const cacheKey = `${parseFloat(lat).toFixed(4)}_${parseFloat(lng).toFixed(4)}`;
    if (cache.has(cacheKey)) {
        return NextResponse.json(cache.get(cacheKey));
    }

    try {
        // Use Nominatim (OpenStreetMap) — has excellent Indonesian admin boundary data
        // zoom=16 returns village-level detail
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&format=json&zoom=16&addressdetails=1&accept-language=id`,
            {
                headers: {
                    'User-Agent': 'MasterReportReskukar/1.0 (hotspot-monitoring)',
                    'Accept-Language': 'id',
                },
                // Don't cache at fetch level — we manage our own cache
                cache: 'no-store',
            }
        );

        if (!res.ok) {
            throw new Error(`Nominatim returned ${res.status}`);
        }

        const data = await res.json();
        const address = data.address || {};

        // Map Nominatim address fields to Indonesian administrative levels:
        // Desa/Kelurahan = village, suburb, neighbourhood
        // Kecamatan = municipality, city_district, district  
        // Kabupaten/Kota = city, county, regency
        // Provinsi = state
        const result = {
            desa: address.village || address.suburb || address.neighbourhood || address.hamlet || '-',
            kecamatan: address.municipality || address.city_district || address.district || '-',
            kabupaten: address.city || address.county || address.regency || '-',
            provinsi: address.state || '-',
            displayName: data.display_name || '',
        };

        // Store in cache (cap at 2000 entries to prevent memory bloat)
        if (cache.size > 2000) {
            const firstKey = cache.keys().next().value;
            if (firstKey) cache.delete(firstKey);
        }
        cache.set(cacheKey, result);

        const etag = `W/"geo_${cacheKey}"`;
        const clientEtag = request.headers.get('if-none-match');
        if (clientEtag === etag) {
            return new NextResponse(null, {
                status: 304,
                headers: {
                    'ETag': etag,
                    'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
                },
            });
        }

        return NextResponse.json(result, {
            headers: {
                'ETag': etag,
                'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
            },
        });
    } catch (error: any) {
        console.error('Reverse geocode error:', error.message);
        // Return fallback defaults so the UI still renders
        return NextResponse.json({
            desa: '-',
            kecamatan: '-',
            kabupaten: '-',
            provinsi: '-',
        });
    }
}
