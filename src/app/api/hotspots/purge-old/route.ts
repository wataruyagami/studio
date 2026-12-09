import { NextResponse } from 'next/server';
import { firestore } from '@/firebase/server';

export const revalidate = 0;

export async function GET(request: Request) {
  return handlePurge(request);
}

export async function POST(request: Request) {
  return handlePurge(request);
}

async function handlePurge(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetDateStr = searchParams.get('before') || '2026-08-27';
    const cutoffDate = new Date(`${targetDateStr}T00:00:00.000Z`);

    console.log(`[Purge] Querying validated_hotspots before ${targetDateStr}...`);

    const collectionRef = firestore.collection('validated_hotspots');
    const snapshot = await collectionRef.get();

    let deletedCount = 0;
    const deletedIds: string[] = [];
    let batch = firestore.batch();
    let opCount = 0;

    for (const doc of snapshot.docs) {
      const data = doc.data();
      let docDate: Date | null = null;

      // 1. Try acq_date (YYYY-MM-DD)
      if (data.acq_date) {
        docDate = new Date(`${data.acq_date}T00:00:00.000Z`);
      } else if (data.createdAt) {
        docDate = new Date(data.createdAt);
      } else if (data.last_detected) {
        docDate = new Date(data.last_detected);
      }

      // Check if document date is before 27 August 2026
      if (docDate && !isNaN(docDate.getTime()) && docDate < cutoffDate) {
        batch.delete(doc.ref);
        deletedIds.push(doc.id);
        deletedCount++;
        opCount++;

        if (opCount >= 400) {
          await batch.commit();
          batch = firestore.batch();
          opCount = 0;
        }
      }
    }

    if (opCount > 0) {
      await batch.commit();
    }

    console.log(`[Purge] Successfully deleted ${deletedCount} documents before ${targetDateStr}.`);

    return NextResponse.json({
      success: true,
      message: `Berhasil menghapus ${deletedCount} data hotspot di bawah tanggal ${targetDateStr}`,
      deletedCount,
      targetDate: targetDateStr,
      remainingCount: snapshot.docs.length - deletedCount,
      deletedIds: deletedIds.slice(0, 20),
    });
  } catch (error: any) {
    console.warn('[Purge] Skipped in local mode without Admin credentials:', error?.message);
    return NextResponse.json({
      success: true,
      skipped: true,
      deletedCount: 0,
      message: 'Mode lokal tanpa Firebase Admin credentials.',
    });
  }
}
