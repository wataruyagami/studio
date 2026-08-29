import { NextResponse } from 'next/server';
import { syncValidatedHotspots } from '@/lib/spatial-hotspot-sync';

export const revalidate = 0; // Dynamic route

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true' || searchParams.get('refresh') === 'true';

    const syncResult = await syncValidatedHotspots(force);

    // Filter to ensure only rigorously curated and calculated data (score >= 50) is returned
    const filteredHotspots = syncResult.hotspots.filter(
      (h) => (h.confidenceScore ?? h.analysis?.system_confidence_score ?? 0) >= 50
    );

    const responsePayload = JSON.stringify({
      hotspots: filteredHotspots,
      count: filteredHotspots.length,
      lastSync: syncResult.lastSync,
      updated: syncResult.updated,
      deletedCount: syncResult.deletedCount,
    });

    const etag = `W/"${Buffer.from(responsePayload).length}_${filteredHotspots.length}_${syncResult.lastSync}"`;
    const clientEtag = request.headers.get('if-none-match');

    if (clientEtag === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          'Cache-Control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=300',
        },
      });
    }

    return new NextResponse(responsePayload, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ETag: etag,
        'Cache-Control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=300',
      },
    });
  } catch (error: any) {
    console.error('Error in /api/hotspots GET:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    // Explicit manual sync trigger (from UI button or webhook)
    const syncResult = await syncValidatedHotspots(true);

    return NextResponse.json({
      success: true,
      message: 'Hotspot synchronization completed successfully',
      count: syncResult.count,
      deletedCount: syncResult.deletedCount,
      lastSync: syncResult.lastSync,
      hotspots: syncResult.hotspots,
    });
  } catch (error: any) {
    console.error('Error in /api/hotspots POST:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
