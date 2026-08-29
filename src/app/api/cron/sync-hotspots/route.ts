import { NextResponse } from 'next/server';
import { syncValidatedHotspots } from '@/lib/spatial-hotspot-sync';

export const revalidate = 0;

/**
 * Endpoint for cron jobs (e.g., Vercel Cron, GitHub Actions, or server cron).
 * Triggers spatial validation, batch write of fresh FIRMS hotspots,
 * and hard deletion of stale documents older than 2x24 hours (48 hours).
 */
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Optional secret check if configured
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await syncValidatedHotspots(true);

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      writtenCount: result.count,
      deletedCount: result.deletedCount,
      lastSync: result.lastSync,
    });
  } catch (error: any) {
    console.error('Error in /api/cron/sync-hotspots:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
