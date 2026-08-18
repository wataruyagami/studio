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
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
        if (!apiKey) {
            throw new Error('Google Maps API Key is missing');
        }

        const res = await fetch(
            `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(lat)},${encodeURIComponent(lng)}&key=${apiKey}&language=id`,
            {
                // Don't cache at fetch level — we manage our own cache
                cache: 'no-store',
            }
        );

        if (!res.ok) {
            throw new Error(`Google Maps API returned ${res.status}`);
        }

        const data = await res.json();
        
        if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
            throw new Error(`Google Maps API returned status: ${data.status}`);
        }

        let desa = '-';
        let kecamatan = '-';
        let kabupaten = '-';
        let provinsi = '-';
        let displayName = '';

        if (data.results && data.results.length > 0) {
            const addressComponents = data.results[0].address_components;
            displayName = data.results[0].formatted_address;

            for (const component of addressComponents) {
                const types = component.types;
                if (
                    types.includes('administrative_area_level_4') ||
                    types.includes('locality') ||
                    types.includes('sublocality_level_1') ||
                    types.includes('sublocality')
                ) {
                    desa = component.long_name;
                }
                if (types.includes('administrative_area_level_3')) {
                    kecamatan = component.long_name;
                }
                if (types.includes('administrative_area_level_2')) {
                    kabupaten = component.long_name;
                }
                if (types.includes('administrative_area_level_1')) {
                    provinsi = component.long_name;
                }
            }
        }

        const result = {
            desa,
            kecamatan,
            kabupaten,
            provinsi,
            displayName,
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
