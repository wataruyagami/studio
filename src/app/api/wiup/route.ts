import { NextResponse, NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

const WIUP_STORAGE_URL =
  'https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/WIUP_Indonesia.geojson?alt=media';

export const revalidate = 86400; // Cache on server for 24 hours

let cachedGeoJsonRaw: any = null;
let precomputedBboxes: Array<{ minLng: number; minLat: number; maxLng: number; maxLat: number }> = [];

const TARGET_PROVINCES = [
  'KALIMANTAN TIMUR',
  'KALIMANTAN SELATAN',
  'KALIMANTAN TENGAH',
  'KALTIM',
  'KALSEL',
  'KALTENG',
];

function isTargetKalimantanFeature(feature: any): boolean {
  const props = feature?.properties || {};
  const prov = String(
    props.nama_prov || props.provinsi || props.PROVINSI || props.NAMA_PROV || props.PROV || ''
  ).toUpperCase().trim();

  // If province attribute is not explicitly provided, retain it so data is not lost prematurely
  if (!prov || prov === '-') return true;

  return TARGET_PROVINCES.some((target) => prov.includes(target) || target.includes(prov));
}

function computeFeatureBbox(feature: any) {
  let minLng = Infinity,
    minLat = Infinity,
    maxLng = -Infinity,
    maxLat = -Infinity;

  function processCoords(coords: any) {
    if (!coords || !Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      const lng = coords[0];
      const lat = coords[1];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    } else {
      for (const item of coords) {
        processCoords(item);
      }
    }
  }

  if (feature?.geometry?.coordinates) {
    processCoords(feature.geometry.coordinates);
  }

  return { minLng, minLat, maxLng, maxLat };
}

function intersectsBbox(
  featBbox: { minLng: number; minLat: number; maxLng: number; maxLat: number },
  swLng: number,
  swLat: number,
  neLng: number,
  neLat: number
): boolean {
  return (
    featBbox.maxLng >= swLng &&
    featBbox.minLng <= neLng &&
    featBbox.maxLat >= swLat &&
    featBbox.minLat <= neLat
  );
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const bboxParam = searchParams.get('bbox');
    const modeParam = searchParams.get('mode');

    // Fetch and cache raw GeoJSON server-side if not loaded yet
    if (!cachedGeoJsonRaw) {
      const res = await fetch(WIUP_STORAGE_URL, {
        next: { revalidate: 86400 },
      });

      if (!res.ok) {
        return NextResponse.json(
          { error: `Failed to fetch WIUP GeoJSON: ${res.statusText}` },
          { status: res.status }
        );
      }

      const rawGeoJson = await res.json();
      const allFeatures = rawGeoJson?.features || [];

      // Filter features to retain ONLY Kalimantan Timur, Kalimantan Selatan & Kalimantan Tengah
      const filteredFeatures = allFeatures.filter((f: any) => isTargetKalimantanFeature(f));

      console.log(
        `Backend Filter: Retained ${filteredFeatures.length} / ${allFeatures.length} features for Kaltim, Kalsel & Kalteng.`
      );

      cachedGeoJsonRaw = {
        ...rawGeoJson,
        features: filteredFeatures,
      };

      // Pre-compute feature bounding boxes for sub-millisecond spatial queries
      precomputedBboxes = filteredFeatures.map((f: any) => computeFeatureBbox(f));
    }

    // Spatial Viewport Filtering if bbox is provided
    if (bboxParam && modeParam !== 'full') {
      const parts = bboxParam.split(',').map((v) => parseFloat(v.trim()));
      if (parts.length === 4 && !parts.some(isNaN)) {
        const [swLng, swLat, neLng, neLat] = parts;
        const features = cachedGeoJsonRaw?.features || [];

        const viewportFeatures = features.filter((_: any, idx: number) => {
          const featBbox = precomputedBboxes[idx];
          if (!featBbox || featBbox.minLng === Infinity) return true;
          return intersectsBbox(featBbox, swLng, swLat, neLng, neLat);
        });

        return NextResponse.json(
          {
            type: 'FeatureCollection',
            features: viewportFeatures,
            viewportBbox: [swLng, swLat, neLng, neLat],
            totalCount: features.length,
            renderedCount: viewportFeatures.length,
          },
          {
            status: 200,
            headers: {
              'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
              'Content-Type': 'application/json',
            },
          }
        );
      }
    }

    // Default mode: Return full FeatureCollection for Kaltim, Kalsel & Kalteng
    return NextResponse.json(cachedGeoJsonRaw, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
        'Content-Type': 'application/json',
        ETag: '"wiup_v1_cached"',
      },
    });
  } catch (error: any) {
    console.error('Error serving WIUP GeoJSON:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
