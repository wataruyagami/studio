import { NextResponse } from 'next/server';

type ReverseGeoResult = {
  desa: string;
  kecamatan: string;
  kabupaten: string;
  provinsi: string;
  displayName?: string;
};

const cache = new Map<string, ReverseGeoResult>();
let googleGeocodingBlocked = false;

async function fetchNominatim(lat: string, lng: string): Promise<ReverseGeoResult | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&accept-language=id`,
      {
        headers: {
          'User-Agent': 'SENTINEL-Reskukar-Local/1.0',
        },
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};
    const desa =
      addr.village ||
      addr.suburb ||
      addr.hamlet ||
      addr.neighbourhood ||
      addr.quarter ||
      '-';
    const kecamatan =
      addr.subdistrict ||
      addr.city_district ||
      addr.district ||
      addr.town ||
      addr.municipality ||
      '-';
    const kabupaten =
      addr.regency ||
      addr.county ||
      addr.city ||
      '-';
    const provinsi = addr.state || '-';

    return {
      desa,
      kecamatan,
      kabupaten,
      provinsi,
      displayName: data?.display_name || '',
    };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  if (!lat || !lng) {
    return NextResponse.json({ error: 'Parameter lat dan lng wajib diisi' }, { status: 400 });
  }

  const cacheKey = `${parseFloat(lat).toFixed(4)}_${parseFloat(lng).toFixed(4)}`;
  if (cache.has(cacheKey)) {
    return NextResponse.json(cache.get(cacheKey));
  }

  let result: ReverseGeoResult | null = null;

  // 1. Try Google Geocoding API if not known blocked
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (apiKey && !googleGeocodingBlocked) {
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(lat)},${encodeURIComponent(lng)}&key=${apiKey}&language=id`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'REQUEST_DENIED') {
          googleGeocodingBlocked = true;
        } else if (data.status === 'OK' && data.results?.length > 0) {
          const components = data.results[0].address_components || [];
          let desa = '-';
          let kecamatan = '-';
          let kabupaten = '-';
          let provinsi = '-';
          for (const component of components) {
            const types = component.types || [];
            if (
              types.includes('administrative_area_level_4') ||
              types.includes('locality') ||
              types.includes('sublocality_level_1') ||
              types.includes('sublocality')
            ) {
              desa = component.long_name;
            }
            if (types.includes('administrative_area_level_3')) kecamatan = component.long_name;
            if (types.includes('administrative_area_level_2')) kabupaten = component.long_name;
            if (types.includes('administrative_area_level_1')) provinsi = component.long_name;
          }
          result = {
            desa,
            kecamatan,
            kabupaten,
            provinsi,
            displayName: data.results[0].formatted_address,
          };
        }
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Free OpenStreetMap Nominatim fallback
  if (!result) {
    result = await fetchNominatim(lat, lng);
  }

  // 3. Final fallback
  if (!result) {
    result = {
      desa: '-',
      kecamatan: '-',
      kabupaten: '-',
      provinsi: '-',
      displayName: `Lat: ${lat}, Lng: ${lng}`,
    };
  }

  if (cache.size > 2000) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(cacheKey, result);

  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
