import { NextResponse, NextRequest } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import {
  computeFeatureBbox,
  intersectsBbox,
  normalizeGeoJsonFeatureCollection,
  type FeatureBbox,
  type NormalizedFeatureCollection,
} from '@/lib/iup-geojson';

export const dynamic = 'force-dynamic';

function isAuthorizedMutation(request: NextRequest): boolean {
  const sessionCookie = request.cookies.get('session')?.value;
  if (sessionCookie) return true;
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return process.env.NODE_ENV !== 'production';
}

const WIUP_STORAGE_URL =
  'https://firebasestorage.googleapis.com/v0/b/studio-7050084680-2c4aa.firebasestorage.app/o/WIUP_Indonesia.geojson?alt=media';

const DATA_DIR = path.join(process.cwd(), 'public', 'data');
const CUSTOM_WIUP_PATH = path.join(DATA_DIR, 'wiup-custom.geojson');
const DEFAULT_WIUP_PATH = path.join(DATA_DIR, 'WIUP_Indonesia.geojson');

const TARGET_PROVINCES = [
  'KALIMANTAN TIMUR',
  'KALIMANTAN SELATAN',
  'KALIMANTAN TENGAH',
  'KALIMANTAN UTARA',
  'KALIMANTAN BARAT',
  'KALTIM',
  'KALSEL',
  'KALTENG',
  'KALTARA',
  'KALBAR',
];

let cachedGeoJsonRaw: NormalizedFeatureCollection | null = null;
let cachedGeoJsonString: string | null = null;
let cachedEtag: string | null = null;
let cachedSource: 'custom' | 'local' | 'remote' | null = null;
let precomputedBboxes: FeatureBbox[] = [];

function isTargetKalimantanFeature(feature: any): boolean {
  const props = feature?.properties || {};
  const prov = String(
    props.nama_prov || props.provinsi || props.PROVINSI || props.NAMA_PROV || props.PROV || ''
  )
    .toUpperCase()
    .trim();

  if (!prov || prov === '-') return true;
  return TARGET_PROVINCES.some((target) => prov.includes(target) || target.includes(prov));
}

function setGeoJsonCache(
  geojson: NormalizedFeatureCollection,
  source: 'custom' | 'local' | 'remote'
) {
  cachedGeoJsonRaw = geojson;
  cachedSource = source;
  precomputedBboxes = geojson.features.map((f) => computeFeatureBbox(f));
  cachedGeoJsonString = JSON.stringify({ ...geojson, source });
  cachedEtag = `W/"wiup-${source}-${geojson.features.length}-${cachedGeoJsonString.length}"`;
}

async function ensureGeoJsonLoaded(forceReload = false): Promise<NormalizedFeatureCollection> {
  if (cachedGeoJsonRaw && !forceReload) {
    return cachedGeoJsonRaw;
  }

  // 1. Check custom uploaded GeoJSON on disk first
  try {
    const customText = await fs.readFile(/*turbopackIgnore: true*/ CUSTOM_WIUP_PATH, 'utf8');
    const normalized = normalizeGeoJsonFeatureCollection(JSON.parse(customText));
    setGeoJsonCache(normalized, 'custom');
    return normalized;
  } catch {
    // Custom file not present
  }

  // 2. Load bundled local Kalimantan IUP GeoJSON
  try {
    const localText = await fs.readFile(/*turbopackIgnore: true*/ DEFAULT_WIUP_PATH, 'utf8');
    const normalized = normalizeGeoJsonFeatureCollection(JSON.parse(localText));
    setGeoJsonCache(normalized, 'local');
    return normalized;
  } catch {
    // Local bundled file not present
  }

  // 3. Fallback to remote Firebase Storage URL only if local files are unavailable
  const res = await fetch(WIUP_STORAGE_URL, {
    next: { revalidate: 86400 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch WIUP GeoJSON: ${res.status} ${res.statusText}`);
  }

  const remoteRaw = await res.json();
  const filtered = {
    ...remoteRaw,
    features: (remoteRaw?.features || []).filter((f: any) => isTargetKalimantanFeature(f)),
  };
  const normalized = normalizeGeoJsonFeatureCollection(filtered);
  setGeoJsonCache(normalized, 'remote');
  return normalized;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const bboxParam = searchParams.get('bbox');
    const modeParam = searchParams.get('mode');
    const refreshParam = searchParams.get('refresh') === '1';

    const geojson = await ensureGeoJsonLoaded(refreshParam);

    if (bboxParam && modeParam !== 'full') {
      const parts = bboxParam.split(',').map((v) => parseFloat(v.trim()));
      if (parts.length === 4 && !parts.some(isNaN)) {
        const [swLng, swLat, neLng, neLat] = parts;
        const features = geojson.features;

        const viewportFeatures = features.filter((_, idx) => {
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
            source: cachedSource,
          },
          {
            status: 200,
            headers: {
              'Cache-Control': cachedSource === 'custom' ? 'no-cache' : 'public, max-age=300',
              'Content-Type': 'application/json',
            },
          }
        );
      }
    }

    const ifNoneMatch = request.headers.get('if-none-match');
    if (cachedEtag && ifNoneMatch === cachedEtag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: cachedEtag,
          'Cache-Control':
            cachedSource === 'custom'
              ? 'no-cache'
              : 'public, max-age=3600, stale-while-revalidate=86400',
        },
      });
    }

    const body = cachedGeoJsonString || JSON.stringify({ ...geojson, source: cachedSource });
    return new NextResponse(body, {
      status: 200,
      headers: {
        'Cache-Control':
          cachedSource === 'custom'
            ? 'no-cache'
            : 'public, max-age=3600, stale-while-revalidate=86400',
        ...(cachedEtag ? { ETag: cachedEtag } : {}),
        'Content-Type': 'application/json',
      },
    });
  } catch (error: any) {
    console.error('Error serving WIUP GeoJSON:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorizedMutation(request)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const rawGeoJson = body?.geojson ?? body;
    const normalized = normalizeGeoJsonFeatureCollection(rawGeoJson);

    setGeoJsonCache(normalized, 'custom');

    let persistedToDisk = false;
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(CUSTOM_WIUP_PATH, JSON.stringify(normalized), 'utf8');
      persistedToDisk = true;
    } catch (diskErr: any) {
      console.warn('Could not persist custom GeoJSON to disk (using memory/client storage):', diskErr?.message);
    }

    return NextResponse.json(
      {
        ok: true,
        featureCount: normalized.features.length,
        persistedToDisk,
        source: 'custom',
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || 'GeoJSON tidak valid.' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAuthorizedMutation(request)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    try {
      await fs.unlink(CUSTOM_WIUP_PATH);
    } catch {
      // File may not exist
    }
    cachedGeoJsonRaw = null;
    cachedGeoJsonString = null;
    cachedEtag = null;
    cachedSource = null;
    precomputedBboxes = [];
    const geojson = await ensureGeoJsonLoaded(true);
    return NextResponse.json(
      {
        ok: true,
        featureCount: geojson.features.length,
        source: cachedSource,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || 'Gagal mereset data GeoJSON.' },
      { status: 500 }
    );
  }
}
