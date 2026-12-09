import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import zlib from 'zlib';

export const dynamic = 'force-dynamic';

const HGU_DIR = path.join(process.cwd(), 'public', 'data', 'hgu');
const MAX_VIEWPORT_FEATURES = 1200;
const MAX_CACHED_SLUGS = 2;

export interface HguIndexRecord {
  id: string;
  objectid: string | number;
  provinsi: string;
  kabupaten: string;
  skema: string;
  kode_tipol: string | number;
  tipologi: string;
  kategori: string;
  keterangan: string;
  luas: string;
  dasar_hukum: string;
  metadata: string;
  koordinat: string;
  bbox: [number, number, number, number] | null;
  _slug: string;
}

let cachedIndex: HguIndexRecord[] | null = null;
const slugFeatureCache = new Map<string, Map<string, any>>();

async function ensureIndexLoaded(): Promise<HguIndexRecord[]> {
  if (cachedIndex) return cachedIndex;
  const gzPath = /*turbopackIgnore: true*/ path.join(HGU_DIR, 'hgu-index.json.gz');
  const buf = await fs.readFile(gzPath);
  const json = zlib.gunzipSync(buf).toString('utf8');
  cachedIndex = JSON.parse(json) as HguIndexRecord[];
  return cachedIndex;
}

async function getFeatureMapForSlug(slug: string): Promise<Map<string, any>> {
  const safeSlug = slug.replace(/[^a-z0-9-]/g, '') || 'lainnya';
  const existing = slugFeatureCache.get(safeSlug);
  if (existing) {
    // Refresh LRU order
    slugFeatureCache.delete(safeSlug);
    slugFeatureCache.set(safeSlug, existing);
    return existing;
  }

  const filePath = /*turbopackIgnore: true*/ path.join(HGU_DIR, `${safeSlug}.json.gz`);
  const buf = await fs.readFile(filePath);
  const fc = JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
  const map = new Map<string, any>();
  for (const feat of fc?.features || []) {
    if (feat?.id != null) {
      map.set(String(feat.id), feat);
    }
  }

  if (slugFeatureCache.size >= MAX_CACHED_SLUGS) {
    const oldestKey = slugFeatureCache.keys().next().value;
    if (oldestKey) slugFeatureCache.delete(oldestKey);
  }
  slugFeatureCache.set(safeSlug, map);
  return map;
}

function intersects(
  b: [number, number, number, number] | null,
  swLng: number,
  swLat: number,
  neLng: number,
  neLat: number
): boolean {
  if (!b) return true;
  return b[2] >= swLng && b[0] <= neLng && b[3] >= swLat && b[1] <= neLat;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode');
    const idParam = searchParams.get('id');
    const bboxParam = searchParams.get('bbox');

    const index = await ensureIndexLoaded();

    // 1. Lightweight table/chart index mode
    if (mode === 'index') {
      const items = index.map(({ _slug, bbox, ...rest }) => rest);
      return NextResponse.json(
        {
          items,
          totalCount: items.length,
        },
        {
          status: 200,
          headers: {
            'Cache-Control': 'public, max-age=3600',
          },
        }
      );
    }

    // 2. Single feature geometry lookup (for table row click outside current viewport)
    if (idParam) {
      const target = index.find((r) => r.id === idParam);
      if (!target) {
        return NextResponse.json({ type: 'FeatureCollection', features: [] }, { status: 200 });
      }
      const slugMap = await getFeatureMapForSlug(target._slug);
      const feat = slugMap.get(target.id);
      return NextResponse.json(
        {
          type: 'FeatureCollection',
          features: feat ? [feat] : [],
        },
        { status: 200 }
      );
    }

    // 3. Viewport + filter spatial query
    const filterProv = searchParams.get('provinsi') || 'ALL';
    const filterKab = searchParams.get('kabupaten') || 'ALL';
    const filterSkema = searchParams.get('skema') || 'ALL';
    const filterKat = searchParams.get('kategori') || 'ALL';
    const search = (searchParams.get('search') || '').trim().toLowerCase();

    let swLng = 114.5;
    let swLat = -3.0;
    let neLng = 119.5;
    let neLat = 2.0;

    if (bboxParam) {
      const parts = bboxParam.split(',').map((v) => parseFloat(v.trim()));
      if (parts.length === 4 && !parts.some(isNaN)) {
        [swLng, swLat, neLng, neLat] = parts;
      }
    }

    const matching = index.filter((item) => {
      if (!intersects(item.bbox, swLng, swLat, neLng, neLat)) return false;
      if (filterProv !== 'ALL' && item.provinsi !== filterProv) return false;
      if (filterKab !== 'ALL' && item.kabupaten !== filterKab) return false;
      if (filterSkema !== 'ALL' && item.skema !== filterSkema) return false;
      if (filterKat !== 'ALL' && item.kategori !== filterKat) return false;
      if (search) {
        const hit =
          item.provinsi.toLowerCase().includes(search) ||
          item.kabupaten.toLowerCase().includes(search) ||
          item.skema.toLowerCase().includes(search) ||
          item.kategori.toLowerCase().includes(search) ||
          item.tipologi.toLowerCase().includes(search) ||
          item.keterangan.toLowerCase().includes(search) ||
          item.dasar_hukum.toLowerCase().includes(search) ||
          String(item.objectid).toLowerCase().includes(search);
        if (!hit) return false;
      }
      return true;
    });

    const totalMatching = matching.length;
    let selectedRecords = matching;

    // When zoomed out over thousands of polygons, keep the largest polygons first for smooth 60fps rendering
    if (selectedRecords.length > MAX_VIEWPORT_FEATURES) {
      selectedRecords = [...selectedRecords]
        .sort((a, b) => (parseFloat(b.luas) || 0) - (parseFloat(a.luas) || 0))
        .slice(0, MAX_VIEWPORT_FEATURES);
    }

    // Group by _slug so each province file is read at most once
    const idsBySlug = new Map<string, string[]>();
    for (const rec of selectedRecords) {
      const list = idsBySlug.get(rec._slug) || [];
      list.push(rec.id);
      idsBySlug.set(rec._slug, list);
    }

    const features: any[] = [];
    for (const [slug, ids] of idsBySlug.entries()) {
      const slugMap = await getFeatureMapForSlug(slug);
      for (const id of ids) {
        const feat = slugMap.get(id);
        if (feat) features.push(feat);
      }
    }

    return NextResponse.json(
      {
        type: 'FeatureCollection',
        features,
        totalMatching,
        renderedCount: features.length,
        truncated: totalMatching > MAX_VIEWPORT_FEATURES,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=120',
        },
      }
    );
  } catch (error: any) {
    console.error('Error serving HGU GeoJSON:', error);
    return NextResponse.json(
      { error: error?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
