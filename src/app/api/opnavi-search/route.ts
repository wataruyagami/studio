import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface OpnaviPlaceResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

const searchCache = new Map<string, OpnaviPlaceResult[]>();

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') || '').trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] }, { status: 200 });
  }

  const cacheKey = q.toLowerCase();
  if (searchCache.has(cacheKey)) {
    return NextResponse.json(
      { results: searchCache.get(cacheKey) },
      { headers: { 'Cache-Control': 'public, max-age=3600' } }
    );
  }

  const opnaviKey =
    process.env.OPNAVI_WEB_SERVICE_KEY || '02473889e262cbd4a895540d9b89a57c';

  try {
    const url = `https://sg-restapi.opnavi.com/v3/place/text?key=${encodeURIComponent(
      opnaviKey
    )}&keywords=${encodeURIComponent(q)}&offset=6&output=json`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      return NextResponse.json({ results: [] }, { status: 200 });
    }

    const data = await res.json();
    const pois: any[] = Array.isArray(data?.pois) ? data.pois : [];
    const results: OpnaviPlaceResult[] = [];

    for (const poi of pois) {
      const locStr = typeof poi?.location === 'string' ? poi.location : '';
      const [lngStr, latStr] = locStr.split(',');
      const lng = parseFloat(lngStr);
      const lat = parseFloat(latStr);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const addrParts = [
        typeof poi.address === 'string' ? poi.address : '',
        typeof poi.adname === 'string' ? poi.adname : '',
        typeof poi.cityname === 'string' ? poi.cityname : '',
        typeof poi.pname === 'string' ? poi.pname : '',
      ].filter((v) => v && v.trim() !== '');

      results.push({
        id: String(poi.id || `${lat}_${lng}`),
        name: String(poi.name || q),
        address: addrParts.join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        lat,
        lng,
      });
    }

    if (searchCache.size > 300) {
      const first = searchCache.keys().next().value;
      if (first) searchCache.delete(first);
    }
    searchCache.set(cacheKey, results);

    return NextResponse.json(
      { results },
      { headers: { 'Cache-Control': 'public, max-age=3600' } }
    );
  } catch {
    return NextResponse.json({ results: [] }, { status: 200 });
  }
}
